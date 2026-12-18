/** What the desktop app exposes about the voice services it installs and runs (see its preload.cjs). */
export interface DesktopVoiceStatus {
  supported: boolean;
  state: 'absent' | 'installing' | 'stopped' | 'starting' | 'ready' | 'failed';
  dir: string;
}

export interface DesktopVoice {
  status(): Promise<DesktopVoiceStatus>;
  install(): Promise<DesktopVoiceStatus>;
  start(): Promise<DesktopVoiceStatus>;
}

export const desktopVoice = (): DesktopVoice | null =>
  (window as { systemlabDesktop?: { voice?: DesktopVoice } }).systemlabDesktop?.voice ?? null;
