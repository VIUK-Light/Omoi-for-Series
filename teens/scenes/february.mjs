// The cafe window, the evening walk and the memory of a winter station.
const at = (piece, x, y, size = 1, angle = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${size})">${piece}</g>`;
const town = (night = false) => `
  <defs><linearGradient id="sky" x2="0" y2="1">
    <stop stop-color="${night ? '#303759' : '#9980a0'}"/>
    <stop offset=".64" stop-color="${night ? '#926683' : '#ffac83'}"/>
    <stop offset="1" stop-color="#ffe4ac"/>
  </linearGradient></defs>
  <path fill="url(#sky)" d="M0 0h640v200H0Z"/>
  <circle cx="466" cy="71" r="${night ? 14 : 36}" fill="#ffedb8"/>
  <path fill="#ffdab4" opacity=".56" d="m25 39 100-9 141 6-77 3-5 4Zm311 33 123-9 27 3 154-5v5l-185 5-42 5Z"/>
  <path fill="#75607b" d="M0 60h84v38h29V73h45v32h69v-9h119V73h76v35h66V88l54-27 55 30h43v109H0Z"/>
  <path fill="#414663" d="M0 109h62V83h83v57h46v-20l40-28 46 27v16h79v-23h57v35h110v-45h76V65h41v135H0Z"/>
  <path stroke="#ffcc90" stroke-width="8" stroke-dasharray="11 9" d="M77 100h58m83 24h37m278-6h48M355 86h50m205-5h22"/>
  <path fill="none" stroke="#323752" stroke-width="2" d="M0 15q235 102 531 0l109 15M0 30q245 101 531-8L640 50"/>
  <path stroke="#343550" stroke-width="7" d="M530 0v163M500 22h56M99 24v96M78 45h40"/>
  <path fill="#262e49" d="M0 159h640v41H0Z"/>`;
const cafe = town() + `
  <path stroke="#383653" stroke-width="16" d="M211 0v115M575 0v119M0 110h640"/>
  <path fill="#783f57" d="M0 84h129q22 0 22 19v43H0ZM522 96q0-18 18-18h100v69H522Z"/>
  <path fill="#bf796a" d="M0 132h640v68H0Z"/>
  <path fill="#ffc988" d="M220 132h320l-126 68H88Z"/>
  <path fill="#fff1cd" opacity=".23" d="M303 0h55L230 111h-55Zm70 0h10L255 111h-10Z"/>`;
const tea = `
  <ellipse cy="48" rx="56" ry="10" fill="#4a2949" opacity=".5"/>
  <path fill="none" stroke="#40324c" stroke-width="6" d="M0 23l21-85 21-8"/>
  <path fill="#ffefd0" fill-opacity=".6" stroke="#ffeec9" stroke-width="4" d="M-31-34h62l-7 76q-24 8-48 0Z"/>
  <path fill="#ad4332" d="M-26-14h52l-5 51q-21 7-42 0Z"/>
  <circle cx="9" cy="1" r="17" fill="#ffb941" stroke="#ffe587" stroke-width="4"/>
  <path fill="none" stroke="#ffe692" stroke-width="2" d="M-7 1h32M9-15v32M-2-10l22 22M-2 12l22-22"/>
  <path fill="#ffecc1" opacity=".7" d="m-16-23 15-4 4 15-15 5Zm4 29 13 5-3 14-16-6Z"/>
  <path stroke="#fffbdc" stroke-width="4" d="M-22-26l4 49"/>`;
const table = `
  <path fill="#a46058" d="M0 0h640v200H0Z"/>
  <path fill="#edaa76" d="M106 0h183L99 200H0v-85Zm201 0h279L396 200H117Z"/>
  <path opacity=".33" stroke="#682f45" stroke-width="3" d="M0 37h640M0 120h640M0 179h640"/>
  <path opacity=".45" stroke="#ffdb91" stroke-width="2" d="M0 40h640M0 123h640M0 182h640"/>`;
const note = `
  <path fill="#4d3149" opacity=".45" d="M-62-75H45l11 13V88H-62Z"/>
  <path fill="#ffefd7" d="M-52-78H54V70l-15 9-8-6-7 6-8-6-7 6-8-6-7 6-8-6-7 6-8-6-7 6-16-9Z"/>
  <path stroke="#646079" stroke-width="5" stroke-linecap="round" stroke-dasharray="25 8 5 9 30" d="M-36-53h58M-36-25h74M-36-2h66"/>
  <path stroke="#daa990" stroke-width="2" d="M-36 28h71M-36 48h71"/>`;
const pen = `
  <path fill="#323656" d="M-7-68h14v119L0 71l-7-20Z"/>
  <path fill="#d8e3e5" d="M-7 51H7L0 65ZM-7-55H7v6H-7Z"/>
  <path stroke="#8cb3bd" stroke-width="3" d="M-4-49v90M4-53h9v34"/>`;
const phone = (screen = '') => `
  <rect x="-54" y="-86" width="103" height="186" rx="17" fill="#4d3149" opacity=".5"/>
  <rect x="-49" y="-91" width="100" height="182" rx="15" fill="#222641"/>
  <rect x="-43" y="-85" width="88" height="166" rx="10" fill="#454965"/>
  <path fill="#71748a" opacity=".35" d="M-43-35 7-85h27l-77 78Zm0 38 88-88v24l-88 88Z"/>
  <rect x="-13" y="-86" width="27" height="6" rx="3" fill="#222641"/>${screen}`;
const message = phone(`
  <rect x="-36" y="-36" width="65" height="30" rx="9" fill="#ffe4b8"/>
  <rect x="-24" y="4" width="60" height="36" rx="9" fill="#78c3bd"/>
  <path stroke="#555570" stroke-linecap="round" stroke-width="4" d="M-26-25h38m-38 9h23M-14 17h38m-38 10H8"/>`);
// Haru first saves the back of the receipt in Photos. In the extra route
// both messages she shows her sister came from the same sender.
const receiptPhoto = phone(`
  <path fill="#c08565" d="M-43-64h88V58h-88Z"/>
  <path fill="#ffdd93" d="M-43-64h35L-43 8Zm88 31V6L19 58H0Z"/>
  ${at(note,0,-4,.61,4)}
  <path d="M-27-79l-5 5 5 5M-7 69h14" stroke="#f3edd2" fill="none" stroke-linecap="round" stroke-width="3"/>
  <path fill="#c3d4d7" d="M17-76h4v4h-4zm7 0h4v4h-4zm7 0h4v4h-4Z"/>`);
const twoReplies = phone(`
  <g stroke="#afb1c7" stroke-width="4" stroke-linecap="round">
    <path d="M-11-64h22M-7-5H7"/>
  </g>
  <path fill="#ffecbf" d="M-36-43q0-9 9-9h40q9 0 9 9v14q0 9-9 9h-39l-13 5 3-11Z"/>
  <path fill="#ffecbf" d="M-36 16q0-9 9-9h50q9 0 9 9v27q0 9-9 9h-49l-13 5 3-11Z"/>
  <path fill="none" stroke="#505071" stroke-width="4" stroke-linecap="round" d="M-26-41H11M-26-31H3M-26 19H21M-26 29H9m6 0h5M-26 39H4"/>`);
const call = phone(`
  <circle cy="-15" r="18" fill="#ffe0ba"/><circle cx="-20" cy="49" r="12" fill="#f47a73"/>
  <circle cx="20" cy="49" r="12" fill="#80d2ba"/>
  <path stroke="#ffdfa4" stroke-width="7" stroke-linecap="round" fill="none" d="M73-50q23 33 0 68m18-84q34 48 0 102M-72-54q-26 40 0 75m-19-89q-34 51 0 103"/>`);

const mug = color => `
  <ellipse cy="33" rx="56" ry="10" fill="#3c324c" opacity=".42"/>
  <path fill="none" stroke="${color}" stroke-width="10" d="M28-19q38-5 24 20-6 12-26 12"/>
  <path fill="${color}" d="M-35-29h70l-5 52q-3 18-30 17-26 0-30-17Z"/>
  <ellipse cy="-28" rx="35" ry="10" fill="#ffebcb"/><ellipse cy="-27" rx="30" ry="7" fill="#713e46"/>
  <path fill="none" stroke="#fffbd9" stroke-width="5" opacity=".67" d="M-13-46q-11-12 1-26t0-25M5-44q-8-9 1-19t1-23"/>`;
const street = town(true) + `
  <path stroke="#20253f" stroke-width="7" d="M0 127h640M0 148h640"/>
  <path stroke="#20253f" stroke-width="37" stroke-dasharray="6 54" d="M20 146h620"/>
  <path fill="#ffc88e" opacity=".31" d="M146 30h53l138 170H5Z"/>
  <path fill="none" stroke="#242742" stroke-width="11" d="M108 182V57q0-31 57-31"/>
  <rect x="149" y="19" width="64" height="13" rx="6" fill="#fff4cc"/>`;
const bike = `
  <g stroke-linejoin="round" stroke-linecap="round" fill="none">
    <g stroke="#191d36" stroke-width="8"><circle cx="-66" r="44"/><circle cx="71" r="44"/></g>
    <path stroke="#e69c71" stroke-width="5" d="M-66 0h67L-26-75M-66 0l45-58 67-7L0 0M71 0 41-89l-17-6"/>
    <path stroke="#212441" stroke-width="10" d="M-41-77h25M11-97h16"/>
  </g><path fill="#3a3a54" stroke="#20223a" stroke-width="3" d="M55-85h51l-7 32H61Z"/>`;
const school = town() + `
  <path stroke="#494159" stroke-width="12" d="M120 0v152M420 0v152M0 113h640"/>
  <path fill="#575b72" d="M0 138h640v62H0Z"/>
  <path fill="#eba574" d="M149 138h266l-89 62H57Z"/>
  <path fill="#e8b8a4" d="M0 0h79L54 89l19 53H0Zm640 0H518l47 89-30 53h105Z"/>
  <path fill="#b36c6d" d="M0 82h57v14H0Zm560 0h80v14h-80Z"/>`;
const books = `
  <path fill="#273650" d="M-71-18H71v26H-71Z"/><path fill="#f8dab2" d="M-64-13H71V2H-64Z"/>
  <path fill="#b56058" d="M-55-39H61v21H-55Z"/><path fill="#fff0c9" d="M-55-35H55v13H-55Z"/>`;
const bun = `
  <path fill="#ecaf7b" d="M-141 13l64-52 143 3 76 54-70 37H-99Z"/>
  <path fill="#ffedd1" d="M-132 13l56-42 118-6 85 53-81 34-124-1Z"/>
  <path fill="#ffcb8b" d="M-15 17q-49 26-85-4-3-58 70-60ZM9 18q47 29 88-5-3-55-69-58Z"/>
  <path fill="#fff3d2" d="M-16 14q-36 4-47-1-3-39 33-60ZM9 18Q50 32 55 8 49-32 28-45Z"/>
  <path fill="#ad5b3f" d="M14 8q5-31 16-28 17-3 16 27l-9 8Z"/>
  <path fill="none" stroke="#ffeac5" stroke-width="5" stroke-linecap="round" opacity=".83" d="M-23-62q-10-12-1-21t0-23M13-53q-11-14 0-27t0-21"/>`;

const paper = `
  <path fill="#382947" opacity=".34" d="M-111-55H94V96h-205Z"/>
  <path fill="#fff1dc" d="M-100-67h205V83h-205Z"/>
  <path stroke="#b8b1af" stroke-width="2" d="M-81-26H86M-81-3H86M-81 20H86M-81 43H86M-81 66H86"/>`;
const rewrite = paper + `
  <path stroke="#988b8c" stroke-dasharray="12 4 26 6" stroke-width="6" d="M-80-36H25"/>
  <path stroke="#cf6657" stroke-width="3" d="M-84-32 32-41m-114 4H34"/>
  <path stroke="#343653" stroke-dasharray="23 6 9 4" stroke-width="6" d="M-79-12H67"/>`;
const notebook = `
  <rect fill="#34344e" x="-158" y="-81" width="317" height="179" rx="7"/>
  <path fill="#fff1cf" d="M-150-75q82-10 150 5 72-13 150-5V84q-83-7-150 7-65-15-150-7Z"/>
  <path stroke="#cdb9ab" stroke-width="4" d="M0-70V90"/>
  <path stroke="#9ca2ad" stroke-width="2" d="M-132-28h114m35 0h115M-132-3h114m35 0h115M-132 22h114m35 0h115M-132 47h114m35 0h115"/>
  <path stroke="#4e4b6c" stroke-width="5" stroke-dasharray="22 4 8 6" d="M-132-39h97m-97 25h114m-114 25h70"/>
  <path fill="#dc584e" d="M98 28h12v76l-6-6-6 6Z"/>`;
const draft = phone(`
  <rect x="-18" y="-53" width="56" height="31" rx="7" fill="#82c2ae"/>
  <path stroke="#42435f" stroke-width="4" d="M-10-42h35m-35 10h22"/>
  <rect x="-37" y="12" width="74" height="23" rx="6" fill="#f9dec6"/>
  <path stroke="#5b5773" stroke-width="4" d="M-29 24H-4"/>
  <path stroke="#218987" stroke-width="2" d="M2 17v12"/>
  <path stroke="#9896ad" stroke-width="6" stroke-dasharray="6 4" d="M-32 46h65m-65 11h65m-56 11h43"/>`);
const stationEntrance = town(true) + `
  <path fill="#403d55" d="M75 200V32h478v168Z"/>
  <path fill="#746177" d="M75 74h478v126H75Z"/>
  <path fill="#38334b" d="M35 24h558v17H35Z"/>
  <path fill="#d5846c" d="M35 18h558v9H35Z"/>
  <path fill="#ffe7af" d="M106 99h75v59h-75Zm335 0h79v59h-79Z"/>
  <path stroke="#3e3e5d" stroke-width="7" d="M145 98v60m334-60v60M93 121h98m243 0h92"/>
  <path fill="#302f4a" d="M200 82h220v118H200Z"/>
  <path fill="#ffcd8d" d="M212 94h94v106h-94Zm102 0h94v106h-94Z"/>
  <path fill="#fff0c4" d="M212 94h74l-74 73Zm102 2h39l-39 38Z"/>
  <path fill="#6f5363" d="M212 179h94v21h-94Zm102 0h94v21h-94Z"/>
  <path stroke="#785a68" stroke-width="5" d="M290 138v25m38-25v25"/>
  <path fill="#f5bf72" d="m310 32 5 11 11-4-4 11 11 6-12 4 1 12-12-6-11 6 1-12-12-4 11-6-5-11 11 4Z"/>
  <circle cx="310" cy="54" r="8" fill="#fff3ae"/>
  <circle cx="195" cy="71" r="28" fill="#ff554e" opacity=".25"/>
  <circle cx="195" cy="71" r="13" fill="#fc5046"/><circle cx="193" cy="68" r="6" fill="#ffc88b"/>`;
const handout = paper + `
  <path stroke="#64647d" stroke-width="8" d="M-41-44h86"/>
  <path stroke="#86839a" stroke-width="5" stroke-dasharray="26 5 11 7" d="M-78-11H64M-78 12H79M-78 35H22"/>`;

// Focus on the words, the choice of who to meet, and the limits of consent.
const speech = (color, ink) => `
  <path fill="${color}" d="M-62-40H62Q79-40 79-22v39q0 18-17 18H-27L-59 56l4-21h-7q-17 0-17-18v-39q0-18 17-18Z"/>
  <path stroke="${ink}" stroke-width="7" stroke-linecap="round" d="M-52-14H46M-52 6H8"/>`;
const entrance = `
  <path fill="#413551" d="M-96-115H96v230H-96Z"/>
  <path fill="#ffe8bb" fill-opacity=".25" d="M-84-101H-6v204H-84ZM6-101H84v204H6Z"/>
  <path fill="#fff9db" opacity=".3" d="M-84-8l78-81v26L-84 18Zm90-9 78-80v58L6 41Z"/>
  <path stroke="#f9ca9f" stroke-width="7" stroke-linecap="round" d="M-21-6v51M21-6v51"/>
  <path fill="#48334b" d="M-84 84h168v24H-84Z"/>`;
const silence = `
  <circle r="69" fill="#262d4b"/>
  <circle cy="33" r="12" fill="#ffd487"/>
  <circle cy="-39" r="7" fill="#ffd487"/>
  <path fill="#ffdf9d" d="M-42 28c0-10 13-12 13-33a29 29 0 0 1 58 0c0 21 13 23 13 33Z"/>
  <path stroke="#252d4c" stroke-width="17" stroke-linecap="round" d="M-41-42 41 42"/>
  <path stroke="#fa8773" stroke-width="9" stroke-linecap="round" d="M-41-42 41 42"/>`;
const calendar = `
  <rect x="-92" y="-64" width="184" height="140" rx="10" fill="#45324c" opacity=".45"/>
  <rect x="-87" y="-70" width="184" height="140" rx="9" fill="#fff0d1"/>
  <path fill="#c65753" d="M-87-43v-18q0-9 9-9H88q9 0 9 9v18Z"/>
  <path stroke="#383755" stroke-width="9" stroke-linecap="round" d="M-51-78v17M60-78v17"/>
  <path stroke="#ad9291" stroke-width="10" stroke-dasharray="12 10" d="M-67-21H78M-67 1H78M-67 23H78M-67 45H78"/>
  <circle cx="71" cy="1" r="14" stroke="#db5042" fill="none" stroke-width="5"/>`;
const messages = `
  <path fill="none" stroke="#ecb080" stroke-width="4" stroke-dasharray="5 7" d="M-143-50V52"/>
  <circle cx="-143" cy="-50" r="10" fill="#ffe4bb"/>
  <circle cx="-143" cy="49" r="10" fill="#88d2b4"/>
  <path fill="#ffe4bb" d="M-120-76H-7q16 0 16 16v20q0 16-16 16H-90l-22 12 2-12h-10Z"/>
  <path fill="#88d2b4" d="M-103 10H87q18 0 18 18v27q0 17-18 17H-76l-20 12 3-12h-10q-15 0-15-17V28q0-18 15-18Z"/>
  <path stroke="#3d4162" stroke-width="6" stroke-linecap="round" stroke-dasharray="32 11 20 10" d="M-99-50h78M-98 31H83M-98 51H39"/>`;

// The question came at 22:47. The minute hand points just past nine.
const eveningClock = `
  <circle cy="7" r="78" fill="#25213f" opacity=".5"/>
  <circle r="76" fill="#ffdeac" stroke="#413950" stroke-width="8"/>
  ${Array.from({length:12}, (_,i) =>
    `<path transform="rotate(${30*i})" stroke="#8d5f5f" stroke-width="5" d="M0-65v10"/>`).join('')}
  <path stroke="#37334e" stroke-width="8" stroke-linecap="round" d="M0 0v-36" transform="rotate(323.5)"/>
  <path stroke="#b64b48" stroke-width="6" stroke-linecap="round" d="M0 0v-51" transform="rotate(282)"/>
  <circle r="7" fill="#463249"/>`;

// Looking out from the tiled entryway. The light from the open door
// falls across the shoes and the shadow of the person on the doorstep.
const doorstep = `
  <defs>
    <linearGradient id="outside" x2="0" y2="1">
      <stop stop-color="#94c6db"/><stop offset=".57" stop-color="#ffe8bb"/><stop offset="1" stop-color="#fff5cf"/>
    </linearGradient>
    <linearGradient id="tile" x2=".2" y2="1">
      <stop stop-color="#927890"/><stop offset="1" stop-color="#574964"/>
    </linearGradient>
  </defs>
  <path fill="#3a334e" d="M0 0h640v200H0z"/>
  <path fill="url(#outside)" d="M129 0h315v126H129z"/>
  <path fill="#979bb0" d="M129 82h14V41h73v26h57v-9h109V38h70v85H129Z"/>
  <path stroke="#746f87" stroke-width="5" d="M129 78h320m-240 0v49m54-49v49m122-49v49"/>
  <path fill="#fff2c9" d="M129 107h316v17H129z"/>
  <path fill="url(#tile)" d="M0 127h640v73H0Z"/>
  <path fill="#ffdb9c" d="M129 127h303l110 73H55Z"/>
  <path stroke="#483850" stroke-width="2" opacity=".35" d="M0 154h640M0 192h640M205 127l-53 73m170-73 18 73m84-73 73 73"/>
  <path fill="#544059" opacity=".82" d="M248 119h37l32 35 26-35h40l-18 81H260ZM262 126l-20 15 13 9 27-18Z"/>
  <path fill="#242b46" d="M245 0h120l-6 96h-34l-15-79-20 79h-37Z"/>
  <path fill="#171d35" d="M252 88h36l-1 29q-10 11-50 4-6-9 12-19Zm74 0h32l3 14q22 10 19 20h-54Z"/>
  <path fill="#574461" d="M384 0h76v130l-76-12Z"/>
  <path fill="#84617a" d="M399 0h57v123l-57-10Z"/>
  <path stroke="#f5c387" stroke-width="9" stroke-linecap="round" d="M415 16v42"/>
  <path fill="#28233b" d="M0 0h135v138L0 169Zm461 0h179v177l-179-41Z"/>
  <path fill="#785773" d="M0 0h111v130L0 151Z"/>
  <path fill="#ac7a79" d="M486 0h154v161l-154-33Z"/>
  <path stroke="#77516a" stroke-width="3" d="M486 39l154 7m-154 39 154 20M557 0v143"/>
  <g transform="translate(78 172) rotate(-12)">
    <path fill="#272640" d="M-51 0h106v16H-51Z"/>
    <path fill="#7391ac" d="M-49-7l14-23 27-1 11 12 33 6L51 0H-51Z"/>
    <path stroke="#ffefce" stroke-width="6" d="M-51 1H51M2-18l-6 10m18-8-6 10"/>
  </g>
  <path fill="#fff4c2" opacity=".27" d="M136 0h62l140 200H136Z"/>`;

export const record = {
  epilogue: doorstep,
  opening: town() + at(bike,167,141,1.21) + at(message,450,120,1.23,16),
  choice: cafe + at(tea,167,114,1.12) + at(tea,491,98,.88) + at(message,317,121,.81,17),
  branches: [
    town() + at(bike,363,135,.94) + '<path stroke="#322c47" stroke-width="21" d="M153 0v200M518 0v200M0 184h640"/>',
    cafe + at(tea,133,98,.97) + at(message,372,118,.85,16),
  ],
  outcomes: [
    table + at(note,304,95,1.08,-8) + at(pen,405,98,1.1,19) + at(tea,578,43,1.3),
    cafe + at(tea,208,129) + at(tea,422,97,.94) + '<path fill="#39354f" d="M510 200v-86q0-24 26-24h104v110Z"/>',
    table + at(call,268,103,.94,-13) + at(tea,521,103,1.23),
    school + at(books,168,153,1.3) + at(mug('#658e92'),404,129,.93),
    table + at(message,356,102,.97,8) + at(note,149,142,1,-16) + at(pen,497,123,1,22),
  ],
  perspectives: [
    street + at(receiptPhoto,384,104,1.02,-12),
    street + at(bike,301,140,1.15),
    town(true) + '<path fill="#242541" d="M0 0h101l-79 135q301 38 589-4L530 0h110v200H0Z"/><path stroke="#242541" stroke-width="11" d="M320 0v32"/><rect x="236" y="17" width="168" height="42" rx="13" fill="#242541"/><rect x="242" y="23" width="156" height="30" rx="9" fill="#776784"/><path stroke="#ffd897" stroke-width="6" stroke-dasharray="9 14" d="M251 44h137"/>',
    town(true) + '<path fill="#985658" d="M0 107h640v93H0Z"/><path stroke="#543452" stroke-width="6" d="M0 138h640M0 177h640"/>' + at(bun,328,129,1.13),
    table + '<path fill="#282443" opacity=".57" d="M0 0h640v200H0Z"/>' + at(mug('#66b2ae'),155,105,1.1) + at(twoReplies,318,101,1,-10) + at(mug('#f79775'),481,141),
  ],
  later: [
    table + at(books,52,120,1.39,8) + at(rewrite,309,102,1.24,-7) + at(pen,464,99,1.05,18),
    town() + '<path fill="#3b3450" d="M0 151H640V200H0Z"/><path fill="#f39070" opacity=".55" d="M373 151h108L310 200H122Z"/>'
      + '<path stroke="#26243b" stroke-width="6" d="M0 107h640M0 138h640M67 86v79m208-79v79m280-79v79"/>'
      + at(bike,411,117,1.32),
    table + '<path fill="#312743" opacity=".5" d="M0 0h640v200H0Z"/>'
      + at(draft,138,104,.96,-13) + at(notebook,391,100,.98,4) + at(pen,427,98,1,21),
    stationEntrance,
    table + at(handout,402,105,1.02,3) + at(handout,387,98,1.02,6)
      + at(handout,362,86,1.02,-2) + at(handout,130,116,1.02,-18) + at(pen,561,115,.96,21),
  ],
  game: table + at(note,317,99,1.13,4) + at(pen,209,119,1,-24) + at(phone(),560,70,1.26,-24),
  result: town(true) + at(eveningClock,183,101,1.08)
    + at(speech('#ffdebe','#aa6960'),347,61,.98)
    + '<g transform="translate(498 141) scale(-1 1)"><path fill="#8bd0bc" d="M-37-24h74q12 0 12 12v22q0 12-12 12H-9l-23 16 3-16h-8q-12 0-12-12v-22q0-12 12-12Z"/><path stroke="#375461" stroke-width="7" stroke-linecap="round" d="M-24 0h48"/></g>',
  answer: [
    school + at(mug('#628f98'),95,130,1.12) + at(phone(),294,161,.79,79)
      + at(speech('#ffe5bb','#a46662'),247,56,.9) + at(speech('#93d2be','#3d666b'),415,93,1.06),
    town() + at(entrance,437,100)
      + '<path fill="#783f57" d="M0 63h140q31 0 31 31v106H0Z"/><path fill="#d89372" d="M0 155h252l60 45H0Z"/>'
      + at(tea,164,116,1.08),
    street + at(phone(),317,110,1.25,-9) + at(silence,320,100,.84),
    table + at(calendar,175,97,1.04,-8) + at(bun,424,126,.98,4) + at(pen,579,96,1.12,13),
    table + '<path fill="#242441" opacity=".74" d="M0 0h640v200H0Z"/>'
      + at(mug('#f19873'),78,129,.96) + at(messages,332,99) + at(mug('#6cb6b5'),537,120,1.21),
  ],
};
