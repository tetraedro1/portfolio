const ENTITIES: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};

export const esc = (text: string): string => text.replace(/[&<>"']/g, (ch) => ENTITIES[ch]);

export const list = (items: string[]): string => items.map((i) => `<li>${esc(i)}</li>`).join('');

/** A piece of personal data, or a visible gap where it should be. */
export const fill = (value: string | null, name: string): string =>
  value === null ? `<span class="gap">[falta: ${esc(name)}]</span>` : esc(value);
