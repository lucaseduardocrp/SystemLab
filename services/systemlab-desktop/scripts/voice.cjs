// The voice for the web version (npm run voice): installs it on the first run and keeps it on until Ctrl+C.
const path = require('node:path');
const { createVoice } = require('../src/voice.cjs');

async function main() {
  if (process.platform !== 'win32') throw new Error('The local voice is available on Windows only.');
  const voice = createVoice({
    defaultDir: process.env.SYSTEMLAB_VOICE_DIR || path.join(process.env.LOCALAPPDATA, 'SystemLab-voice'),
    configFile: path.join(process.env.APPDATA, 'SystemLab', 'voice-folder.json'),
    stateDir: path.join(process.env.LOCALAPPDATA, 'SystemLab-voice', 'web'),
    scriptsDir: path.join(__dirname, '../voice'),
    ttsPort: 47616, sttPort: 47617,
  });
  const stop = () => void voice.stop().then(() => process.exit(0));
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
  if (voice.status().state === 'absent') {
    console.log('Installing the voice (a few GB, once). Follow the window that opened.');
    if ((await voice.install()).failed) throw new Error('The installation failed.');
  }
  console.log('Turning the voice on...');
  await voice.start();
  while (voice.status().state === 'starting') await new Promise((resolve) => setTimeout(resolve, 500));
  if (voice.status().state !== 'ready') throw new Error('The voice did not start.');
  console.log('Voice ready. Press Ctrl+C to turn it off.');
  setInterval(() => undefined, 60_000);
}

main().catch((error) => { console.error(error.message); process.exit(1); });
