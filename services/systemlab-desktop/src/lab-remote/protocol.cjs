// What the app and the lab agent share: one connection carrying one JSON message per line.
const net = require('node:net');

const MIN_TOKEN_LENGTH = 32;

const isLoopback = (host) => host === 'localhost' || host === '::1' || (net.isIPv4(host) && host.startsWith('127.'));

/** Calls `onMessage` for each line. A line longer than `limit()` or that is not a JSON object ends the connection. */
function readMessages(socket, limit, onMessage) {
  let parts = [];
  let size = 0;
  socket.setEncoding('utf8');
  socket.on('data', (text) => {
    let start = 0;
    while (!socket.destroyed) {
      const end = text.indexOf('\n', start);
      const piece = text.slice(start, end < 0 ? text.length : end);
      size += piece.length;
      if (size > limit()) { socket.destroy(); return; }
      parts.push(piece);
      if (end < 0) return;
      const line = parts.join('');
      parts = [];
      size = 0;
      start = end + 1;
      let message;
      try { message = JSON.parse(line); } catch { message = null; }
      if (!message || typeof message !== 'object') { socket.destroy(); return; }
      onMessage(message);
    }
  });
}

const sendMessage = (socket, message) => { if (!socket.destroyed && socket.writable) socket.write(`${JSON.stringify(message)}\n`); };

module.exports = { MIN_TOKEN_LENGTH, isLoopback, readMessages, sendMessage };
