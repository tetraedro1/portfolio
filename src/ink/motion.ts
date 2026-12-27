const KEY = 'pf.motion';

/** Whether the page may move. The visitor's choice here wins over the system's. */
export const motion = {
  get(): boolean {
    try {
      const chosen = localStorage.getItem(KEY);
      if (chosen) return chosen === 'on';
    } catch {
      // private windows may refuse storage: go on with what the system says
    }
    return !matchMedia('(prefers-reduced-motion: reduce)').matches;
  },
  set(on: boolean): void {
    try {
      localStorage.setItem(KEY, on ? 'on' : 'off');
    } catch {
      // it still applies until the page is closed
    }
  },
};
