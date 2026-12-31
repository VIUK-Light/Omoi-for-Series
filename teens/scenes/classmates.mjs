import {
  ivory,
  ink,
  sea,
  mint,
  red,
  sun,
  g,
  p,
  ln,
  r,
  dot,
  oval,
  many,
  shine,
  gradient,
  shade,
  desk,
  sky,
  classroom,
  storyPanels,
} from './panels.mjs?v=1';

const bunting =
    ln('M-13 0Q154 90 303-10M369-15Q489 77 660 3', ink, 3) +
    many(12, (i) =>
      g(
        i < 6 ? 11 + 46 * i : 393 + 45 * (i - 6),
        i < 6 ? [12, 30, 40, 43, 35, 17][i] : [0, 18, 30, 35, 31, 17][i - 6],
        1,
        i < 6 ? 24 - i * 10 : 24 - (i - 6) * 10,
        p('M-18 0H18L-1 34Z', [red, sun, mint, ivory][i % 4]),
      ),
    ),
  tape =
    r(-43, -9, 86, 18, '#ffe09ec9', 1) +
    ln('M-36-8l-4 16m20-16-4 16m20-16-4 16m20-16-4 16m20-16-4 16', '#c88f6244', 5),
  confetti = many(23, (i) =>
    g(
      14 + ((i * 149) % 630),
      8 + ((i * 97) % 187),
      1,
      i * 53,
      r(-3, -8, 6, 16, [red, ivory, mint, sun, '#7e5988'][i % 5]),
    ),
  ),
  pencil = g(
    0,
    0,
    1.1,
    0,
    r(-5, -76, 10, 133, sea, 1) +
      r(-5, -75, 4, 130, mint) +
      p('M-5 57H5L0 74Z', ivory) +
      p('M-2 67H2L0 74Z', ink) +
      r(-5, -79, 10, 14, '#ef7380') +
      r(-5, -67, 10, 5, ivory),
  ),
  starString = many(5, (i) => shine(28 + 147 * i, 30 + ((i * 61) % 120), 0.6 + ((i * 3) % 9) / 12)),
  camera = (color) =>
    shade(0, 45, 68) +
    r(-28, -45, 57, 20, ink, 7) +
    r(33, -41, 19, 13, red, 2) +
    r(-70, -34, 140, 82, ink, 13) +
    r(-70, -40, 140, 82, color, 11) +
    r(-70, -27, 140, 13, ivory) +
    r(-57, -32, 27, 11, ink, 2) +
    dot(2, 4, 37, ink) +
    dot(2, 4, 30, ivory) +
    dot(2, 4, 25, '#445581') +
    dot(2, 4, 17, ink) +
    dot(-6, -6, 7, '#a8ded7') +
    dot(51, 6, 6, ivory),
  phone = (content, color = red) =>
    r(-55, -93, 110, 205, '#352342', 18) +
    r(-55, -100, 110, 205, color, 18) +
    r(-50, -94, 100, 193, ink, 14) +
    r(-45, -89, 90, 182, '#393b66', 12) +
    content +
    r(-15, -87, 30, 5, ink, 2) +
    r(-14, 84, 28, 3, ivory, 2),
  cameraPhone = phone(dot(0, 54, 13, ivory) + ln('M-31-27v-30h21M31-27v-30H10M-31 7v19h21M31 7v19H10', mint, 4), sea),
  chat = (who = false) =>
    dot(0, -59, 11, mint) +
    [0, 1, 2]
      .map((i) => {
        let a = Boolean(i % 2) !== who;
        return (
          r(a ? -24 : -38, -38 + 28 * i, 62, 19, a ? mint : ivory, 6) +
          ln('M' + (a ? -14 : -29) + ' ' + (-29 + 28 * i) + 'h33', a ? sea : '#c5a796', 3)
        );
      })
      .join(''),
  heart = p('M0 21C-57-9-14-38 0-17 13-38 57-9 0 21Z', red),
  cherry =
    ln('M0 0Q3-17 15-25', '#23634a', 3) +
    p('M5-14Q-15-16-19-29Q-1-31 5-14', '#3a9f77') +
    dot(0, 1, 14, '#c8314c') +
    dot(-2, -1, 12, '#fc525a') +
    dot(-6, -6, 3.6, '#ffbfa0'),
  // The loose cherry is stuck to a hand-cut sign, not a real drink.
  signEdge = 'M-133-54L-56-54Q-50-105-3-105Q15-105 27-94L39-126L56-120L35-55L133-56L130 75L-32 77L-130 73Z',
  sign = (fruit) =>
    g(3, 8, 1, 0, p(signEdge, '#975937')) +
    g(1, 4, 1, 0, p(signEdge, '#d49859')) +
    p(signEdge, '#fffdf0') +
    p('M-126-47L126-48L123 67L-123 66Z', '#afe2cf') +
    p('M-126-47L-80-47L-117 66H-123ZM123-47V67H77Z', '#87c9b9') +
    ln('M-89-22l16 14m-34 10 25 5m-15 24 19-7M86-17 70-6m37 9-29 5m13 23-21-8', '#fff7d9', 6) +
    shine(-66, 40, 1.15) + shine(60, 43, 0.88) +
    g(-111, -44, 0.8, -27, tape) + g(112, 64, 0.78, -31, tape) +
    p('M-59-29L-46 64Q-45 88 0 89T46 64L60-29Z', '#fffdf0') +
    ln('M17-40 43-115', red, 9) +
    ln('M20-43 46-114', ivory, 2) +
    p('M-52-28H52L34 72Q23 87 0 87T-34 72Z', '#edfff1') +
    p('M-44-20H44L29 69Q0 90-29 69Z', '#24ad94') +
    p('M-44-20H44L38 13Q22 21 6 12T-38 19Z', '#7ae0b4') +
    many(10, (i) => dot(((i * 23) % 54) - 27, ((i * 17) % 70) - 4, (i % 3) + 2, ivory)) +
    ln('M-33-6l9 54', '#c5ffda', 6) +
    oval(0, -32, 54, 10, '#fff9cc') +
    dot(-3, -52, 43, '#ffda98') +
    dot(-5, -55, 40, ivory) +
    p('M-43-47Q-48-21-55-18Q-28-24-22-10Q-14-5-8-25Q16-28 20-17Q28-15 34-27L46-31 30-48', ivory) +
    g(-6, -86, 0.34, -13, tape) +
    (fruit ? g(-6, -91, 1.26, -12, cherry) : ''),
  sodaSign = sign(false),
  face = (friend, { stamp = false, edited = false, fruit = true, fringe = edited, darkBrow = false } = {}) => {
    const hair = friend ? '#44324a' : '#713c48',
      skin = friend ? '#ffc48e' : '#ffce9d';
    // Riko covers this same cheek with her hand in the four club photos.
    const roundCheek = !friend && !edited && !stamp;
    return (
      (friend ? r(-41, -35, 82, 81, hair, 26) : oval(0, -1, 42, 42, hair)) +
      p('M-46 66Q-39 23-5 27Q39 20 46 66Z', friend ? '#ec8072' : '#27a398') +
      p('M-18 27L0 48 18 27Z', ivory) +
      (roundCheek
        ? p('M0-37A34 34 0 0 0 0 31C20 31 38 21 38 7C38-2 34-4 33-11Q27-37 0-37Z', skin)
        : oval(0, -3, edited ? 31 : 34, 34, skin)) +
      p(
        friend
          ? 'M-36-11Q-37-45 0-42Q35-42 36-13L22-24 20-9 6-12 3-20 1-12-18-11-19-22-28-8Z'
          : 'M-36-4Q-41-36-1-45Q32-44 36-8L29 3 20-23Q-2-7-36-4Z',
        hair,
      ) +
      (friend && !fringe ? p('M-14-28-10-9-6-13Z', skin) : '') +
      // In Mana's close-up the retouch runs past the gap in her fringe and into one eyebrow.
      (darkBrow
        ? p('M-17-14L-16-10Q-22-10-24-5Q-17-7-7-5Q-6-9-11-10L-10-14Z', hair) +
          ln('M7-6q6-2 12 0', hair, 1.6)
        : '') +
      (friend
        ? dot(-13, 2, 3, ink) + dot(13, 2, 3, ink) + ln('M-4 14h9', ink, 2)
        : ln(edited ? 'M-20 3q6-8 12 0M8 3q6-8 12 0' : 'M-20 3q6-3 12 0M8 3q6-10 12 0', ink, 3) +
          p('M-10 11H11Q1 33-10 11', '#99404b')) +
      oval(-21, 10, 5, 3, '#ef9281') +
      oval(roundCheek ? 24 : 21, 10, 5, 3, '#ef9281') +
      (friend && fruit ? g(10, -20, 0.89, 18, cherry) : '') +
      (stamp ? g(-2, -5, 2.7, 10, cherry) : '')
    );
  };
// The sign fills the foreground but leaves Riko's cheek visible in both versions.
const signInPhoto =
    p('M-88 48L-52 47Q-38 17-1 17Q36 17 52 47L88 48V60H-88Z', '#fffdf0') +
    p('M-88 54H88V60H-88Z', '#afe2cf') +
    oval(0, 54, 56, 6, '#fff9cc') +
    p('M-52 60V54H51V60Z', '#24ad94') +
    p('M-46 52C-36 11 32 10 45 47L50 52Q37 49 31 55Q27 59 22 52Q2 48-15 54Q-24 62-29 54Q-42 49-52 55Z', '#ffda98') +
    p('M-46 52C-35 13 31 11 35 41Q30 51 20 47Q8 43-7 49Q-17 58-24 49Q-38 46-52 55Z', ivory) +
    ln('M-34 43Q-30 35-21 33', '#fffdf0', 4) +
    g(-3, 25, 0.28, -13, tape),
  pair = (stamp, edited, fringe = edited) =>
    r(-88, -60, 176, 120, '#8ccecd', 2) +
    r(-88, -45, 176, 105, '#468a89') +
    g(-45, -6, 0.92, -5, face(false, { stamp, edited })) +
    g(44, -6, 0.92, 3, face(true, { edited, fringe })) +
    ln('M-1 38L6-3', '#fffdf0', 13) + ln('M-1 38L6-3', red, 7) +
    signInPhoto,
  fringeOnly = pair(false, false, true),
  pol = (content, back = false) =>
    r(-101, -77, 204, 174, '#361f3c4d', 5) +
    r(-104, -83, 204, 172, back ? '#687791' : ivory, 4) +
    (back ? r(-80, -29, 160, 62, '#77849e', 6) : g(-2, -10, 1, 0, content)),
  tinyPair = (stamp = false, edited = false) => g(0, -6, 0.46, 0, pair(stamp, edited)),
  cardPhone = (stamp = false, color = red, edited = false) =>
    phone(
      tinyPair(stamp, edited) +
        g(-24, 42, 0.41, 0, heart) +
        ln('M-3 39h28m-28 7h16', ivory, 3) +
        ln('M-33-60h68', ivory, 3),
      color,
    ),
  photoPair = g(0, 0, 1, 0, pol(pair(false, true))),
  mirror =
    r(-88, -141, 176, 289, ink, 81) +
    r(-80, -130, 160, 274, '#9dc7db', 77) +
    p('M-79 1L29-124Q60-108 67-91L-79 78ZM-73 95L76-70 78-47-62 111Z', '#dbf2ef'),
  train =
    sky() +
    ln('M0 0H640M0 168H640', '#514369', 30) +
    ln('M42-10v213M216 0v200M582 0v200', ink, 17) +
    p('M107 0H190L88 157H15ZM266 0H311L209 157H164Z', '#fff8ce20'),
  bowl = g(
    0,
    0,
    1,
    0,
    oval(0, 17, 86, 40, '#eb9571') +
      oval(0, 6, 88, 41, ivory) +
      oval(0, 1, 78, 31, '#bf6941') +
      many(6, (i) => ln('M-59 ' + (-17 + i * 6) + 'q14 12 29 0t31 0t31 0t29 0', i % 2 ? sun : '#f6b560', 4)) +
      many(6, (i) => g(i * 21 - 50, 9 - ((i * 7) % 27), 1, i * 52, r(-2, -5, 5, 10, sea))) +
      ln('M22-11L120-75M28-8 130-63', ink, 4),
  ),
  tree =
    p('M0-85 51-20 34-20 72 20 42 20 92 64H-92L-42 20H-72L-34-20H-51Z', '#257d6c') +
    many(14, (i) => dot(((i % 5) - 2) * (i + 3) * 2, -26 + i * 6, 5, [red, sun, ivory][i % 3])) +
    shine(0, -82, 2),
  lunch =
    r(-84, -60, 168, 120, '#c54056', 25) +
    r(-76, -54, 152, 104, ivory, 18) +
    g(
      -37,
      1,
      1,
      -3,
      p('M0-40Q15-45 36 17Q42 38 9 37H-20Q-40 37-28 12Z', '#ece4ce') + r(-13, -7, 25, 44, '#315866', 3),
    ) +
    dot(30, -19, 21, red) +
    dot(55, 18, 18, sea) +
    r(12, 4, 25, 34, sun, 4),
  cone =
    p('M-63-16H61L0 127Z', '#da9760') +
    p('M-54-11 34-15 3 103Z', '#ffd190') +
    dot(4, -30, 36, ivory) +
    dot(-30, -21, 24, '#ff99a1') +
    g(29, -29, 1.5, 9, cherry) +
    p('M-52 21H47L28 77H-28Z', '#6bb8b1') +
    shine(3, 42),
  sodaCard = pol(r(-87, -60, 174, 120, '#f09d76') + g(0, 7, 0.48, 6, sodaSign)),
  map = (bg, ...xs) => bg + xs.map(([x, y, s, a, z]) => g(x, y, s, a, z)).join('');
const photoCards = map(
  desk(2),
  [90, 72, 0.8, -25, pol(g(0, -6, 0.66, 0, bowl))],
  [313, 104, 1, 4, pol(pair(false, false))],
  [560, 110, 0.8, 17, pol(g(0, -5, 0.66, 0, tree))],
);
const sliders = many(3, (i) => ln('M-30 ' + i * 12 + 'h60', ivory, 2) + dot([-10, 21, 6][i], i * 12, 4, mint));
const editor = (photo) => phone(g(0, -27, 0.46, 0, photo) + g(0, 31, 1, 0, sliders), sea),
  editPhone = editor(pair(false, true)),
  bigPhoto = (ed = false) => pol(pair(false, ed)),
  club = (i) =>
    pol(
      r(-90, -60, 180, 120, ['#8dc6d3', '#ec9873', '#9dd2ac', '#f5c57b'][i]) +
        g(-62, 8, 0.7, -8, face(true, { fruit: false })) +
        g(56, 5, 0.74, 9, face(true, { fruit: false })) +
        g(-2, 1, 0.94, 0, face(false)) +
        g(
          24,
          28,
          1,
          0,
          ln('M8 28L0-11', '#ffc692', 12) +
            oval(0, -10, 10, 13, '#ffcd91') +
            ln('M-6-14l-4-14M-2-18l-3-14M4-17l-1-14M9-14l1-13', '#ffcd91', 4),
        ),
    ),
  printPair = map(desk(3), [172, 99, 0.96, -6, bigPhoto(false)], [436, 95, 0.99, 4, bigPhoto(true)]),
  cat =
    dot(0, 0, 40, ivory) +
    p('M-32-16L-30-53-8-29M32-16L30-53 8-29Z', ivory) +
    ln('M-14-1q4-7 8 0m12 0q4-7 8 0M-4 8q5 9 10 0', ink, 3) +
    ln('M-25 26Q-74-57 0-74 74-57 25 26', ivory, 13),
  street =
    sky() +
    p('M0 130H640V200H0Z', '#74879a') +
    ln('M-10 149H640', ivory, 4) +
    many(2, (i) =>
      g(
        145 + 335 * i,
        145,
        1,
        0,
        oval(0, 0, 64, 64, '#d5f3e884') +
          ln('M0-61V61M-61 0H61M-43-43 43 43M-43 43 43-43', '#b3cae3', 2) +
          oval(0, 0, 65, 65, ink).replace('fill=', 'fill="none" stroke-width="7" stroke=') +
          dot(0, 0, 10, ink),
      ),
    ) +
    ln(
      'M145 145 243 55 282 145H145M282 145 411 50 480 145M411 50H243L229 25M196 25H257M411 50L400 14H372',
      '#48466f',
      10,
    );
export { cameraPhone, fringeOnly, photoPair, sodaSign };
export const print = storyPanels({
  open: map(
    classroom() + bunting,
    [415, 116, 0.88, 3, sign(true)],
    [154, 108, 0.76, 0, phone(dot(0, 0, 32, ivory) + dot(0, 0, 26, sea) + ln('M0 0V-20M0 0H11', ivory, 4), sea)],
    [80, 164, 0.75, 14, tape],
  ),
  choice: map(
    desk(2),
    [125, 117, 0.76, -9, sodaSign],
    [306, 102, 0.94, 9, editPhone],
    [491, 111, 1, -5, photoPair],
  ),
  b0: map(
    classroom() + bunting,
    [233, 107, 0.92, -12, cardPhone(false, sea, true)],
    [371, 104, 0.9, 9, cardPhone(false, red, true)],
    [510, 130, 1, 5, heart],
    [126, 102, 0.63, -19, heart],
  ),
  b1: printPair + g(560, 184, 1, -28, pencil),
  game: photoCards,
  m0: map(desk(0), [273, 124, 1.5, 4, bowl], [502, 107, 0.7, 16, camera(sea)]),
  m1:
    map(sky(true), [93, 125, 1.44, 3, tree], [295, 111, 1.19, -7, tree], [525, 135, 1.54, 13, tree]) + starString,
  m2: map(desk(2), [239, 109, 1.2, 11, lunch], [484, 116, 0.8, -9, lunch], [74, 94, 0.58, -30, pencil]),
  result:
    map(
      desk(1),
      [197, 96, 0.84, -13, phone(chat(true))],
      [377, 127, 1, 0, cat],
      [513, 113, 0.86, 27, bigPhoto(false)],
    ) + starString,
  a0: map(
    gradient('#4c4473', '#977996'),
    [400, 117, 1, 0, mirror],
    [254, 103, 0.97, -11, cardPhone(false, red, true)],
    [126, 48, 0.45, 0, heart],
    [145, 134, 0.82, -7, heart],
  ),
  a1: map(
    desk(1),
    [171, 101, 0.77, 0, mirror],
    [322, 100, 0.93, 9, phone(tinyPair(false, true), red)],
    [502, 123, 1.6, -22, cherry],
  ),
  a2: map(
    desk(0),
    [130, 54, 0.7, -12, sodaCard],
    [325, 96, 0.93, -10, editor(fringeOnly)],
    [501, 103, 0.84, 11, pol(fringeOnly)],
  ),
  a3: map(
    gradient('#ef8a69', '#f4c58a') + confetti,
    [186, 110, 2, -14, cherry],
    [368, 100, 1.04, 8, pol(pair(true, false))],
    [537, 83, 1, 15, cherry],
  ),
  a4: map(
    classroom() + bunting,
    [139, 120, 0.78, -7, sodaSign],
    [370, 109, 1, 5, photoPair],
    [530, 150, 1.15, 12, cherry],
  ),
  v0: map(
    train,
    [229, 112, 0.86, -17, cardPhone(false, sea, true)],
    [389, 98, 0.97, 9, photoPair],
    [543, 65, 0.8, 14, heart],
  ),
  v1: map(
    desk(2),
    [151, 102, 0.85, 15, bigPhoto(true)],
    [351, 107, 0.9, -7, editPhone],
    [505, 145, 1.87, 6, face(true, { edited: true, darkBrow: true })],
  ),
  v2: map(
    desk(3),
    [157, 77, 1.07, -14, bigPhoto()],
    [328, 137, 0.77, 15, bigPhoto(true)],
    [507, 99, 0.9, 0, phone(g(0, -18, 1, 0, tinyPair()) + g(0, 31, 1, 0, sliders), sea)],
  ),
  v3: map(
    train,
    [164, 111, 0.84, -8, pol(pair(true, false))],
    [325, 103, 0.81, 9, phone(chat(false), sea)],
    [526, 80, 1.37, 17, cherry],
  ),
  v4: map(
    desk(0),
    [261, 91, 1, 8, bigPhoto(false)],
    [445, 118, 1.38, -6, face(true)],
    [91, 116, 0.67, 8, sodaSign],
  ),
  w0: map(
    desk(1),
    [152, 77, 0.72, -8, club(0)],
    [280, 123, 0.67, 4, club(1)],
    [423, 87, 0.69, -6, club(2)],
    [551, 125, 0.68, 8, club(3)],
  ),
  w1: map(
    sky(),
    [113, 94, 1.05, -10, cone],
    [337, 117, 1.1, 12, cameraPhone],
    [511, 103, 1.23, 10, cone],
  ),
  w2: map(
    desk(0),
    [75, 115, 0.7, -20, sodaCard],
    [
      279,
      108,
      0.96,
      14,
      phone(g(0, 0, 0.49, 0, pair(false, false)) + ln('M-19-55h38M-8 54H8', ivory, 4), '#f2bc63'),
    ],
    [459, 112, 1, 2, bigPhoto(false)],
  ),
  w3: street,
  w4: map(
    desk(2),
    [183, 91, 0.97, 7, bigPhoto(false)],
    [427, 104, 1, -4, pol(fringeOnly)],
    [572, 182, 0.8, 0, dot(0, 0, 21, sun) + dot(0, 0, 15, '#d39452')],
  ),
  r0:
    map(
      desk(1),
      [136, 139, 0.67, -12, heart],
      [333, 104, 0.96, 6, photoPair],
      [493, 64, 1.1, 13, heart],
      [568, 159, 0.6, 11, heart],
    ) + starString,
  r1: map(desk(3), [217, 96, 0.85, -8, cameraPhone], [442, 98, 0.85, 13, cone]),
  r2: map(
    desk(1),
    [190, 108, 0.97, -10, phone(tinyPair(), '#e8b74c')],
    [397, 104, 1, 8, bigPhoto(false)],
    [519, 54, 1.2, 18, tape],
  ),
  r3: map(
    desk(2),
    [210, 111, 0.83, -15, pol(pair(true, false))],
    [414, 95, 0.94, 7, bigPhoto()],
    [508, 155, 1.96, -4, cherry],
  ),
  r4: map(
    desk(0) + confetti,
    [209, 102, 1.05, -7, pol('', true)],
    [416, 108, 0.97, 8, pol('', true)],
    [341, 88, 1.7, 0, cherry],
  ),
});
