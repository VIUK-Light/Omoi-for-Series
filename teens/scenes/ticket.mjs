// The live ticket, drums and bass connect the group's conversations at home and at school.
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
  gradient,
  shade,
  desk,
  sky,
  classroom,
  storyPanels,
} from './panels.mjs?v=1';

const plum = '#493754',
  blue = '#458cb5',
  brass = '#cd8249',
  cream = '#fff9ec';
const star = p('M0-21 6-7 21-6 10 5 13 20 0 12-13 20-10 5-21-6-6-7Z', ivory);
const paper = r(-96, -43, 196, 94, '#351e3954', 7) + r(-98, -49, 196, 94, ivory, 7);
export const stub =
  paper +
  r(-95, -46, 134, 88, '#ed7453', 5) +
  r(-88, -40, 120, 76, '#c94c53', 3) +
  p('M-85 32V-36H-59L-12 32ZM-51-36H-21L24 32H4Z', '#df6156') +
  g(-29, -7, 1.15, 0, star) +
  ln('M-68 23H10', sun, 5) +
  many(7, (i) => dot(49, -38 + i * 12, 2.5, brass)) +
  many(9, (i) => r(61 + i * 3, -30, 1 + (i % 2), 45, ink)) +
  r(61, 23, 26, 5, brass, 2);
export const signedStub =
  paper +
  ln('M-72-21H69M-72-10H-30M-21-10H24', '#cca885', 4) +
  ln('M-63 18q21-24 9 4l12-8-4 12 23-13q3 18 20-3l-4 13m25 2 31-25-17 27 28-16', blue, 4);
const stick = ln('M-108 1H87', brass, 11) + ln('M-108-2H75l28 2', '#ffe7ac', 7) + oval(107, 0, 8, 5, '#ffe7ac');
const sticks = g(-9, 8, 1, -16, stick) + g(9, -12, 0.98, -10, stick);
const drum =
  shade(0, 61, 117) +
  r(-108, -20, 216, 70, sea) +
  oval(0, 48, 108, 21, ink) +
  oval(0, 43, 108, 20, mint) +
  oval(0, 37, 108, 19, sea) +
  p('M-85-12H-44V53L-85 43ZM41-22H67V51L41 55Z', '#378f97') +
  many(7, (i) => {
    const x = (i - 3) * 33,
      y = 17 - (x * x) / 700;
    return ln('M' + x + ' ' + y + 'v38', ink, 7) + r(x - 5, y + 7, 11, 20, '#c8dcde', 3);
  }) +
  oval(0, -13, 110, 32, ink) +
  oval(0, -18, 110, 31, '#c4dbd9') +
  oval(0, -18, 101, 25, cream) +
  oval(0, -19, 96, 21, '#e1cfc3') +
  oval(0, -16, 94, 19, ivory);
// Takumi's six-string guitar and Naoki's bass identify different speakers.
export const guitar =
  p(
    'M-7-40C-35-61-79-56-83-10S-56 64-11 43Q9 32 30 40Q54 50 59 26Q29 29 30 0Q31-29 54-28Q51-50 25-40Q9-32-7-40Z',
    ink,
  ) +
  p(
    'M-8-34C-40-55-77-44-77-5S-53 56-15 38Q7 26 31 35Q42 39 49 32Q23 32 24-1Q26-31 46-33Q43-41 25-34Q8-26-8-34Z',
    red,
  ) +
  p('M-42-24Q-29-36 3-22L26-27Q6 1 31 29Q6 21-12 27Q-53 29-42-24Z', ivory) +
  r(-38, -15, 7, 30, ink, 2) +
  r(-23, -14, 8, 28, plum, 2) +
  r(-4, -14, 8, 28, plum, 2) +
  r(8, -12, 132, 24, ink, 3) +
  many(12, (i) => r(15 + i * 9, -10, 2, 20, '#90656a')) +
  p('M135-11L174-17L181 0L174 17L135 11Z', ink) +
  p('M138-8L171-12L176 0L171 12L138 8Z', red) +
  many(
    6,
    (i) =>
      ln('M-36 ' + (i * 3 - 7.5) + 'h199', '#edc497', 1.2) +
      dot(142 + (i % 3) * 13, (i < 3 ? -1 : 1) * (14 + (i % 3)), 4, sun),
  ) +
  dot(-60, 15, 5, ink) +
  dot(-46, 28, 4, ink);
export const bass =
  p(
    'M0 41Q-8 27-24 40Q-53 60-55 30Q-55 19-37 9Q-13-5-31-38Q-48-71-21-83Q16-102 39-76Q54-61 34-34Q21-11 35 8Q47 28 34 28Q18 29 10 14Z',
    ink,
  ) +
  p(
    'M-3 31Q-21 25-33 38Q-50 49-48 25Q-11 11-23-30Q-48-66-21-78Q13-94 34-71Q46-58 28-34Q16-10 31 11L25 15Q16 5 5 7Z',
    mint,
  ) +
  p('M-6 11Q-32-3-14-35L14-49Q31-35 8-4Z', cream) +
  r(-12, -5, 25, 153, ink, 3) +
  r(-8, 0, 16, 144, '#8f5547') +
  r(-13, 131, 26, 41, sea, 6) +
  many(11, (i) => r(-9, 10 + i * 11, 18, 2, '#ffe2a4')) +
  r(-16, -61, 32, 8, ivory, 2) +
  r(-19, -20, 38, 8, plum, 3) +
  many(4, (i) => ln('M' + (-6 + 4 * i) + '-59v217', '#ebc9a1', 1.2) + dot(-14, 137 + i * 9, 3, sun)) +
  dot(23, -55, 4, ink) +
  dot(26, -41, 4, ink);
const cymbal =
  ln('M0-31V91M0 54l-25 38M0 54l27 38', ink, 6) +
  oval(0, -6, 83, 12, brass) +
  oval(0, -10, 83, 10, sun) +
  oval(0, -14, 21, 7, brass) +
  r(-5, -26, 10, 14, ink, 4);
const kit =
  ln('M-72 50V-29H72V50M-71-2L-96 8M72-2 96 8M-58-30-73-62M57-32 73-62', plum, 7) +
  many(4, (i) =>
    g(-84 + i * 56, i % 3 ? -12 : 9, 1, i % 3 ? -8 : 10, oval(0, 0, 29, 10, ink) + oval(0, -4, 25, 7, blue)),
  ) +
  many(2, (i) => g(i ? 78 : -78, -59, 1, i ? 13 : -9, oval(0, 0, 34, 9, plum))) +
  r(-15, 19, 30, 39, ink, 8) +
  oval(0, 31, 12, 14, blue);
const bandRoom =
  gradient('#493558', '#966183') +
  many(13, (i) => r(i * 52, 0, 9, 166, '#31214532')) +
  r(0, 145, 640, 55, '#423653') +
  ln('M0 169H640M0 193H640', '#70527a', 2) +
  p('M181 0H230L397 199H89ZM459 0H498L640 175H336Z', '#ffd2992c') +
  many(2, (i) =>
    g(
      i ? 535 : 93,
      124,
      0.88,
      0,
      r(-70, -51, 140, 109, ink, 6) +
        r(-64, -31, 128, 80, '#745466', 4) +
        many(12, (j) => r(-60, -28 + j * 6, 120, 2, plum)) +
        many(6, (j) => dot(-51 + j * 13, -41, 3, j ? ivory : red)),
    ),
  );
const bubble = (out, short = false) => {
  const color = out ? mint : cream,
    w = short ? 45 : 64;
  return (
    r(out ? 35 - w : -35, -10, w, 20, color, 6) +
    p(out ? 'M25 5l14 7-5-15Z' : 'M-25 5l-14 7 5-15Z', color) +
    r(out ? 43 - w : -29, -2, w - 18, 4, out ? sea : '#b08180', 2)
  );
};
const callIcon = dot(0, 0, 26, '#51c9a5') + p('M-14-12Q-17 9 10 15L17 8 8 1 4 5Q-5 3-7-4L-2-9-9-17Z', ivory);
const phone = (screen, color = plum) =>
  r(-47, -86, 101, 185, '#23163459', 17) +
  r(-50, -93, 100, 185, ink, 16) +
  r(-44, -86, 88, 171, color, 12) +
  r(-16, -85, 32, 6, ink, 3) +
  r(-14, 76, 28, 3, cream, 1) +
  screen;
const incoming = phone(
  g(0, -43, 1, 0, bubble(false)) + g(0, 0, 1, 0, bubble(true, true)) + g(0, 41, 1, 0, bubble(false)),
  blue,
);
const call = phone(
  dot(0, -30, 26, mint) + dot(0, -36, 8, sea) + oval(0, -19, 14, 9, sea) + g(0, 41, 0.75, 0, callIcon),
  '#296a78',
);
const threat = phone(
  p('M0-64-26-22H26Z', red) +
    ln('M0-49V-38', cream, 5) +
    dot(0, -31, 2.5, cream) +
    g(0, 7, 1, 0, bubble(false)) +
    g(0, 41, 1, 0, bubble(false, true)),
  '#7e395a',
);
const screenshot = phone(
  r(-38, -61, 76, 120, blue, 6) +
    g(0, -24, 0.86, 0, bubble(true)) +
    g(0, 13, 0.86, 0, bubble(false)) +
    ln('M-35-47v-10h9M25-57h9v10M-35 44v10h9M25 54h9v-10', ivory, 3),
);
// The ticket stays inside the clear case until Sota changes it a week later.
const stubScale = 0.65;
const clearCase = (contents) =>
  r(-52, -94, 110, 200, '#2619344d', 18) +
  r(-55, -100, 110, 200, '#c0edf94a', 18) +
  contents +
  '<rect x="-54" y="-99" width="108" height="198" rx="18" fill="none" stroke="#b4e5ef" stroke-width="4"/>' +
  '<rect x="-45" y="-90" width="43" height="43" rx="10" fill="none" stroke="#b4e5ef" stroke-width="3"/>' +
  p('M-51-23L49-83V-61L-51-1ZM-51 9L49-51V-42L-51 18Z', '#fff9ec30') +
  ln('M-49 40v39q0 15 15 15h27M49-66v48', cream, 2.5);
export const phoneWithTicket = clearCase(
  r(-50, -95, 100, 190, ink, 15) +
    r(-45, -90, 90, 180, blue, 12) +
    r(-44, -90, 42, 42, ink, 10) +
    dot(-32, -78, 9, '#68577d') +
    dot(-32, -78, 5, '#171933') +
    dot(-14, -59, 9, '#68577d') +
    dot(-14, -59, 5, '#171933') +
    dot(-13, -79, 4, ivory) +
    g(0, 22, stubScale, -87, stub),
);
const emptyCase = clearCase(r(-44, -89, 41, 41, '#ba7753', 10));
export const earbud = dot(0, 0, 13, ivory) + r(-5, 2, 10, 26, ivory, 4) + dot(-3, -2, 6, sea);
const idCard =
  r(-63, -38, 126, 80, ivory, 4) +
  r(-63, -38, 126, 14, blue, 3) +
  r(-54, -14, 36, 46, '#aad7e1') +
  dot(-36, 1, 10, plum) +
  oval(-36, 23, 16, 10, plum) +
  ln('M-5-7H45M-5 8H26M-5 23H34', brass, 5);
const shop =
  r(-153, -92, 306, 176, ink, 12) +
  r(-144, -82, 288, 153, '#fdf5df', 8) +
  r(-144, -82, 288, 22, sea, 4) +
  many(3, (i) => dot(-131 + 12 * i, -71, 3, cream)) +
  g(-42, 7, 0.77, 0, kit) +
  ln('M56-40h67M56-25h55', plum, 7) +
  r(52, 5, 78, 25, red, 6) +
  ln('M63 18h50', ivory, 5) +
  p('M-151 77H151L182 91Q185 99 168 99H-168Q-185 99-182 91Z', '#adc4cd');
const windowNight =
  sky(true) +
  ln('M134 0V160M0 81H272M272 0V157', ink, 8) +
  p('M272 0H640V200H272ZM0 0H54Q22 89 45 160H0Z', '#5a466b') +
  p('M250 0H306L341 151H260Z', '#80698b') +
  p('M0 144L640 113V200H0Z', '#af6971') +
  p('M0 161L640 123V200H0Z', '#e68b78');
const lamp =
  oval(0, 75, 56, 9, ink) +
  ln('M0 74V-12', ink, 7) +
  p('M-37-63H37L63-5H-63Z', '#fdad58') +
  oval(0, -5, 63, 10, '#ffe7a5') +
  p('M-56 0L-128 92H123L52 0Z', '#ffd08837');
const deskNight = windowNight + g(564, 74, 1, 0, lamp);
const kettle =
  r(-33, -21, 66, 53, sea, 12) +
  ln('M24-10Q68-30 46 15L25 22', sea, 9) +
  p('M-28-13-61-25-30 10Z', sea) +
  ln('M-24-23Q-24-81 24-23', ink, 6) +
  r(-9, -32, 18, 11, ink, 3) +
  r(-22, -26, 44, 5, mint, 2);
const kitchen = (night = true) =>
  (night
    ? windowNight
    : gradient('#736398', '#ffbf7a') +
      dot(165, 98, 36, '#ffe6b4') +
      r(0, 113, 240, 20, '#634969') +
      ln('M84 0V124M0 69H240', plum, 7)) +
  r(240, 0, 400, 152, night ? '#a0616d' : '#f2b277') +
  many(8, (i) => ln('M' + (246 + i * 54) + ' 0v140', '#8f4c6344', 3)) +
  many(3, (i) => ln('M240 ' + (21 + 54 * i) + 'h410', '#87495e44', 3)) +
  r(0, 123, 640, 77, night ? '#603957' : '#b96855') +
  p('M0 123H640V155L0 184Z', night ? '#cb7161' : '#f9c67e') +
  g(553, 87, 1.02, 0, kettle);
export const pan =
  ln('M-7-24 157-45', ink, 22) +
  p('M-116-20H85L64 44H-89Z', ink) +
  p('M-104-15H72L55 34H-82Z', '#71516c') +
  p('M-94-10H65L60 4H-87Z', sun) +
  r(-89, -14, 144, 25, '#e98c41', 9) +
  r(-89, -18, 144, 20, sun, 8) +
  ln('M-68-12H4m14 0h19', ivory, 4);
const envelope =
  r(-102, -56, 212, 132, '#45223c4d', 5) +
  r(-105, -64, 210, 128, '#c68245', 3) +
  p('M-105-64H105L0 22Z', '#ab5b39') +
  p('M-105-64H105L0 10Z', '#fbc880') +
  p('M-105 64L-7-10Q0-14 7-10L105 64Z', '#e59c59');
const portrait =
  r(-75, -83, 150, 166, '#713e39', 5) +
  r(-68, -76, 136, 152, sun) +
  r(-63, -71, 126, 142, ivory) +
  r(-54, -61, 108, 122, '#9fd9d1') +
  oval(-5, 1, 34, 34, '#ffb37c') +
  p('M-42-11Q-38-62 4-51Q28-47 29-11Z', red) +
  p('M-38-16Q-18-30 32-22L47-15Q50-8 26-9Z', '#a5474a') +
  dot(-19, -4, 3, ink) +
  dot(8, -4, 3, ink) +
  p('M-19 9H9Q-2 33-19 9', plum) +
  r(-16, 9, 6, 4, cream) +
  r(0, 9, 6, 4, cream) +
  p('M-45 61Q-41 24-15 25L-4 35 8 25Q33 24 40 61Z', cream) +
  ln('M-35 50-23 31-4 43 10 29', blue, 4) +
  g(
    31,
    34,
    1,
    -11,
    oval(0, 0, 21, 22, brass) +
      ln('M-15-5V-20M-5-8V-26M5-9V-26M15-4V-17', brass, 9) +
      ln('M-15-8Q0 7 14-8', '#8e4941', 4),
  );
const hall =
  gradient('#ffc270', '#f7d599') +
  p('M0 0H172V200H0Z', '#934946') +
  r(27, 0, 128, 200, '#ba6851') +
  ln('M7 0V200M17 0V200M586 0V182', plum, 6) +
  r(175, 0, 11, 200, brass) +
  p('M217 137 640 125V200H217Z', '#93534e') +
  p('M205 131 640 119V132L205 146Z', '#c36848') +
  p('M257 0H333L454 132H378Z', '#fff3b364');
const latch =
  r(-26, -34, 52, 68, ink, 11) +
  r(-23, -30, 46, 60, brass, 9) +
  dot(0, 0, 18, sun) +
  r(-23, -6, 46, 12, ivory, 5) +
  ln('M27 0H82', ink, 11);
const locked =
  gradient('#9f4d47', '#ec995a') +
  many(6, (i) => r(10 + i * 86, 0, 5, 200, '#803b4140')) +
  r(420, 0, 220, 200, '#814149') +
  r(469, 0, 171, 200, '#542e48') +
  ln('M487 0V200', sun, 5) +
  g(405, 54, 0.86, 0, latch) +
  g(405, 145, 0.86, 0, latch);
const phoneBase =
  r(-84, -33, 168, 107, '#8c5252', 13) +
  r(-79, -42, 158, 106, ivory, 12) +
  r(-44, -27, 88, 18, sea, 5) +
  many(12, (i) => r(-37 + (i % 3) * 27, 3 + 12 * Math.floor(i / 3), 20, 8, '#bd8f78', 3));
const housePhone =
  phoneBase +
  p('M-100-43Q-93-74 0-71Q90-74 100-43L95-19H51L45-43H-45L-51-19H-94Z', plum);
// The woman keeps the dispatcher on the line. The cord leads down to her offscreen.
const handsetCord = 'M79 12q20 0 27 10' + 'c14 15 18-11 6-4s-2 18 6 12'.repeat(5) + 'q24 15 22 66';
const phoneInUse =
  phoneBase +
  r(-72, -34, 21, 24, '#c1836c', 6) + r(51, -34, 21, 24, '#c1836c', 6) +
  ln(handsetCord, ink, 8) + ln(handsetCord, '#e2ad89', 4);
const station =
  gradient('#84528c', '#ffc783') +
  dot(455, 98, 40, '#ffe69f') +
  many(16, (i) => r(i * 45, 86 + Math.sin(3 * i) * 21, 43, 100, '#805473')) +
  ln('M0 54L640 26M0 71L640 43M28 0V200M528 0V200', plum, 7) +
  p('M0 0H610L0 34Z', ink) +
  r(0, 130, 640, 70, '#583958') +
  many(4, (i) => r(85, 98 + i * 28, 461, 23, '#c47857', 5)) +
  ln('M140 92V204M484 92V204', ink, 10);
const calendar =
  r(-108, -72, 216, 144, ivory, 9) +
  r(-108, -72, 216, 26, sea, 4) +
  many(21, (i) =>
    r(
      -96 + (i % 7) * 28,
      -33 + Math.floor(i / 7) * 32,
      23,
      25,
      i % 7 === 5 ? '#9cd7e1' : i % 7 === 6 ? '#f6b2a3' : '#eddabe',
      3,
    ),
  );
const weekend = calendar + ln('M45 13H94', red, 5);
const rehearsal = calendar + oval(56, 12, 13, 15, sea) + oval(56, 12, 10, 12, '#9cd7e1');
const note =
  r(-90, -70, 180, 143, ivory, 3) +
  many(5, (i) => ln('M-62 ' + (-34 + 19 * i) + 'h' + (125 - (i % 3) * 21), '#b7afba', 4));
const pen = ln('M-74 0H62', ink, 11) + p('M-74-5-91 0-74 5Z', brass) + ln('M36 0h8', sun, 11);
const board =
  classroom() +
  r(35, 5, 548, 168, '#95564b', 3) +
  r(43, 13, 532, 151, '#d89865') +
  many(4, (i) =>
    g(
      126 + i * 126,
      90,
      0.61,
      i % 2 ? -4 : 5,
      r(-91, -103, 182, 212, i === 2 ? '#ffe8aa' : cream) +
        many(4, (j) => ln('M-66 ' + (-60 + j * 42) + 'h112m-112 13h52', i === 2 ? sea : '#b29695', 6)) +
        dot(0, -95, 9, red),
    ),
  );
const monitor =
  r(-110, -72, 220, 144, ivory, 10) +
  r(-97, -62, 160, 118, ink, 6) +
  r(-89, -54, 144, 102, '#a9d9cf', 4) +
  dot(-18, -16, 24, brass) +
  p('M-46-22Q-19-65 4-29L20-24Z', sea) +
  r(-53, 6, 65, 42, blue, 7) +
  r(-69, 16, 101, 32, '#e39c50') +
  r(-26, 16, 14, 32, ivory) +
  dot(85, -36, 8, red) +
  r(73, 18, 23, 24, sea, 5);
const bowl =
  oval(0, 7, 69, 20, cream) +
  p('M-69 7Q-58 59 0 55Q59 59 69 7Q-3 31-69 7Z', sea) +
  ln('M-57 25Q0 57 57 25', mint, 6) +
  r(-22, 49, 44, 10, ink, 3);
const cabinet =
  r(0, 0, 640, 200, '#a25149') +
  r(34, 0, 574, 186, '#713f42') +
  r(66, 0, 509, 164, '#ba7753') +
  r(32, 156, 577, 44, '#eda36b') +
  r(275, 165, 93, 11, brass, 6);

// A taller stage composition for the shelf. The half-ticket also appears on the last route.
export const ticketCover =
  '<g transform="scale(1 1.8)">' +
  gradient('#282547', '#be5368') +
  '</g>' +
  many(9, (i) => r(i * 85, 0, 22, 360, '#241e4736')) +
  p('M10 0H82L351 328H86ZM503 0H575L641 271H274Z', '#ffc16a45') +
  many(4, (i) => g(54 + i * 177, 13, 1, 0, dot(0, 0, 19, ink) + dot(0, 5, 13, sun))) +
  g(137, 117, 1.29, -8, cymbal) +
  g(527, 106, 1.18, 13, cymbal) +
  g(327, 224, 1.8, 0, drum) +
  g(325, 175, 1.41, 0, sticks) +
  g(191, 222, 1.22, 16, phoneWithTicket) +
  g(316, 79, 2.4, -5, bubble(false)) +
  g(458, 171, 2.4, 8, bubble(true, true));
const callOnHold = call + g(0, -57, 1, 0, bubble(false));
const twoSticks = g(338, 96, 1.27, 14, sticks);

export const ticket = storyPanels({
  open: deskNight + g(252, 105, 1.22, 79, phoneWithTicket) + g(439, 55, 2.2, 6, bubble(false)),
  choice: windowNight + g(355, 101, 0.96, 0, shop) + g(142, 122, 0.94, -14, idCard) + g(522, 104, 0.93, 11, call),
  b0: hall + g(461, 76, 0.65, 0, portrait) + g(241, 115, 1.17, -8, envelope),
  b1:
    deskNight +
    g(328, 92, 0.91, -10, threat) +
    ln('M343 174C351 212 445 173 467 143M412 177Q515 164 547 204', mint, 4) +
    g(482, 122, 1.04, 35, earbud),
  game:
    bandRoom +
    g(77, 120, 0.83, -44, guitar) +
    g(521, 130, 0.95, 0, drum) +
    g(299, 44, 2.5, 0, bubble(false)) +
    g(331, 105, 2.5, 0, bubble(true, true)) +
    g(281, 166, 2.5, 0, bubble(false)),
  m0: bandRoom + g(111, 125, 1.03, -33, guitar) + g(437, 83, 3.8, 0, bubble(false)),
  m1: desk(1) + g(445, 128, 0.95, -12, drum) + g(428, 96, 0.92, -14, sticks) + g(195, 84, 3.6, 0, bubble(true)),
  m2: desk(3) + g(310, 94, 1.22, 5, weekend) + g(515, 120, 0.96, 20, pen),
  result:
    desk(1) +
    g(489, 63, 2.7, 0, bubble(true)) +
    g(320, 100, 0.96, -10, screenshot) +
    g(148, 132, 2.7, 0, bubble(false)),
  // The same doorway, with and without the handover.
  a0: station + g(314, 147, 0.78, 64, incoming),
  v0: kitchen(false) + g(164, 112, 0.44, 0, bowl) + g(361, 128, 0.97, 2, housePhone),
  w0:
    desk(3) +
    g(310, 102, 1.18, 7, note) +
    g(436, 102, 1, -58, pen) +
    g(
      161,
      92,
      0.83,
      -8,
      r(-45, -57, 90, 127, plum, 4) + r(-38, -50, 76, 111, sea, 3) + r(-17, -37, 39, 8, sun, 3),
    ),
  r0: hall + g(138, 141, 0.87, 16, envelope) + g(354, 98, 1.16, -3, portrait),
  a1: locked + g(195, 111, 0.92, -11, call),
  v1:
    gradient('#302640', '#675075') +
    dot(350, 99, 103, ink) +
    dot(350, 99, 92, '#ffd697') +
    p('M268 118Q349 85 438 114A92 92 0 0 1 268 118', '#a66e63') +
    dot(349, 69, 23, plum) +
    p('M302 177Q304 79 349 89Q398 91 396 177Q350 204 302 177Z', plum) +
    g(371, 75, 0.21, -16, phone('', blue)) +
    ln('M381 142L369 94', plum, 15) +
    g(88, 126, 0.72, 14, phoneInUse),
  w1: bandRoom + g(149, 64, 0.94, -13, cymbal) + g(283, 123, 1.12, 0, drum) + g(457, 136, 1.15, -36, bass),
  r1: locked + g(210, 122, 1.11, -14, envelope),
  // Two bandmates, or the kitchen at home.
  a2:
    deskNight +
    g(267, 101, 1, -9, phone(g(0, -5, 1, 0, bubble(false)), blue)) +
    ln('M281 191C380 193 368 127 422 142S484 175 497 150', mint, 4) +
    g(507, 128, 0.9, 26, earbud),
  v2: desk(1) + g(191, 128, 1.27, -46, bass) + g(384, 96, 1.12, -4, rehearsal) + g(522, 109, 0.82, 11, call),
  w2: board + g(117, 157, 1, -22, bass),
  r2:
    bandRoom +
    g(148, 130, 1, 0, drum) +
    g(486, 131, 1.14, 25, bass) +
    ln('M301 0L335 71 308 80 356 200', ivory, 6),
  a3: kitchen() + g(194, 130, 0.93, -7, pan) + g(439, 101, 0.94, 8, threat),
  v3: kitchen() + g(77, 98, 0.55, -10, pan) + g(271, 100, 0.94, -10, threat) + g(408, 102, 0.98, 11, call),
  w3:
    gradient('#805272', '#d28867') +
    ln('M56 0V200M572 0V200', '#793d58', 9) +
    g(333, 102, 1.2, -3, monitor) +
    ln('M498 39l25-16M504 58l38-3M504 75l21 8', sun, 6),
  r3:
    desk(0) +
    g(183, 49, 1, 0, bowl) +
    ln('M282 156 514 38M401 177 587 75', plum, 9) +
    ln('M480 55 490 50M554 93 567 86', mint, 10),
  // The untold part of the invitation and the keepsake Sota can't throw away.
  a4:
    windowNight +
    g(377, 99, 0.89, -14, phoneWithTicket) +
    g(204, 86, 1.45, 0, callIcon) +
    ln('M258 81v10m10-20v30m10-40v50m10-40v30m10-20v10', mint, 5),
  v4: desk(1) + g(304, 106, 1.8, -82, bass) + g(172, 95, 0.94, 14, callOnHold),
  w4: cabinet + g(218, 76, 1.05, 83, emptyCase) + g(441, 80, 1.05 * stubScale, -6, signedStub),
  r4:
    bandRoom +
    g(136, 106, 0.88, 8, cymbal) +
    g(452, 117, 1.26, 0, drum) +
    twoSticks +
    g(259, 115, 1.12, -8, signedStub),
});
