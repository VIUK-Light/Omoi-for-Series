// Small SVG primitives shared by the three illustrated stories.
export const ivory = '#fff3d6',
  ink = '#302841',
  sea = '#1e747a',
  mint = '#85e0cc',
  red = '#ed5360',
  grape = '#665481',
  peach = '#feaa84',
  sun = '#ffcf6b';
export const g = (x, y, s, a, i) =>
    '<g transform="translate(' + x + ' ' + y + ') rotate(' + a + ') scale(' + s + ')">' + i + '</g>',
  p = (d, c) => '<path fill="' + c + '" d="' + d + '"/>',
  ln = (d, c = ink, w = 3) =>
    '<path d="' +
    d +
    '" fill="none" stroke="' +
    c +
    '" stroke-width="' +
    w +
    '" stroke-linecap="round" stroke-linejoin="round"/>',
  r = (x, y, w, h, c, b = 0) =>
    '<rect x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '" rx="' + b + '" fill="' + c + '"/>',
  dot = (x, y, r, c) => '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + c + '"/>',
  oval = (x, y, w, h, c) =>
    '<ellipse cx="' + x + '" cy="' + y + '" rx="' + w + '" ry="' + h + '" fill="' + c + '"/>',
  many = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join(''),
  shine = (x, y, s = 1) => g(x, y, s, 0, p('M0-12Q2-2 9 0Q2 2 0 12Q-2 2-9 0Q-2-2 0-12', ivory)),
  gradient = (a, b) =>
    '<defs><linearGradient id="sky" x2=".33" y2="1"><stop stop-color="' +
    a +
    '"/><stop offset="1" stop-color="' +
    b +
    '"/></linearGradient></defs>' +
    r(0, 0, 640, 200, 'url(#sky)'),
  shade = (x, y, w) => oval(x, y, w, 10, '#34214336'),
  desk = (d = 0) =>
    [
      gradient('#c27671', '#f7b77f'),
      gradient('#40355e', '#9b7591'),
      gradient('#318c96', '#86cbaf'),
      gradient('#596ba3', '#abafe0'),
    ][d] +
    ln('M0 82 640 23M0 180 640 121m-477 47 7 31M500 0l-3 36M286 63l-1 83', '#362b522b', 3) +
    p('M0 0H181L41 200H0ZM258 0H440L300 200H118ZM547 0H564L424 200H407Z', '#fff0af2e') +
    ln('M45 52l69-6M366 125l40-4M539 70l32-3M87 143l49-5', '#ffe2b433', 3),
  sky = (night = false) =>
    gradient(night ? '#28265c' : '#6cd3e4', night ? '#c889a2' : '#ffefc4') +
    dot(465, 48, 32, night ? '#ffda95' : '#ffecac') +
    (night
      ? many(16, (i) => dot(31 * i + 19, 13 + ((i * 29) % 67), (i % 3) * 0.6 + 1, ivory))
      : many(4, (i) =>
          g(
            70 + i * 141,
            49 - 23 * (i % 2),
            0.7 + 0.08 * i,
            0,
            p('M-85 1Q-60-18-44-9Q-25-42 12-19Q27-24 44-8Q66-11 78 0Z', '#fff8de'),
          ),
        )) +
    p('M0 105Q48 50 100 90T220 86Q275 46 348 92T490 87T670 95V200H0Z', night ? '#594671' : '#80b8a4') +
    many(17, (i) =>
      g(
        i * 40,
        80 + ((i * 47) % 35),
        1,
        0,
        r(0, 0, 38, 94, night ? '#51416e' : '#eddeba') +
          r(0, 0, 12, 98, night ? '#413456' : '#a6b69e') +
          many(5, (j) => r(15 + 11 * (j % 2), 6 + Math.floor(j / 2) * 18, 8, 10, night ? '#ffbd83' : '#6e9699')),
      ),
    ),
  classroom = (late = false) =>
    sky(late) +
    r(331, 0, 309, 143, late ? '#a56f71' : '#f3c593') +
    r(350, 0, 290, 111, '#174f5a') +
    r(346, 105, 294, 6, '#9e7161') +
    ln('M376 34h79m-73 9h61m85 8 20-28 28 28Z M510 71h51m4 0h6', '#c3eed4', 3) +
    r(520, 100, 27, 5, ivory) +
    ln('M16 0v155M163 0v155M329 0v155M0 80h329M0 132h334', ivory, 9) +
    p('M0 0H96Q95 87 45 152H0ZM281 0H326V141H300Z', late ? '#926993' : '#5b9ba1') +
    p('M0 146 640 125V200H0Z', late ? '#7a495b' : '#b77a65') +
    p('M0 152 640 131V200H0Z', late ? '#ba6f68' : '#f6ae73') +
    p('M121 0H253L434 200H305Z', '#ffefae39');

export function storyPanels(panels) {
  const group = (prefix) => Array.from({ length: 5 }, (_, index) => panels[prefix + index]);
  return {
    opening: panels.open,
    choice: panels.choice,
    branches: [panels.b0, panels.b1],
    game: panels.game,
    result: panels.result,
    snapshots: [panels.m0, panels.m1, panels.m2],
    outcomes: group('a'),
    perspectives: group('v'),
    later: group('w'),
    answer: group('r'),
  };
}
