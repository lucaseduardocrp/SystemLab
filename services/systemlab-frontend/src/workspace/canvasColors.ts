import { readToken, type ResolvedTheme } from '../theme/theme';

/** React Flow takes colour strings, not CSS variables, so read the active theme's tokens. */
export function readCanvasColors(_theme: ResolvedTheme) {
  return {
    dot: readToken('--canvas-dot'),
    mask: readToken('--glass-bar'),
    note: readToken('--minimap-note'),
    node: readToken('--minimap-node'),
    boundary: readToken('--indigo-bg'),
  };
}
