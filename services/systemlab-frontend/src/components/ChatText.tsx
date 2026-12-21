import type { ReactNode } from 'react';
import { Markdown } from '../lib/markdown';

/** A message with fenced code blocks; `actions` adds buttons under each block. */
export function ChatText({ text, actions }: { text: string; actions?: (code: string, info: string) => ReactNode }) {
  // Odd parts are the inside of a fence; an unterminated fence (still streaming) counts as one.
  return (
    <>
      {text.split('```').map((part, index) => {
        if (index % 2 === 0) return part.trim() ? <Markdown key={index} source={part.trim()} /> : null;
        const newline = part.indexOf('\n');
        const info = newline < 0 ? '' : part.slice(0, newline).trim();
        const code = (newline < 0 ? part : part.slice(newline + 1)).replace(/\n$/, '');
        return (
          <div key={index} className="chat-code">
            <pre><code>{code}</code></pre>
            {actions?.(code, info)}
          </div>
        );
      })}
    </>
  );
}
