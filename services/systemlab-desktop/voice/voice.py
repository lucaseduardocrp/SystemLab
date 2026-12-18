"""The voice service of SystemLab, for this computer only.

  POST /v1/audio/speech  {"input": "...", "voice": "af_heart", "response_format": "mp3"|"wav"}  -> audio
  POST /v1/turn          a 16 kHz mono WAV of what was just said                               -> {"complete": bool}
  GET  /health

Speech is Kokoro-82M (official `kokoro` package; the voice's first letter is the language). The end of a
turn is judged by Smart Turn v3.2, from how the last seconds sound.

`voice.py --download` downloads the models (pinned revisions) and is the only mode that uses the network.
"""
import argparse
import hashlib
import io
import json
import os
import sys
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

KOKORO_REPO = "hexgrad/Kokoro-82M"
KOKORO_REVISION = "f3ff3571791e39611d31c381e3a41a3af07b4987"
TURN_REPO = "pipecat-ai/smart-turn-v3"
TURN_REVISION = "f766f81d3cfdf7737ac64aad813d91bbfd56bf93"
TURN_FILE = "smart-turn-v3.2-cpu.onnx"
TURN_SHA256 = "2bb026316b14a660486a75b1733cd3fbab8c2fd0314dc9af7be49f8cca967e4f"

# One voice per interview language, and what warms its pipeline up. The first letter is the language.
VOICES = {
    "af_heart": "Hello there.",
    "pf_dora": "Olá, tudo bem?",
}
SPEECH_RATE = 24_000
TURN_RATE = 16_000
TURN_SECONDS = 8
MAX_BODY = 1024 * 1024
MAX_CHARS = 5000


def kokoro_files():
    return ["config.json", "kokoro-v1_0.pth"] + [f"voices/{voice}.pt" for voice in VOICES]


def fetch(offline):
    """The paths of the model files, downloading them unless offline."""
    from huggingface_hub import hf_hub_download

    def get(repo, revision, name):
        return hf_hub_download(repo, name, revision=revision, local_files_only=offline)

    paths = {name: get(KOKORO_REPO, KOKORO_REVISION, name) for name in kokoro_files()}
    paths[TURN_FILE] = get(TURN_REPO, TURN_REVISION, TURN_FILE)
    with open(paths[TURN_FILE], "rb") as file:
        if hashlib.sha256(file.read()).hexdigest() != TURN_SHA256:
            raise SystemExit("The turn model does not match its checksum.")
    return paths


class Speech:
    def __init__(self, paths):
        import torch
        from kokoro import KModel, KPipeline

        self.device = "cuda" if torch.cuda.is_available() else "cpu"
        model = KModel(repo_id=KOKORO_REPO, config=paths["config.json"], model=paths["kokoro-v1_0.pth"]).to(self.device).eval()
        self.lock = threading.Lock()
        self.voices = {}
        self.pipelines = {}
        for voice, sample in VOICES.items():
            try:
                self.pipelines[voice[0]] = KPipeline(lang_code=voice[0], repo_id=KOKORO_REPO, model=model)
                self.voices[voice] = paths[f"voices/{voice}.pt"]
                self.say(sample, voice)
            except Exception as error:  # one broken language must not take the others with it
                self.voices.pop(voice, None)
                print(f"voice {voice} is not available: {error!r}", file=sys.stderr, flush=True)

    def say(self, text, voice, speed=1.0):
        import numpy as np

        with self.lock:
            results = self.pipelines[voice[0]](text, voice=self.voices[voice], speed=speed)
            pieces = [r.audio.cpu().numpy() for r in results if r.audio is not None]
        if not pieces:
            raise ValueError("nothing to say")
        return np.concatenate(pieces)


class Turn:
    def __init__(self, path):
        import onnxruntime
        from transformers import WhisperFeatureExtractor

        options = onnxruntime.SessionOptions()
        options.inter_op_num_threads = 1
        options.intra_op_num_threads = 4
        self.session = onnxruntime.InferenceSession(path, sess_options=options, providers=["CPUExecutionProvider"])
        self.features = WhisperFeatureExtractor(chunk_length=TURN_SECONDS)
        self.lock = threading.Lock()

    def probability(self, samples):
        """How likely it is that the speaker has finished (Smart Turn's own preparation of the audio)."""
        import numpy as np

        length = TURN_SECONDS * TURN_RATE
        samples = samples[-length:]
        if len(samples) < length:
            samples = np.pad(samples, (length - len(samples), 0))
        with self.lock:
            inputs = self.features(samples, sampling_rate=TURN_RATE, return_tensors="np", padding="max_length", max_length=length, truncation=True, do_normalize=True)
            batch = np.expand_dims(inputs.input_features.squeeze(0).astype(np.float32), axis=0)
            return float(self.session.run(None, {"input_features": batch})[0][0].item())


def handler(speech, turn, port):
    hosts = {f"127.0.0.1:{port}", f"localhost:{port}"}

    class Handler(BaseHTTPRequestHandler):
        protocol_version = "HTTP/1.1"
        timeout = 30

        def log_message(self, *args):  # what the candidate says is never written down
            pass

        def reply(self, status, body, kind="application/json"):
            data = body if isinstance(body, bytes) else json.dumps(body).encode()
            self.send_response(status)
            self.send_header("Content-Type", kind)
            self.send_header("Content-Length", str(len(data)))
            if status >= 400:
                self.send_header("Connection", "close")
                self.close_connection = True
            self.end_headers()
            self.wfile.write(data)

        def allowed(self):
            # Web pages send an Origin: only programs of this computer, such as SystemLab, are served.
            return self.headers.get("Origin") is None and self.headers.get("Host") in hosts

        def do_GET(self):
            if not self.allowed():
                return self.reply(403, {"error": "forbidden"})
            if self.path == "/health":
                return self.reply(200, {"device": speech.device, "voices": sorted(speech.voices)})
            return self.reply(404, {"error": "not found"})

        def do_POST(self):
            if not self.allowed():
                return self.reply(403, {"error": "forbidden"})
            try:
                size = int(self.headers.get("Content-Length", ""))
            except ValueError:
                return self.reply(411, {"error": "a length is required"})
            if size <= 0 or size > MAX_BODY:
                return self.reply(413, {"error": "too large"})
            body = self.rfile.read(size)
            try:
                if self.path == "/v1/audio/speech":
                    return self.speak(body)
                if self.path == "/v1/turn":
                    return self.judge(body)
                return self.reply(404, {"error": "not found"})
            except Exception as error:
                print(f"{self.path} failed: {type(error).__name__}", file=sys.stderr, flush=True)
                return self.reply(500, {"error": "failed"})

        def speak(self, body):
            import soundfile

            try:
                request = json.loads(body)
                text = str(request["input"]).strip()
                voice = str(request.get("voice") or "af_heart")
                kind = "WAV" if request.get("response_format") == "wav" else "MP3"
                speed = min(2.0, max(0.5, float(request.get("speed") or 1)))
            except (ValueError, KeyError, TypeError, AttributeError):
                return self.reply(400, {"error": "bad request"})
            if not text or len(text) > MAX_CHARS:
                return self.reply(400, {"error": "bad text"})
            if voice not in speech.voices:
                return self.reply(400, {"error": "unknown voice"})
            audio = io.BytesIO()
            soundfile.write(audio, speech.say(text, voice, speed), SPEECH_RATE, format=kind, subtype="PCM_16" if kind == "WAV" else None)
            return self.reply(200, audio.getvalue(), "audio/wav" if kind == "WAV" else "audio/mpeg")

        def judge(self, body):
            import soundfile

            try:
                samples, rate = soundfile.read(io.BytesIO(body), dtype="float32")
            except Exception:
                return self.reply(400, {"error": "not audio"})
            if rate != TURN_RATE or samples.ndim != 1 or not len(samples):
                return self.reply(400, {"error": "a 16 kHz mono recording is required"})
            probability = turn.probability(samples)
            return self.reply(200, {"complete": probability > 0.5, "probability": round(probability, 3)})

    return Handler


def leave_with(pid):
    """Blocks until the process ends, then ends this one. (Reading standard input instead stalls imports on Windows.)"""
    import ctypes

    kernel = ctypes.WinDLL("kernel32", use_last_error=True)
    kernel.OpenProcess.restype = ctypes.c_void_p
    kernel.WaitForSingleObject.argtypes = [ctypes.c_void_p, ctypes.c_uint32]
    process = kernel.OpenProcess(0x00100000, False, pid)  # SYNCHRONIZE
    if process:
        kernel.WaitForSingleObject(process, 0xFFFFFFFF)
    os._exit(0)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--port", type=int, default=8880)
    parser.add_argument("--download", action="store_true", help="download the models and leave")
    parser.add_argument("--parent", type=int, help="leave when the process with this id ends")
    args = parser.parse_args()
    if args.parent:
        # A closed app, or a crashed one, leaves no service behind.
        threading.Thread(target=leave_with, args=(args.parent,), daemon=True).start()
    if not args.download:
        os.environ["HF_HUB_OFFLINE"] = "1"
    if args.download:
        fetch(offline=False)
        print("Voice models ready.")
        return
    paths = fetch(offline=True)
    speech = Speech(paths)
    turn = Turn(paths[TURN_FILE])
    server = ThreadingHTTPServer(("127.0.0.1", args.port), handler(speech, turn, args.port))
    print(f"Voice ready at http://127.0.0.1:{args.port} ({speech.device}): {', '.join(sorted(speech.voices))}", flush=True)
    server.serve_forever()


if __name__ == "__main__":
    main()
