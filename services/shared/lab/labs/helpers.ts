// Small pieces shared by the lab definitions.
import type { Random } from '../variation';

/** Setup command that writes a file, keeping the text exactly as given. */
export const put = (path: string, text: string, mode?: string): string =>
  `cat > ${path} <<'__FILE__'\n${text}\n__FILE__${mode ? `\nchmod ${mode} ${path}` : ''}`;

/** An address as a regular expression source. */
export const ipPattern = (ip: string): string => ip.replaceAll('.', '\\.');

export const hex = (random: Random, length = 8): string => Array.from({ length }, () => random.int(0, 15).toString(16)).join('');
export const flag = (random: Random): string => `FLAG{${hex(random)}}`;
