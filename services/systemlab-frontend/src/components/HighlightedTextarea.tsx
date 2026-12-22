import { useMemo, useRef } from 'react';
import './textarea.css';

interface Token { text: string; className: string }

const JSON_TOKEN = /("(?:\\.|[^"\\])*")(\s*:)?|\b(true|false|null)\b|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|[{}[\],:]/g;

/** One line of JSON as coloured pieces. JSON strings never span lines, so lines are independent. */
function jsonLine(line: string): Token[] {
  const tokens: Token[] = [];
  let last = 0;
  for (const match of line.matchAll(JSON_TOKEN)) {
    const at = match.index ?? 0;
    if (at > last) tokens.push({ text: line.slice(last, at), className: '' });
    const [text, string, colon, literal] = match;
    if (string) {
      tokens.push({ text: string, className: colon ? 'hl-key' : 'hl-string' });
      if (colon) tokens.push({ text: colon, className: 'hl-punct' });
    } else tokens.push({ text, className: literal ? 'hl-literal' : /^[-\d]/.test(text) ? 'hl-number' : 'hl-punct' });
    last = at + text.length;
  }
  if (last < line.length) tokens.push({ text: line.slice(last), className: '' });
  return tokens;
}

/** Past this size the text is shown plain rather than coloured on every keystroke. */
const MAX_HIGHLIGHT = 200_000;

/**
 * A text area whose text is coloured by its language. The textarea stays native (selection, undo, keyboard);
 * a layer with the same text sits behind it and scrolls with it.
 */
export function HighlightedTextarea({ value, language = 'json', label, placeholder, disabled, className, onChange }: {
  value: string;
  language?: 'json' | 'plain';
  /** The accessible name of the field. */
  label: string;
  placeholder?: string;
  disabled?: boolean;
  className?: string;
  onChange: (value: string) => void;
}) {
  const layer = useRef<HTMLPreElement>(null);
  const lines = useMemo(() => value.split('\n'), [value]);
  const colour = language === 'json' && value.length <= MAX_HIGHLIGHT;
  const tokens = useMemo(() => (colour ? lines.map(jsonLine) : null), [colour, lines]);
  return (
    <div className={`hl-textarea${disabled ? ' disabled' : ''}${className ? ` ${className}` : ''}`}>
      <pre ref={layer} aria-hidden="true" className="hl-layer">
        {lines.map((line, index) => (
          <div key={index}>
            {tokens?.[index]?.length ? tokens[index].map((token, at) => <span key={at} className={token.className || undefined}>{token.text}</span>) : line || '​'}
          </div>
        ))}
      </pre>
      <textarea
        className="hl-input" aria-label={label} placeholder={placeholder} disabled={disabled} spellCheck={false} wrap="off" value={value}
        onChange={(event) => onChange(event.target.value)}
        onScroll={(event) => { layer.current!.scrollTop = event.currentTarget.scrollTop; layer.current!.scrollLeft = event.currentTarget.scrollLeft; }}
      />
    </div>
  );
}
