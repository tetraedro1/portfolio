// Runs before the first paint, so the sheets that are not open never flash.
{
  const page = document.documentElement;
  page.classList.add('js');

  // If the main script fails or takes too long, the page goes back to being plain text and links.
  const giveUp = () => {
    if (page.classList.contains('ready')) return;
    page.classList.remove('js');
    const sheet = document.getElementById(location.hash.slice(1));
    if (sheet) sheet.scrollIntoView();
  };
  addEventListener('error', giveUp, true);
  setTimeout(giveUp, 8000);
}
