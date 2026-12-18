// Splits a reply into sentences while it is still being written, so the first one can be spoken (and the
// next fetched) before the rest exists. Adapted from LinguoDeck, for English and Portuguese.

/** A longer stretch without a full stop is cut at a comma so the first words are not held back. */
const SOFT_SPLIT_AT = 110;
/** What the speech endpoint accepts comfortably; a longer sentence is cut on a space. */
export const MAX_SENTENCE_CHARS = 380;
/** A fragment shorter than this ("Oh!", "Ok.") is joined to the next sentence instead of costing a request. */
const MIN_SENTENCE_CHARS = 10;

const ABBREVIATIONS = new Set(['mr', 'mrs', 'ms', 'dr', 'prof', 'sr', 'sra', 'st', 'vs', 'etc', 'inc', 'ltd', 'no', 'fig', 'e.g', 'i.e', 'ex', 'p.ex', 'a.m', 'p.m', 'approx', 'aprox']);

/** Whether the full stop at `index` closes a sentence, given what comes before it. */
function endsSentence(text: string, index: number): boolean {
  if (text[index] !== '.') return true;
  let start = index;
  while (start > 0 && /[\p{L}.]/u.test(text[start - 1])) start--;
  const word = text.slice(start, index).toLowerCase();
  if (ABBREVIATIONS.has(word)) return false;
  // An initial: "J. Smith".
  return !(/^\p{L}$/u.test(word) && (start === 0 || /[\s("'“]/.test(text[start - 1])));
}

export interface SentenceSplitter {
  /** Adds a piece of the reply and returns the sentences that are now complete. */
  push(delta: string): string[];
  /** The rest of the reply, if any, once no more text is coming. */
  flush(): string[];
}

/** Cuts a sentence the speech endpoint would refuse at the nearest space. */
function capLength(sentence: string): string[] {
  const parts: string[] = [];
  let rest = sentence;
  while (rest.length > MAX_SENTENCE_CHARS) {
    let cut = rest.lastIndexOf(' ', MAX_SENTENCE_CHARS);
    if (cut < MAX_SENTENCE_CHARS / 2) cut = MAX_SENTENCE_CHARS;
    parts.push(rest.slice(0, cut).trim());
    rest = rest.slice(cut).trim();
  }
  if (rest) parts.push(rest);
  return parts;
}

export function createSentenceSplitter(): SentenceSplitter {
  let buffer = '';
  /** A short sentence waiting for the next one. */
  let carry = '';

  const emit = (sentence: string, out: string[]) => {
    const clean = sentence.replace(/\s+/g, ' ').trim();
    if (!clean) return;
    const joined = [carry, clean].filter(Boolean).join(' ');
    if (joined.length < MIN_SENTENCE_CHARS) {
      carry = joined;
      return;
    }
    carry = '';
    out.push(...capLength(joined));
  };

  const drain = (final: boolean, out: string[]) => {
    for (;;) {
      let cut = -1;
      for (let i = 0; i < buffer.length; i++) {
        if (!'.!?…'.includes(buffer[i])) continue;
        // Swallow a run of marks and closing quotes: "Really?!", `."`.
        let end = i;
        while (end + 1 < buffer.length && /[.!?…"')\]”’]/.test(buffer[end + 1])) end++;
        const next = buffer[end + 1];
        if (next === undefined) {
          if (final) cut = end + 1;
          break; // otherwise the mark may be followed by more of the same sentence ("3.5")
        }
        if (/\s/.test(next) && endsSentence(buffer, i)) {
          cut = end + 1;
          break;
        }
        i = end;
      }
      if (cut < 0 && !final && buffer.length > SOFT_SPLIT_AT) {
        const comma = Math.max(buffer.lastIndexOf(', '), buffer.lastIndexOf('; '), buffer.lastIndexOf(': '));
        if (comma > 40) cut = comma + 1;
      }
      if (cut < 0) return;
      emit(buffer.slice(0, cut), out);
      buffer = buffer.slice(cut);
    }
  };

  return {
    push(delta) {
      buffer += delta;
      const out: string[] = [];
      drain(false, out);
      return out;
    },
    flush() {
      const out: string[] = [];
      drain(true, out);
      if (buffer.trim()) emit(buffer, out);
      buffer = '';
      if (carry) {
        out.push(...capLength(carry));
        carry = '';
      }
      return out;
    },
  };
}

/** Text a voice can say: no markdown marks or emoji. Empty when nothing speakable is left. */
export function speakable(text: string): string {
  return text.replace(/[*_#>`~]+/g, '').replace(/\p{Extended_Pictographic}/gu, '').replace(/\s+/g, ' ').trim();
}
