/** Copies a text and says so on the button itself. */
export async function copyFrom(
  button: HTMLElement,
  text: string,
  thanks = 'Copiado',
): Promise<void> {
  const label = (button.dataset.label ??= button.textContent);
  const done = await copy(text);
  button.textContent = done ? thanks : 'No se ha podido copiar';
  setTimeout(() => (button.textContent = label), 1900);
}

async function copy(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
