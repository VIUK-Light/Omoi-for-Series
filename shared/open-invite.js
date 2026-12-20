// GitHub Pages serves the same HTML for every room. Keep crawlers on the
// invitation card and open the existing join form with just the public code.
const room = new URLSearchParams(location.search).get('room')?.trim().toUpperCase();
if (/^[A-Z2-9]{6}$/.test(room)) {
  const game = new URL('../', location.href);
  game.searchParams.set('room', room);
  location.replace(game);
}
