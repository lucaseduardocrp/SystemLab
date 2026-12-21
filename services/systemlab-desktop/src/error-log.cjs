// A local error log the person can attach to a bug report. Nothing here is ever sent anywhere.
const { appendFileSync, mkdirSync, renameSync, statSync } = require('node:fs');
const path = require('node:path');

const MAX_BYTES = 1024 * 1024;
const MAX_ENTRY = 8_000;

/** Provider keys and tokens can show up in error messages: they must not reach a file meant to be shared. */
function redact(text) {
  return text
    .replace(/\b(Bearer)\s+[\w.~+/=-]{8,}/gi, '$1 [redacted]')
    .replace(/\b(sk-|xai-|AIza)[\w-]{8,}/g, '$1[redacted]')
    .replace(/((?:api[-_]?key|x-api-token|token|secret|password)["']?\s*[:=]\s*["']?)[^\s"'&,}]{6,}/gi, '$1[redacted]');
}

const describe = (value) => (value instanceof Error ? value.stack ?? value.message : typeof value === 'string' ? value : JSON.stringify(value) ?? String(value));

function createErrorLog(dir) {
  const file = path.join(dir, 'errors.log');
  function write(source, detail) {
    // Logging must never be the reason the app fails.
    try {
      const entry = `${new Date().toISOString()} [${source}] ${redact(describe(detail)).slice(0, MAX_ENTRY).trimEnd()}\n`;
      mkdirSync(dir, { recursive: true });
      // One previous file is kept, so the log never grows without bound.
      if ((statSync(file, { throwIfNoEntry: false })?.size ?? 0) > MAX_BYTES) renameSync(file, path.join(dir, 'errors.old.log'));
      appendFileSync(file, entry);
    } catch {
      // Nothing to do: there is nowhere else to report it.
    }
  }
  return { dir, file, write };
}

/** The API runs inside this process and reports through the Nest logger, which writes to these streams. */
function captureOutput(log, streams = process) {
  for (const [name, wanted] of [['stderr', () => true], ['stdout', (text) => /\b(ERROR|WARN)\b/.test(text)]]) {
    const stream = streams[name];
    const original = stream.write.bind(stream);
    stream.write = (chunk, ...rest) => {
      // eslint-disable-next-line no-control-regex -- strips the terminal colour codes
      const text = String(chunk).replace(/\u001b\[[\d;]*m/g, '');
      if (text.trim() && wanted(text)) log.write(name, text);
      return original(chunk, ...rest);
    };
  }
}

module.exports = { createErrorLog, captureOutput, redact };
