/**
 * Fails when a stylesheet or component uses a raw design value instead of a token.
 * Token definitions (src/styles/tokens) are the only place raw colours, sizes and timings may live.
 */
const fs = require('node:fs');
const path = require('node:path');

const src = path.resolve(__dirname, '../src');
const tokensDir = path.join(src, 'styles', 'tokens');
const problems = [];

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

const colour = /#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?)\(/;
const scaled = /^(font-size|font-weight|font-family|line-height|letter-spacing|border-radius|padding(?:-[a-z]+)?|margin(?:-[a-z]+)?|gap|row-gap|column-gap|z-index|box-shadow|transition|animation-duration|backdrop-filter)$/;
const raw = /(?<![\w.#-])-?\d*\.?\d+(?:px|ms|s|em|rem)\b(?![\w-])|\b(?:Space Grotesk|JetBrains Mono)\b/;

for (const file of walk(src)) {
  if (file.startsWith(tokensDir) || /\.test\.tsx?$/.test(file)) continue;
  const text = fs.readFileSync(file, 'utf8');
  const rel = path.relative(src, file);
  if (file.endsWith('.css')) {
    for (const [index, line] of text.split(/\r?\n/).entries()) {
      if (colour.test(line)) problems.push(`${rel}:${index + 1}  raw colour — use a colour token: ${line.trim().slice(0, 90)}`);
      for (const match of line.matchAll(/([a-z-]+)\s*:\s*([^;{}]+)/g)) {
        const [, property, value] = match;
        if (scaled.test(property) && raw.test(value.replace(/var\([^)]*\)/g, '').replace(/calc\([^)]*\)/g, ''))) problems.push(`${rel}:${index + 1}  raw ${property} — use a token: ${property}: ${value.trim().slice(0, 70)}`);
      }
    }
  } else if (/\.(tsx?|html)$/.test(file)) {
    for (const [index, line] of text.split(/\r?\n/).entries()) {
      if (/['"`]#[0-9a-fA-F]{3,8}['"`]|['"`](?:rgba?|hsla?)\(/.test(line)) problems.push(`${rel}:${index + 1}  raw colour in code — read it with readToken('--token'): ${line.trim().slice(0, 90)}`);
    }
  }
}

if (problems.length) {
  console.error(`${problems.length} design-token violation(s):\n` + problems.join('\n'));
  process.exit(1);
}
console.log('Design tokens: no raw colours or scaled values outside src/styles/tokens.');
