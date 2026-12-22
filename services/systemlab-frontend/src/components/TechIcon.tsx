import { useTheme } from '../theme/theme';

/** Real brand logos for concrete technologies, files named `<technology id>.svg` (+ `.dark.svg` when the logo needs a light variant). */
const files = import.meta.glob('../assets/tech/*.svg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const urls = new Map<string, string>();
for (const [path, url] of Object.entries(files)) urls.set(path.slice(path.lastIndexOf('/') + 1, -4), url);

export const hasTechIcon = (id: string | undefined) => !!id && urls.has(id);

/** The technology's logo, or null when none is bundled so callers can fall back to the generic kind icon. */
export function TechIcon({ id, size = 14 }: { id: string | undefined; size?: number }) {
  const { resolved } = useTheme();
  if (!id) return null;
  const url = (resolved === 'dark' && urls.get(`${id}.dark`)) || urls.get(id);
  if (!url) return null;
  return <img className="tech-icon" src={url} width={size} height={size} alt="" draggable={false} />;
}
