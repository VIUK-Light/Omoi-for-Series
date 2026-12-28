// Flower beds and rainy streets. All compositions share the 640 × 200 panel.
const row = (count, draw) => Array.from({ length: count }, (_, i) => draw(i)).join('');
const at = (x, y, art, scale = 1, angle = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">${art}</g>`;
const wash = (a, b) => `
  <defs><linearGradient id="wash" x2="0" y2="1">
    <stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/>
  </linearGradient></defs>
  <path fill="url(#wash)" d="M0 0h640v200H0z"/>`;

const gold = ['#709eaf', '#ffedae'];
const dusk = ['#836f9b', '#ffc495'];
const blue = ['#567293', '#bfdacf'];
const night = ['#19284b', '#695b7a'];
const sky = light => `
  ${wash(...light)}
  ${light === night
    ? '<circle cx="421" cy="48" r="17" fill="#fee9aa"/><path stroke="#ffeead" stroke-width="2" d="M17 46h2m73-24h2m86 28h2m100 3h2m86-25h2m116 9h2m76 27h2"/>'
    : '<path fill="#ffefd1" opacity=".64" d="m14 35 48-6 53 1 36-3 75 6-112 3zM292 53l60-5 61 7-41 2zm170-35 43 2 69-8 63 3-91 7-77 1Z"/>'}
  <path fill="#61798b" opacity=".7" d="M0 80l29 6 36-12 52 13 65-33 77 34 54-24 28 10 76-7 42 16 55-21 42 10 84-17v145H0Z"/>
  <path fill="${light === night ? '#293353' : '#475c78'}" d="M0 93h20V70h51v23h42V80h34v10h65v12h35V77h21v22h54V88h35v8h51V81h25v10h41V67h52v25h21V77h67v15h26v108H0Z"/>
  <path stroke="${light === night ? '#ffc48d' : '#b4caca'}" stroke-width="5" stroke-dasharray="8 6 10 15" d="M26 79h39M119 92h23M475 79h45m30 9h52M251 89h13"/>`;

const classroom = `
  <path fill="#efc99c" d="M0 4h297v126H0Z"/>
  <path fill="#a97568" d="M0 4h307v8H0Zm0 45h297v7H0Zm0 45h297v7H0Z"/>
  <path fill="#577083" d="M0 17h278v26H0Zm0 45h278v26H0Z"/>
  <path stroke="#9dc3c3" stroke-width="8" opacity=".65" d="M0 26h278M0 71h278"/>
  <path stroke="#dbc2a1" stroke-width="5" stroke-dasharray="4 17" d="M0 19h278M0 64h278"/>
  <path stroke="#efc99c" stroke-width="29" stroke-dasharray="3 19 3 19 3 19 8 14" d="M0 30h278M0 75h278"/>
  <path fill="#fff3b9" opacity=".26" d="M188 12h58l-41 82h-60Zm68 0h13l-41 82h-13Z"/>`;
const trees = `
  <path fill="#42666c" d="M0 155v-31q8-19 31-13 20-24 51-4 20-17 36-8 23-20 40 4 31-13 42 12 37-35 65-9 2-21 30-19 12-30 40-19 5-13 29-9 37 9 33 48 28-16 45 1 7-12 26-9 2-43 47-40 15-18 44-5 26 6 21 39 40-12 60 6v70Z"/>
  <path fill="#729065" d="M2 125q11-27 42-24 27-39 64 7l-39-7-19 12ZM284 98q8-14 21-12 6-28 33-22 31-24 56 10l-46-4-28 20Zm181 4q1-37 46-46 21-19 51-1l-42 9-18 23Z"/>`;

const sill = (light, high = 98) => `
  ${sky(light)}
  <path stroke="#254661" stroke-width="12" d="M75 0v112M366 0v110M586 0v112"/>
  <path fill="#273852" d="M0 ${high - 10}h640v20H0Z"/>
  <path fill="#d69175" d="M0 ${high}h640v134H0Z"/>
  <path fill="#a15e59" opacity=".5" d="M0 ${high + 19}h640v2H0Zm0 58h640v2H0Z"/>
  <path fill="#ffdc99" opacity=".5" d="M97 ${high}h196L181 200H0v-14Zm234 0h28L247 200h-32Zm154 0h86l-87 102H373Z"/>`;
const wood = `
  ${wash('#a65f53', '#e49b6d')}
  <path fill="#84504a" opacity=".54" d="M0 8l640 19v3L0 12Zm0 74 640 10v4L0 85Zm0 60 640 15v4L0 146Z"/>
  <path fill="#ffe0a4" opacity=".53" d="M138 0h267L252 200H0v-20Zm300 0h42L322 200h-39Zm149 0h53v85l-85 115H433Z"/>`;
const phone = (fill = '#91cacc') => `
  <rect x="-32" y="-67" width="76" height="144" rx="12" fill="#402942" opacity=".35"/>
  <rect x="-37" y="-72" width="74" height="144" rx="12" fill="#202841"/>
  <rect x="-33" y="-67" width="66" height="134" rx="9" fill="${fill}"/>
  <path fill="#fff" opacity=".2" d="M-33-26 33-60v32L-33 6Z"/>
  <path d="M-7-62H7" stroke="#263253" stroke-width="4" stroke-linecap="round"/>`;
const pencil = `
  <path fill="#5b3946" opacity=".25" d="m8-4 12-1v153l-5 22-7-21Z"/>
  <path fill="#3d586e" d="M0 0h13v148H0Z"/><path fill="#588e95" d="M0 0h5v148H0Z"/>
  <path fill="#ffd79a" d="m0 148 6.5 19 6.5-19Z"/><path fill="#213354" d="m4 160 2.5 8 2.5-8Z"/>
  <path fill="#d47262" d="M0 0h13v11H0Z"/><path fill="#f7dea9" d="M0 9h13v10H0Z"/>`;
const albumBook = `
  <path fill="#593648" opacity=".5" d="M-152-82h348V110H-152Z"/>
  <path fill="#2c666a" d="M-171-96h342V95H-171Z"/>
  <path fill="#deac75" d="M-163-86h326V87Q67 80 0 91q-71-10-163-4Z"/>
  <path fill="#fff0ce" d="M-162-90q116-3 162 9 62-14 162-9V77q-113-4-162 9-64-12-162-9Z"/>
  <path fill="#dfbd90" d="M0-81 12-83 8 84 0 86Z"/>
  <path fill="none" stroke="#ddaf87" stroke-width="2" d="M-150-77Q-74-81-15-70V69q-55-7-135-4Zm174 6q40-8 124-6V65Q81 62 24 70Z"/>`;
const cosmos = (color = '#d65067') => `
  <g fill="${color}">${row(8, i => `<path transform="rotate(${i*45})" d="M0 3Q-14-12-9-25l5-3 4 3 6-4 4 5Q14-14 0 3Z"/>`)}
  <path fill="#fff7d8" opacity=".36" d="M0 0-4-24 1-11 11-16Zm0 0 16 9-13-4-4 17Z"/></g>
  <circle r="7" fill="#ac384b"/><circle r="5.5" fill="#ffc43d"/>
  <path d="M-3-1h.1m4-1h.1M-1 2h.1" stroke="#fff9bc" stroke-width="2.5" stroke-linecap="round"/>`;
const bed = `
  <path fill="#224e50" d="M0 145h640v55H0Z"/>
  ${row(18, i => {
    const x=i*37+6, y=96+i*41%90, tilt=(i*71%60)-30;
    return `<path d="M${x} ${y}q${tilt} 30 6 111m-6-35-28-35 24 12m9 16 20-25" fill="none" stroke="${i%2?'#93a259':'#638d56'}" stroke-width="3"/>
      ${at(x,y,cosmos(['#e56478','#ffd2c2','#dd4267','#e193a6'][i%4]),.48+(i*5%7)/10, tilt)}`;
  })}`;
const print = (photo) => `
  <path fill="#674051" opacity=".36" d="M-71-48H89V76H-71Z"/>
  <path fill="#fffcdf" d="M-80-62H80V63H-80Z"/>${photo}`;
const field = `
  <path fill="#88b5bf" d="M-71-52H71V40H-71Z"/>
  <path fill="#46796b" d="M-71 20v-38l33-9 60 19 49-19v67H-71Z"/>
  ${at(-30,7,cosmos(),.85)}${at(17,-5,cosmos('#ffbab4'),.92,12)}${at(47,24,cosmos('#ed8898'),.5)}`;
const camera = `
  <path fill="#222944" d="M-115-64h44l12-20h81l15 20h65q13 0 13 13V59q0 11-11 11h-208q-11 0-11-11Z"/>
  <path fill="#47516a" d="M-112-56h219v27h-219Z"/>
  <path fill="#26364f" d="M42-42h57v92H42Z"/>
  <path fill="#efab73" d="M62-72h36v8H62Zm-106-1h56v9h-56Z"/>
  <circle cx="-18" cy="6" r="66" fill="#192339" stroke="#8991a1" stroke-width="4"/>
  <circle cx="-18" cy="6" r="52" stroke="#555878" fill="#354969" stroke-width="8"/>
  <circle cx="-18" cy="6" r="36" fill="#18263d"/>
  <path fill="#71bac5" d="M-57 9a38 38 0 0 1 61-34Q-42-18-57 9Z"/>
  <circle cx="-3" cy="20" r="8" fill="#7197bb"/><circle cx="79" cy="-43" r="5" fill="#ff826f"/>`;
const seeds = `
  <path fill="#8c564e" d="M-62-20H62v52H-62Z"/>
  <path fill="#e4bf8c" d="M-65-25H59V28H-65Z"/>
  <path fill="#f5dfae" d="m-65-25 15 21h93l16-21Z"/>
  <path fill="#764843" d="M-34-5h57v4h-57Z"/>
  ${row(7,i=>`<ellipse cx="${-25+i*8}" cy="${12+i%2*4}" rx="1.8" ry="5" fill="#613e42"/>`)}`;
const schoolGate = `
  ${sky(dusk)}
  <circle cx="401" cy="63" r="29" fill="#fff6bf"/>
  ${at(0,26,classroom,.83)}${trees}
  <path fill="#d68e72" d="M0 123h640v77H0Z"/>
  <path fill="#ffcf89" d="M349 124h78l-39 76H152Z"/>
  <path fill="#26354d" d="M0 140h157v5H0Zm495 0h145v5H495ZM0 91h157v7H0Zm495 0h145v7H495Z"/>
  <path stroke="#34405a" stroke-dasharray="4 14" stroke-width="74" d="M0 125H140m360 0h140"/>
  <path fill="#52516a" d="M0 150h170v24H0Zm470 0h170v24H470ZM112 44h71v135h-71Zm345 0h74v135h-74Z"/>
  <path fill="#8c6b6a" d="M152 44h31v135h-31Zm305 0h31v135h-31Z"/>
  <path stroke="#353851" stroke-width="10" d="M106 44h83m261 0h87"/>
  <path fill="#353851" opacity=".75" d="M0 174h184l-72 26H0Zm431 5h86l-57 21h-83Z"/>`;
const shirt = `
  <path d="M0-76q-5-20 8-20 17 0 9 12L0-73v15l-83 38H83L0-58" stroke="#45394d" fill="none" stroke-width="5"/>
  <path fill="#293654" d="m-91-27 60-27h62l60 27 23 138h-44l-10-64v80H-59V47l-10 64h-45Z"/>
  <path fill="#465670" d="m-31-54-25 23 18 9-6 7L0 32l44-47-6-7 17-9-24-23Z"/>
  <path fill="#ffebcb" d="M-28-52h56L0 26Z"/>
  <path fill="#bc5653" d="M-8-32h16l-5 9 6 25-9 23L-9 2l6-25Z"/>
  <path fill="#fff7e4" d="M-31-54 0-36l-16 14Zm62 0L0-36l16 14Z"/>
  <path fill="#161e39" d="M14 46h36v5H14Z"/>
  <circle cy="45" r="4" fill="#e4b56f"/><circle cy="71" r="4" fill="#e4b56f"/>`;
const papers = `<rect x="-90" y="-77" width="180" height="154" fill="#fef1d4"/>
  <path stroke="#a7b3ae" stroke-width="2" d="M-75-42H75m-150 17H75M-75-8H75M-75 9H75m-150 17H75m-150 17H75m-150 17H75"/>
  <path stroke="#d98779" stroke-width="3" d="M-55-65V66"/>`;
const folders = `
  <path fill="#4d4152" d="M0 0h640v141H0Z"/>
  ${row(12,i=>at(i*57-11,8,`<rect width="49" height="123" rx="4" fill="${['#699492','#8db1a0','#9f6a69','#cd945c','#53637d'][i%5]}"/>
    <path fill="#ffecbb" d="M11 14h26v49H11Z"/><circle cx="24" cy="99" r="9" fill="#39425b"/>`))}
  <path fill="#ac7258" d="M0 127h640v73H0Z"/><path fill="#ffdb8a" opacity=".35" d="M340 0h211L385 200H150Z"/>`;

// Gaku is at the end of the front row. Leave the same space beside him in
// the original and the pencilled proof. Only the composite fills that space.
const uniform = (jacket, hair) => `
  <path fill="${jacket}" d="M-6 0v-3q0-4 6-4t6 4v3Z"/>
  <path fill="#ffeed5" d="M-3-7h6L0-2Z"/>
  <circle cy="-10" r="4.5" fill="#ffc38c"/>
  <path fill="${hair}" d="M-4.5-9q-.8-6 4.5-6 5.1 0 4.6 6L2-12l-2 2-1-2Z"/>`;
const gaku = uniform('#405d83','#65414a');
const narrator = uniform('#27354c','#21263f');
const classRows = `
  <defs>
    <g id="blazer">${uniform('#394866','#41384c')}</g>
    <g id="navy">${uniform('#223557','#273145')}</g>
  </defs>
  ${row(3,r=>row(10-r,i=>`<use href="#${(i+r)%3?'blazer':'navy'}" x="${-63+r*6+i*12}" y="${r*14-11}"/>`))}
  ${at(45,17,gaku)}`;
const classPhoto = state => `
  <path fill="#a4d6d7" d="M-71-42H71v84H-71Z"/>
  <path fill="#fbeabb" d="m-69-33 21-5 25 3-18 3Zm71-3 18-3 27 4-23 2Z"/>
  <path fill="#78a070" d="M-71-24q15-18 39 3 22-8 37 0 24-13 40-4 12-7 26 0v67H-71Z"/>
  <path fill="#c8ddaa" d="M51-18h20v37H51z"/>
  ${classRows}
  ${state === 'merged' ? at(61,17,narrator) : ''}
  ${state === 'marked' ? `<path d="M64-8C50-10 48 10 61 10 74 9 71-7 60-8" stroke="#553447" stroke-width="2.2" stroke-linecap="round" fill="none"/>` : ''}
  <path fill="#4a7960" d="M-71 17H71v25H-71Z"/>
  ${row(8,i=>at(-29+i*13,26+i%2*7,cosmos(i%3?'#ec6682':'#ffd0b7'),.21))}
  <g transform="translate(-55 24) rotate(-6)">
    <path fill="#966347" d="M-2 0h4v17h-4Z"/>
    <rect x="-14" y="-7" width="28" height="14" rx="1" fill="#ffe0a9"/>
    <path d="M-11-2H4m2 0h4M-9 2H7" stroke="#875645" stroke-width="2"/>
  </g>`;

// The second photo was taken after they had collected seeds together.
const friendsPhoto = `
  <path fill="#94c9d4" d="M-71-42H71v84H-71Z"/>
  <path fill="#487c67" d="M-71 4q80-24 142 0v38H-71Z"/>
  ${at(-31,42,gaku,5)}${at(31,42,narrator,5)}
  <path fill="#bf7c52" d="M-56 27q6-8 10 4l-8 4ZM43 18l7 2-4 10-7-3Z"/>
  <g fill="#ecab71"><circle cx="-44" cy="24" r="2"/><circle cx="50" cy="33" r="3"/><circle cx="39" cy="16" r="2"/></g>
  ${at(-56,39,cosmos('#ffb7a2'),.34)}${at(12,33,cosmos('#ee7889'),.39)}`;
const entrancePhoto = `
  <path fill="#a9cbd0" d="M-71-52H71V40H-71Z"/>
  ${at(-69,-46,classroom,.45)}
  <path fill="#be8a69" d="M-71 10H71v30H-71Z"/>
  ${row(7,i=>at(-57+i*19,34,i%2?gaku:narrator,1.43))}
  <path fill="#ffd2ca" d="M-71-52h39q3 11-14 10 3 9-11 8-2 10-14 10Zm142 0v30q-10 1-11-9-14 3-13-9-12 2-15-12Z"/>
  <path fill="#fff0df" d="M-57-28q11 2 4 8-5-1-4-8Zm94 7q-1-9 8-6-1 6-8 6Z"/>`;
const press = `
  <path d="M75-12q27 1 36 33t48 6q26-13 56 1" fill="none" stroke="#40455c" stroke-width="6"/>
  <path fill="none" stroke="#fff9ec" stroke-width="17" d="M-49 5q8-52 43-52h70l9 51"/>
  <path fill="#fff6df" d="M-96 31q28-53 86-53h86l8 55Z"/>
  <path fill="#e96d63" d="M-68 21Q-40-9-2-9h65l4 30Z"/>
  <path stroke="#474363" stroke-width="9" d="M-96 33H87"/><circle cx="46" cy="5" r="7" fill="#ffcc6c"/>
  <path d="M-91 4q-16-13-8-28t-2-21m-23 33q-14-17-6-30t0-21" fill="none" stroke="#fffbe2" stroke-width="6" opacity=".8" stroke-linecap="round"/>`;
const planted = `
  <path fill="#95cbd2" d="M-71-52H71V40H-71Z"/>
  <path fill="#638b68" d="M-71 3v-24l43 4 20-10 79 8V3Z"/>
  <path fill="#9a5c48" d="M-71-9H71V40H-71Z"/>
  <path stroke="#c3895b" stroke-width="5" d="M-71-6H71M-71 33H71"/>
  <path stroke="#633d43" stroke-width="3" stroke-dasharray="6 8" d="M-65 3H60M-51 20H61"/>
  <path fill="#f3d6a9" d="M16-31H54v18H37v31h-4v-31H16Z"/>`;

// The two prints are memories to keep, independent of what goes into the yearbook.
const peg = `
  <rect x="-7" y="-20" width="14" height="40" rx="3" fill="#a5694c"/>
  <rect x="-7" y="-22" width="11" height="39" rx="3" fill="#f4c276"/>
  <circle cy="-3" r="3" fill="#5b4555"/>`;
const framePhoto = (image, width) => `
  <rect x="${-width/2-11}" y="-54" width="${width+22}" height="116" rx="3" fill="#75424c"/>
  <rect x="${-width/2-11}" y="-61" width="${width+22}" height="116" rx="3" fill="#bd7653"/>
  <rect x="${-width/2-4}" y="-51" width="${width+8}" height="99" fill="#fff2c8"/>
  ${image}`;
const individual = `
  <rect x="-33" y="-42" width="66" height="84" fill="#94c7ce"/>
  <path fill="#538894" d="M-30 42V28q3-14 30-15 27 1 30 15v14Z"/>
  <path fill="#b3e0d4" d="M-15 12 0 21l-9 10Zm30 0L0 21l9 10Z"/>
  <circle cy="-5" r="18" fill="#ffc68c"/>
  <path fill="#29354c" d="M-18 0q-5-29 18-29 23 0 18 29l-12-14-6 8-5-8-11 8Z"/>`;
const sprout = color => `
  <ellipse cy="54" rx="68" ry="10" fill="#5a3c48" opacity=".36"/>
  <path fill="${color}" d="M-46-11h92l-13 67h-66Z"/>
  <path fill="#482f49" opacity=".18" d="M-46-11h92L36 41 8-1h-50Z"/>
  <rect x="-52" y="-20" width="104" height="23" rx="5" fill="${color}"/>
  <ellipse cy="-19" rx="49" ry="9" fill="#66494c"/>
  <path fill="#689751" d="M-1-16q5-42-2-52l-4 4q5 24 2 48Z"/>
  <path fill="#92ba5b" d="M-1-52q-34 8-43-29 41-1 43 29Z"/>
  <path fill="#527c57" d="M-2-42q15-36 45-27-6 30-45 27Z"/>
  <path stroke="#ffefa5" stroke-width="2" fill="none" d="M-4-55l-27-17m33 26 28-16"/>`;
const wateringCan = `
  <path fill="none" stroke="#345b6b" stroke-width="16" d="M58 43q75-14 38-67-24-18-40-2M-40-3v-65q0-27 35-27H5q35 0 35 27v65"/>
  <path fill="#65abaa" d="M-59 56-151-43l10-9 93 68V-39H67v102H-59Z"/>
  <path fill="#408187" d="M22-39h45V63H-59v-9h81Z"/>
  <path fill="#f3bd65" d="m-160-35 28-24-28-7-8 8Z"/>
  <path d="M-49-31H65M-31-10v44" stroke="#9dd3c6" stroke-width="6" stroke-linecap="round"/>`;

export const album = {
  opening: `${sill(gold,95)}${at(310,110,albumBook,1.3,-4)}
    ${at(316,101,print(classPhoto('original')),1.87,-4)}${at(99,149,cosmos('#ef8390'),1.4)}`,
  choice: `${wood}${at(287,112,albumBook,1.39,3)}
    ${at(278,101,print(classPhoto('marked')),1.91,3)}${at(577,21,pencil,1.16,62)}`,
  branches: [
    `${sill(gold)}<path fill="#d5836c" d="M0 0h400v200H0Z"/><path stroke="#875565" stroke-width="5" d="M30 0v200M365 0v200"/>
      <circle cx="202" cy="12" r="8" fill="#66415b"/>${at(195,109,shirt)}${at(491,98,print(classPhoto('marked')),1.24,6)}
      ${at(380,134,phone(),.83,-14)}`,
    `${wood}${at(326,107,papers,1.38,-10)}${at(328,85,field,.73,-10)}${at(192,143,seeds,1.07,13)}${at(463,34,pencil,1,9)}`,
  ],
  outcomes: [
    `${sky(gold)}${trees}${bed}${at(301,113,camera,1.12)}`,
    schoolGate,
    `${wood}${at(378,105,phone('#608691'),1.25,12)}${at(219,107,print('<path fill="#89baba" d="M-71-52H71V40H-71Z"/>'),1.1,-12)}${at(158,130,cosmos('#f18785'),1.12)}`,
    `${wood}${at(396,109,papers,1.25,7)}${at(213,94,phone(),1.13,-12)}${at(560,18,pencil,.95,22)}`,
    `${wood}${at(167,105,phone(),.95,9)}${at(330,94,print(field),1.17,-9)}${at(479,153,seeds,1,-6)}`,
  ],
  perspectives: [
    `${wood}${at(180,101,print(classPhoto('original')),1.48,-6)}
      ${at(449,96,phone('#4a617b')+at(0,0,friendsPhoto,.77,90),1.7,-82)}${at(579,160,seeds,.76,9)}`,
    `${sill(dusk)}${at(80,98,papers,.94,3)}${at(509,129,phone(),.95,22)}
      <path fill="#3d485f" d="M212 86h179l31 86H191Z"/><rect x="204" y="59" width="199" height="45" rx="19" fill="#26334d"/>
      <path fill="#6b7b8a" d="M239 71h130v22H239Z"/><path stroke="#c6d6c7" stroke-dasharray="14 6" stroke-width="35" d="M257 138h98"/> `,
    `${wood}${at(314,109,print(entrancePhoto),1.58,-7)}${at(189,76,cosmos('#ffbbad'),.66)}`,
    `${schoolGate}${at(325,171,phone(),1.34,14)}`,
    `${folders}${at(270,122,print(field),1.1,11)}${at(421,126,print(planted),1.04,-9)}`,
  ],
  later: [
    `${wood}${at(224,102,print(classPhoto('merged')),1.25,-9)}
      ${at(435,103,phone('#4a617b')+at(0,0,friendsPhoto,.77,90),1.32,-77)}`,
    `${sky(gold)}${trees}<path fill="#8eae61" d="M0 134h640v66H0Z"/>
      <path fill="#fed394" d="M371 134h54l123 66H135Z"/>
      <path stroke="#594758" stroke-width="6" d="M471 134l-11 42m120-42 9 42"/>
      <path stroke="#c38159" stroke-width="11" d="M452 111h148m-148 16h148m-157 14h166"/>
      ${at(95,16,shirt,1.84)}${at(361,145,camera,1.16,7)}`,
    `${wood}<path fill="#8ec7c5" d="M48 200 77 49 216 5h83l119 46 59 149Z"/>
      <path fill="#638f9e" d="M202 13h108l-54 52Z"/>
      <path fill="#bbe0d1" d="m194 5 59 51-47 24-28-65Zm118 0-55 51 43 24 25-65Z"/>
      <path stroke="#649da2" stroke-width="4" d="M254 57v143M129 84 103 200"/>
      ${row(3,i=>`<circle fill="#fdf2cc" cx="266" cy="${86+i*41}" r="6"/>`)}
      ${at(432,113,press,1.15)}`,
    `${wood}${at(214,77,seeds,1.43,-12)}${at(406,125,seeds,1.35,9)}
      ${at(527,11,pencil,.99,14)}${at(112,153,cosmos('#eb6d81'),.91)}
      ${row(9,i=>`<ellipse cx="${164+i*15}" cy="${149+i*37%39}" rx="2.8" ry="9" fill="#5f3941" transform="rotate(${i*29} ${164+i*15} ${149+i*37%39})"/>`)}`,
    `${wood}${at(310,101,albumBook+at(-82,-12,planted,.88)+at(85,-12,field,.88)+
      '<path stroke="#9a7662" stroke-width="5" stroke-linecap="round" d="M-130 34h57m99 0h43m9 0h44"/>',1.24,-2)}
      ${at(560,124,cosmos('#ef7980'),1.3,8)}`,
  ],
  game: `${sky(gold)}${trees}${bed}<path fill="#b98d6a" d="m303 80 18-3 21 123h-19Z"/>${at(317,76,'<rect x="-78" y="-35" width="156" height="70" rx="4" fill="#f8d8a2"/><path stroke="#947150" stroke-width="4" d="M-49-6h90m-78 14h86"/>',1,-9)}`,
  // The reader rechecks the teacher's marked print. Gaku finds the planting photo later.
  result: `${wood}
    <defs><g id="classPrint">${print(classPhoto('marked'))}</g>
      <clipPath id="lens"><circle cx="418" cy="95" r="77"/></clipPath></defs>
    ${at(194,98,'<use href="#classPrint"/>',1.49,-4)}
    <path d="M473 147l81 66" stroke="#39425d" stroke-width="25" stroke-linecap="round"/>
    <g clip-path="url(#lens)"><use href="#classPrint" transform="translate(418 95) scale(4.8) translate(55 -24)"/></g>
    <circle cx="418" cy="95" r="77" stroke="#39425d" stroke-width="10" fill="none"/>
    <path d="M360 57q13-21 42-30" stroke="#fffcea" stroke-width="6" opacity=".8" fill="none" stroke-linecap="round"/>
    ${at(584,31,pencil,.97,20)}${at(32,174,cosmos('#e85774'),1.43)}`,
  answer: [
    `${sky(dusk)}<circle cx="552" cy="67" r="34" fill="#ffeba6"/>${trees}
      <path fill="none" stroke="#524257" stroke-width="4" d="M-7 7Q309 65 650 11"/>
      ${at(192,105,print(classPhoto('merged')),1.12,4)}${at(198,35,peg,1,5)}
      ${at(432,106,print(friendsPhoto),1.15,-5)}${at(426,35,peg,1,-7)}`,
    `${sky(gold)}${at(0,15,classroom)}${trees}
      <path fill="#95ae66" d="M0 136h640v64H0Z"/><path fill="#f1c485" d="M50 136h180l108 64H18Z"/>
      <path fill="#395d65" d="M452 155q-37-19-36-57-29-5-20-36 8-28 43-19 42-40 69-8 61 2 45 52-9 18-49 16l-24 52Z"/>
      <path fill="#547d5a" d="M396 71q0-33 42-28 29-41 70-8 45 0 47 36l-28-14-32 10-22-12-27 15-32-10Z"/>
      <path stroke="#624b51" stroke-width="12" d="M469 149V72m0 41 32-27"/>
      <path stroke="#fff6cf" stroke-width="6" fill="none" d="M389 19h-37v36m0 89v36h37m162 0h37v-36m0-89V19h-37"/>
      ${at(171,193,cosmos(),1.11)}${at(245,174,cosmos('#ffb8ad'),1.32)}`,
    `${sill(gold,126)}${at(207,92,framePhoto(classPhoto('original'),142),1.21)}${at(398,111,framePhoto(individual,66),1.26)}
      ${at(503,156,cosmos('#f2938e'),1.17)}`,
    `${sill(gold,140)}${at(207,103,sprout('#e27e57'),1.2)}${at(410,119,sprout('#5096a1'),1.05)}`,
    `${sky(dusk)}<circle cx="140" cy="54" r="25" fill="#ffefb7"/>${trees}${bed}
      <path fill="#8b544e" d="M0 172h640v28H0Z"/><path fill="#dfa673" d="M0 170h640v9H0Z"/>
      ${at(383,109,wateringCan,1.02)}${at(184,150,cosmos('#ffbab4'),1.7,-15)}`,
  ],
};

// The yellow umbrella anchors Suzu's side of the street.
const rain = `
  <defs><pattern id="drops" width="69" height="53" patternUnits="userSpaceOnUse">
    <path stroke="#def4ff" stroke-linecap="round" stroke-width="1.8" d="M8 2l-6 16m41-2-3 9M23 36l-4 12m49-15-5 17M23 13l-1 3"/>
  </pattern></defs>
  <path fill="url(#drops)" opacity=".7" d="M0 0h640v200H0Z"/>`;
const street = `
  ${sky(blue)}
  <path fill="#4f7087" d="M0 113h640v87H0Z"/>
  <path stroke="#b6d5db" stroke-width="5" d="M0 115h640"/>
  <path fill="#d2e5de" opacity=".85" d="${row(7,i => `M${125+61*i} 125h34l${i*36-83} 75h-63Z`)}"/>
  <path fill="#91c9d3" opacity=".6" d="M0 142h241l-51 5H0Zm280 28h360v10H430Z"/>
  <path stroke="#ffe1a2" stroke-width="3" d="M0 128h92m-47 6h72m400 16h85m-65 6h49M84 172h52m-33 5h33"/>
  <g stroke="#dbf5ff" fill="none" opacity=".74">
    <ellipse cx="205" cy="152" rx="36" ry="5"/><ellipse cx="207" cy="151" rx="16" ry="2"/>
    <ellipse cx="443" cy="181" rx="36" ry="4"/><ellipse cx="37" cy="187" rx="54" ry="6"/>
  </g>
  <path fill="#273955" d="M395 21h8v94h-8Zm0 0h54v6h-54Z"/>
  <rect x="425" y="14" width="37" height="72" rx="12" fill="#25324d"/>
  <circle cx="443" cy="35" r="11" fill="#745468"/><circle cx="443" cy="65" r="12" fill="#64f1c7"/>
  <path stroke="#263958" stroke-width="5" d="M475 63h159m-151 0v51m138-51v51"/>
  <path fill="#87c1d2" opacity=".42" d="M486 65h132v44H486Z"/>
  <path fill="#334869" d="m464 64 8-10h158l9 10Z"/>
  <path fill="#f3c582" d="M478 62h149v3H478Z"/>
  <path d="M514 77v37m18-23h61m-55 0v21m49-20v20" stroke="#344358" stroke-width="4"/>
  <circle cx="514" cy="72" r="9" fill="#f3c482" stroke="#334262" stroke-width="3"/>`;
const umbrella = `
  <path d="M0-53V75q0 24 16 17 10-6 5-16" fill="none" stroke-linecap="round" stroke-width="5" stroke="#30344b"/>
  <path fill="#f8ae22" d="M-110 24Q-95-40 0-44 92-42 110 24q-19-12-54 1Q27 13 0 26q-30-13-54 0-31-14-56-2Z"/>
  <path fill="#ffe460" d="M-110 24Q-95-40 0-44-41-29-54 26q-31-14-56-2ZM0-44Q42-34 56 25 27 13 0 26Z"/>
  <path fill="#fff2a6" d="M-76-9q18-22 58-28L-56-14Z"/>
  <path stroke="#eb9525" stroke-width="1.5" d="M-54 26Q-41-29 0-44q42 10 56 69M0 26v-70" fill="none"/>`;
const wheel = `
  <circle r="48" stroke="#1b304e" stroke-width="8" fill="none"/>
  <circle r="44" stroke="#9fc4d4" stroke-width="2" fill="none"/>
  ${row(9,i=>`<path d="M0-44V44" stroke="#48607d" stroke-width="1.5" transform="rotate(${i*20})"/>`)}
  <circle r="5" fill="#233757"/>`;
const bicycle = `
  <ellipse cy="50" rx="155" ry="8" fill="#294864" opacity=".65"/>
  ${at(-79,0,wheel)}${at(79,0,wheel)}
  <path d="M-79 0H-9L-39-71h93L-9 0M79 0 48-91H21M-39-71l-8-20" stroke="#1d334e" fill="none" stroke-width="8" stroke-linejoin="round"/>
  <path fill="#f59661" d="m-32-70 81-3 5 6-85 2Z"/>
  <path stroke="#243b54" stroke-width="3" fill="none" d="M-128-64h82l-32 64Z"/>
  <path fill="#1d344c" d="M-69-99q0-7 27-2l17 5-2 9h-38Zm85 2h21v11H16Z"/>
  <circle cx="-9" r="14" fill="#334767" stroke="#212d45" stroke-width="4"/>
  <path stroke="#152d47" stroke-width="4" d="M-9 0l12 18h13M-9 0l-12-18h-12"/>
  <path fill="none" stroke="#233852" stroke-width="4" d="M55-49h70l9-30H43Z"/>
  <path stroke="#334767" stroke-width="2" d="M55-65h73m-64-14 6 30m11-30 3 30m16-30-2 30m20-30-6 30"/>`;
const florist = `
  <path fill="#344363" d="M0 0h151v169H0Z"/>
  <path fill="#f6c996" d="M0 0h137v121H0Z"/>
  <path fill="#d25e65" d="M0 0h165v28q-12 19-27 0-14 19-28 0-12 19-26 0-12 19-26 0-13 19-25 0-13 19-33 0Z"/>
  <path fill="#ffefb8" d="M33 0h25v28q-13 19-25 0Zm51 0h26v28q-12 19-26 0Zm54 0h27v28q-12 19-27 0Z"/>
  <path fill="#4c6059" d="M0 120V68q21-29 52 4 24-18 51 1l24 29-10 27ZM134 128q-28-41 11-34 24-38 45 13l-13 29Z"/>
  ${at(38,72,cosmos(),.79)}${at(77,94,cosmos('#f9977f'),.67)}${at(144,106,cosmos('#ffdc98'),.6)}
  <path fill="#b96c62" d="M-2 102h67l-9 62H8Zm69 18h54l-6 57H75Z"/>
  <path fill="#547684" d="M124 124h61l-7 58h-50Z"/>
  <path stroke="#f2c09b" stroke-width="6" d="M0 103h68m0 19h54m0 4h64"/>`;
// Still under the florist's awning. The stand and Suzu's umbrella are down
// until the next scene, when they start crossing the road.
const shelter = `
  ${sky(blue)}${rain}
  <path fill="#455973" d="M0 0h447v164H0Z"/>
  <path fill="#ffc88b" d="M53 0h359v137H53Z"/>
  <path fill="#e99878" d="M46 43h377v9H46ZM226 40h9v102h-9Z"/>
  <path fill="#fff3bd" opacity=".55" d="M344 33h45l-85 102h-45ZM403 33h9v9l-77 94h-13Z"/>
  <path fill="#7e91a1" d="M0 145h640v55H0Z"/>
  <path fill="#fac586" d="M0 148h423l-64 52H0Z"/>
  <path fill="#584767" d="M427 5h13v167h-13Z"/>
  ${at(0,0,florist)}
  ${row(10,i=>`<path fill="${i%2?'#fff0be':'#d45c67'}" d="M${i*46} 0h46v20q-23 20-46 0Z"/>`)}
  ${at(291,139,bicycle,.93)}
  <path d="m273 143-23 43h-9" stroke="#213451" stroke-linecap="round" stroke-width="5" fill="none"/>
  <g transform="translate(456 116) rotate(-12)">
    <ellipse cy="65" rx="30" ry="5" fill="#324763" opacity=".5"/>
    <path stroke="#26334d" fill="none" stroke-width="6" stroke-linecap="round" d="M0 62V-51q-1-24-17-12-6 4-4 12"/>
    <path fill="#ee941e" d="M-19-36h37L2 54h-5Z"/>
    <path fill="#ffe35f" d="M-19-36-10-42-4-33-1-41 6-35 16-40 2 54H0L3-26-5 26Z"/>
    <path fill="#fff4ac" d="M-17-34-9-36-6 21Z"/>
    <path fill="#bd652e" d="M-16-19h31l-1 8h-29Z"/>
    <circle cx="5" cy="-15" r="2.4" fill="#fff1b1"/>
  </g>
  <path d="M529 7l-5 14m46 38-7 20m-47 22-4 14m102-78-4 12m-57 70-6 17" fill="none" stroke="#d5e9ef" stroke-width="3"/>
  <g stroke="#b9d8e4" fill="none" stroke-width="2"><ellipse cx="565" cy="170" rx="34" ry="6"/><ellipse cx="565" cy="169" rx="17" ry="3"/></g>`;
const calendar = `
  <rect x="-95" y="-78" width="190" height="159" rx="3" fill="#5a3d53" opacity=".55"/>
  <rect x="-101" y="-83" width="190" height="156" rx="3" fill="#fff0ca"/>
  <path fill="#508787" d="M-101-83H89v28H-101Z"/>
  ${row(5, i=>`<path stroke="#71949c" stroke-width="12" opacity=".54" stroke-dasharray="18 7" d="M-91 ${-38+i*22}H80"/>`)}
  <ellipse cx="43" cy="-17" rx="17" ry="13" fill="none" stroke="#e86b58" stroke-width="4" transform="rotate(-14 43 -17)"/>`;
const room = `
  <path fill="#674e61" d="M0 0h640v200H0Z"/>
  <path fill="#38425f" d="M12 0h335v151H12Z"/>
  <path fill="#635c7b" d="M42 0h118v117H42Zm134 0h133v117H176Z"/>
  <path fill="#25344c" d="M42 117V73h44V52h48v34h26v31H42Zm134 0V94h54V61h58v17h21v39Z"/>
  <path stroke="#ffc978" stroke-width="5" stroke-dasharray="6 8 6 21" d="M48 84h84m-44-24h43M232 73h49m-50 11h70"/>
  <path fill="#e09c76" d="M332 0h308v179H332Z"/>
  <path fill="#fabb85" d="M434 0h150l56 116H359Z"/>
  <path fill="#8b5254" d="M0 120h640v80H0Z"/><path fill="#cf775c" d="M0 120h640v65H0Z"/>
  <path fill="#f8a86c" d="m257 120 383 1v64H348Z"/>`;
const cup = `
  <path stroke="#e9c38a" stroke-width="10" fill="none" d="M26-15q27-5 19 14-7 13-22 11"/>
  <path fill="#f8e5bb" d="M-31-28h62l-4 58q-28 6-53 0Z"/>
  <path fill="#deae82" d="M9-28h22l-4 58-14 3Z"/>
  <ellipse cy="-27" rx="31" ry="6" fill="#ffeaba"/>
  <ellipse cy="-26" rx="25" ry="4.5" fill="#8f4d43"/>`;
const score = `
  <rect x="-90" y="-66" width="180" height="132" rx="4" fill="#fff1cf"/>
  ${row(3,i=>`<path d="M-79 ${i*40-51}h158m-158 5h158m-158 5h158m-158 5h158m-158 5h158" stroke="#748196" opacity=".7" stroke-width="1.6"/>`)}`;
const stand = `
  <path stroke="#202d49" stroke-width="8" d="M0 0v114"/>
  <path fill="#2b3650" d="M-103-65H103V76H-103Z"/>
  ${score}
  <path fill="#465378" d="M-114 58h228v16h-228Z"/>`;
const laundry = `
  <ellipse cy="23" rx="104" ry="12" fill="#743d49" opacity=".4"/>
  ${['#668994','#e9d4ab','#8db9b8','#c16b70'].map((color,i)=>`
    <rect x="${-88+i*4}" y="${-28*i}" width="${183-8*i}" height="30" rx="13" fill="${color}"/>
    <path stroke="#604561" opacity=".37" d="M${-67+4*i} ${16-28*i}h${134-8*i}" stroke-width="3" stroke-linecap="round"/>`).join('')}`;
const rabbit = `
  <g fill="#f8c7aa">
    <ellipse cx="-20" cy="-61" rx="15" ry="38" transform="rotate(-14 -20 -61)"/>
    <ellipse cx="20" cy="-61" rx="15" ry="38" transform="rotate(14 20 -61)"/>
    <ellipse cy="55" rx="42" ry="56"/>
    <ellipse rx="51" ry="46"/>
  </g>
  <path d="m-24-75 6 26m42-26-6 26" fill="none" stroke="#df8a94" stroke-width="10" stroke-linecap="round"/>
  <circle cx="-20" r="4" fill="#423452"/><circle cx="20" r="4" fill="#423452"/>
  <path fill="#65415c" d="M-6 12H6l-6 6Z"/>
  <path fill="#de736f" d="M0 50l-24-10v27Zm0 0 24-10v27Z"/>`;
const bedRoom = `
  ${sky(night)}
  <path fill="#4e486a" d="M0 0h302v151H0Zm302 39h338v6H302ZM518 0h8v200h-8Z"/>
  <path fill="#8f81a3" d="M0 80q62-42 190-15l98 70L0 160Z"/>
  <path fill="#414468" d="M0 145q90-71 245-39t395-12v106H0Z"/>
  <path fill="#706e93" d="M0 151q124-87 340-14t300-8v71H0Z"/>`;
const litRoom = `
  ${sill(gold,131)}
  <path fill="#ffe098" opacity=".42" d="M0 0h96l292 200H0Zm201 0h64l305 200H489Z"/>
  <path fill="#ae8965" d="M0 99h640v7H0Z"/>`;
const piano = `
  <path fill="#202940" d="M0 105h640v95H0Z"/>
  ${row(27,i=>`<path fill="#f9f0df" d="M${i*24} 125h22v59h-22Z"/>`)}
  ${row(27,i=>[2,6].includes(i%7)?'':`<path fill="#29304b" d="M${i*24+17} 125h13v32h-13Z"/>`)}
  <path stroke="#c8815c" stroke-width="4" d="M0 121h640"/>`;
const headphones = `
  <path d="M-100 84q157 104 146-22C36-26 193-5 180-45M61 26C110 28 158 173 220 68" stroke="#e5c5c4" stroke-width="4" fill="none"/>
  <path fill="#fff6df" d="M167-73a16 15 0 1 1 17 25v25h-9v-25q-16-6-8-25Zm34 119a16 15 0 1 1 17 25v25h-9V71q-16-6-8-25Z"/>`;

const tune = color => `
  <g fill="${color}">
    <path d="M-20 18v-36l40-11v35h-5v-23l-30 8v27Z"/>
    <ellipse cx="-24" cy="18" rx="9" ry="7"/><ellipse cx="11" cy="7" rx="9" ry="7"/>
  </g>`;
// The replacement is in the lower voice section of the new part list.
const partList = `
  <rect x="-123" y="-70" width="268" height="167" rx="3" fill="#563d56" opacity=".3"/>
  <rect x="-132" y="-83" width="264" height="166" rx="3" fill="#fff5da"/>
  <path fill="#406883" d="M-132-83h264v35h-264Z"/>
  ${at(-105,-64,tune('#ffdd81'),.45)}
  <path d="M-77-65h28m10 0h49m58 0h43" stroke="#fffbee" stroke-width="6" stroke-linecap="round"/>
  <path fill="#e7cb91" d="M-115-37h48V8h-48Z"/>
  <path fill="#99cbcc" d="M-115 20h48v46h-48Z"/>
  <path stroke="#49627c" stroke-width="6" stroke-linecap="round" d="M-104-14h24m-24 58h24"/>
  <path stroke="#c8b692" stroke-width="2" d="M-115 14h230M-58-14h172M-58 43h172M-6-37V8m0 12v46"/>
  <path d="M-50-26h24m-24 23h31m-31 34h24m-24 24h31M9-26h19m10 0h32M9-3h26m10 0h37M9 31h36m9 0h25" stroke-linecap="round" stroke="#526178" stroke-width="5"/>
  <path fill="#ffd3a1" d="M0 46h112v21H0Z"/>
  <path d="M9 58q6-12 9-5t12-2q5 11 9 3m9 3 9-6q2 10 12 0l6 5 12-1" fill="none" stroke="#ae4647" stroke-width="4" stroke-linecap="round"/>
  <path d="M91 53q20-1 12 12" fill="none" stroke="#ae4647" stroke-width="3"/>`;
const chair = color => `
  <path stroke="#384562" stroke-width="7" d="M-39 4V84M39 4V84"/>
  <rect x="-55" y="-36" width="110" height="72" rx="15" fill="${color}"/>
  <path stroke="#345773" stroke-width="5" opacity=".4" stroke-linecap="round" d="M-25-19H25"/>`;
const clock = hands => `
  <circle r="73" fill="#344768"/><circle r="65" fill="#fff4cd"/>
  ${row(12,i=>`<path d="M0-59v9" stroke="#4d5774" stroke-width="4" transform="rotate(${i*30})"/>`)}
  <path stroke="#384469" stroke-width="8" stroke-linecap="round" fill="none" d="${hands}"/>
  <circle r="7" fill="#de705e"/>`;

const envelope = `
  <rect x="-91" y="-55" width="199" height="126" fill="#533349" opacity=".29" rx="5"/>
  <rect x="-99" y="-62" width="198" height="124" fill="#86c7cd" rx="5"/>
  <path stroke="#4d839a" stroke-width="3" fill="none" d="m-97 61 85-72h24l85 72"/>
  <path fill="#ade0d9" stroke="#609ba6" stroke-width="3" d="M-98-61H98L8 12q-8 6-16 0Z"/>
  <circle cy="10" r="15" fill="#d86060"/><circle cy="10" r="11" stroke="#f29b7c" fill="none" stroke-width="2"/>`;
const cookingPot = `
  <ellipse cy="51" rx="108" ry="12" fill="#582f45" opacity=".38"/>
  <path d="M-60 3h-43l-7-9M60 3h43l7-9M-20-41h40" stroke="#773947" fill="none" stroke-width="12" stroke-linecap="round"/>
  <path fill="#c85b4c" d="M-81-18H81v46q0 24-29 24H-52q-29 0-29-24Z"/>
  <path fill="#f27e55" d="M-81-18H23v70h-75q-29 0-29-24Z"/>
  <path stroke="#ffd191" stroke-width="7" stroke-linecap="round" d="M-65 1v21"/>
  <path fill="#ffdfab" d="M-92-19q13-17 92-17t92 17Z"/>
  <path d="M-89-17H89" stroke="#904558" stroke-width="6" stroke-linecap="round"/>
  <path stroke="#fff8cf" stroke-linecap="round" fill="none" stroke-width="6" opacity=".83" d="M-32-58q-16-15-2-29t0-29m46 64q-13-13-3-27t3-26m39 54q-10-13-1-21"/>`;

export const bike = {
  opening: shelter,
  choice: `${street}${florist}${at(279,83,umbrella,1.02,7)}${rain}`,
  branches: [
    `${room}<rect width="354" height="213" x="175" y="-4" rx="19" fill="#83aaa9"/><path stroke="#305363" stroke-width="9" d="M187 153h331"/>${at(342,73,calendar,.86,-4)}
      <circle cx="235" cy="18" r="14" fill="#f49969"/><circle cx="404" cy="10" r="13" fill="#ffc053"/>`,
    `${room}${at(412,131,laundry)}${at(196,146,cup,1.13)}`,
  ],
  outcomes: [
    `${litRoom}${at(138,123,stand,.71)}${at(402,101,partList,1.04,-4)}${at(598,20,pencil,.99,14)}`,
    `${wash('#34344d','#786285')}${at(346,89,score,1.35,-8)}${at(206,95,phone(),1,12)}${at(300,87,headphones)}`,
    `${litRoom}${at(334,116,calendar,.94,6)}${at(451,31,pencil,.88,-12)}${at(165,142,cup,.76)}`,
    `${room}${at(287,125,calendar,.96,-9)}${at(450,121,cup)}${at(499,152,cup,.77)}`,
    `${bedRoom}${at(165,111,rabbit,.87,-16)}<path fill="#908cba" d="M0 172q133-40 271-4t369-8v40H0Z"/>`,
  ],
  perspectives: [
    `${sill(dusk)}${piano}${at(307,62,score,.8,0)}`,
    `${bedRoom}<path fill="#ffe493" d="M0 12h19v159L0 180Z"/><path fill="#ffbc81" opacity=".48" d="m0 147 225 53H0Z"/>${at(558,155,rabbit,1,-13)}`,
    `${litRoom}${at(188,107,papers,.99,-9)}${at(428,109,calendar,.96,7)}${at(318,12,pencil,1,8)}`,
    `${sky(dusk)}${trees}<path fill="#40344c" d="M0 0h54v200H0Zm353 0h13v200h-13ZM0 155h640v45H0ZM540 0h100v200H526l55-86Z"/>
      ${at(185,145,cup,1.16)}<path fill="#e39986" d="M588 0h52v200h-87q54-88 35-200Z"/>`,
    `${bedRoom}${at(325,117,rabbit,1.18,5)}<path fill="#8c86ae" d="M0 152q138-36 280 6t360-41v83H0Z"/>`,
  ],
  later: [
    `${sky(dusk)}<circle cx="468" cy="49" r="27" fill="#ffedb2"/>${at(0,9,classroom,.98)}
      <path fill="#ffdf90" d="M203 26h15v25h-15Zm22 0h15v25h-15Zm22 0h15v25h-15Z"/>
      ${trees}<path fill="#bc7a6d" d="M0 127h640v73H0Z"/><path fill="#f7c582" d="M380 127h91l-36 73H179Z"/>
      <path stroke="#283555" stroke-width="6" d="M0 118h640M0 151h640"/>
      <path stroke="#283555" stroke-width="55" stroke-dasharray="5 46" d="M0 145h640"/>
      ${at(319,38,tune('#fff9c6'),.64,9)}${at(377,60,tune('#fff9c6'),.85,-16)}
      ${at(500,148,bicycle,.88)}`,
    `${sill(gold,57)}${at(309,126,papers,1.26,-7)}${at(442,55,pencil,.88,18)}
      ${at(97,143,score,.79,-15)}
      <g transform="translate(524 132) rotate(15)"><rect width="63" height="32" rx="6" fill="#fef0cd"/>
      <path fill="#426184" d="M17 0h39v32H17Z"/><path fill="#73a8ae" d="M17 3h39v6H17Z"/></g>`,
    `${litRoom}${at(310,61,chair('#568689'),.89)}
      <path fill="#905f59" d="M131 85h357l81 98H65Z"/><path fill="#f6c488" d="M132 85h355l72 89H74Z"/>
      ${at(310,108,papers,.39,9)}${at(372,87,pencil,.39,8)}${at(419,106,cup,.56)}
      ${at(169,172,chair('#668ca0'),1.42)}${at(456,172,chair('#c27b77'),1.42)}`,
    `${sill(dusk,118)}${piano}${at(443,74,stand,.86,5)}
      ${at(400,68,tune('#394561'),.6)}${at(453,73,tune('#394561'),.52,8)}
      ${at(144,89,clock('M-40-23 0 0l19 28'),.96)}`,
    `${sky(dusk)}<circle cx="381" cy="66" r="34" fill="#ffdfa4"/>${trees}
      <path fill="#987280" d="M0 129h640v71H0Z"/><path fill="#eca373" d="M334 129h95l106 71H101Z"/>
      ${florist}${at(264,144,bicycle,.92)}
      ${at(242,37,tune('#fff9d7'),.76,-11)}${at(326,51,tune('#fff9d7'),.55,8)}
      ${at(425,103,tune('#ffdf66'),.79,7)}${at(491,93,tune('#ffdf66'),.57,-14)}
      <path fill="none" stroke="#fff9d7" opacity=".78" stroke-width="3" d="M194 55q34 31 82 2m128 77q33 12 64-12"/>`,
  ],
  game: `${street}${florist}${at(346,73,umbrella,1.47,-9)}${rain}`,
  result: `${sky(dusk)}
    <path fill="#44506c" d="M0 123h640v77H0Z"/>
    <path fill="#e6aa91" opacity=".58" d="m64 123 213 0-107 77H0Zm276 0h60l-40 77H206Z"/>
    <path stroke="#fff3c7" opacity=".55" fill="none" stroke-width="3" d="M148 94C286-6 370 139 557 40M165 129C305 42 383 198 568 88"/>
    ${rain}${at(104,95,umbrella,1.22,-16)}
    ${at(252,62,tune('#fff8cf'),.85,13)}${at(392,86,tune('#fff8cf'),.92,-7)}
    ${at(299,115,tune('#ffcb54'),.82,-9)}${at(458,126,tune('#ffcb54'),1.14,12)}
    ${at(543,46,tune('#fff8cf'),.92,9)}`,
  answer: [
    `${sill(gold,144)}
      <path fill="#ffecb9" opacity=".44" d="M202 0h154L257 200H48Z"/>
      ${at(123,92,stand,.76)}${at(339,125,chair('#c47b69'),1.47)}${at(531,92,stand,.76)}
      ${at(96,85,tune('#37445d'),.52)}${at(521,89,tune('#37445d'),.51,-8)}`,
    `${bedRoom}<path fill="#42314d" d="M277 151H640v49H277Z"/><path fill="#945c5b" d="M306 130h334v47H264Z"/>
      ${at(162,148,score,.91,-12)}${at(143,139,tune('#37445d'),.71,-11)}
      ${at(521,97,clock('M0 49V0l-10-33'),.97)}`,
    `${wood}${at(222,103,papers,1.07,-6)}
      <path stroke="#485979" stroke-width="5" d="M166 74l103-11m-102 30 61-7m-59 24 114-12"/>
      ${at(421,106,envelope,1.06,11)}${at(112,32,pencil,.92,13)}`,
    `${room}${at(478,88,calendar,.84)}
      <path stroke="#478c8d" stroke-width="7" stroke-linecap="round" d="M401 91h98m-98 18h98m-98 18h98"/>
      ${at(224,119,cookingPot,.98)}`,
    `${bedRoom}${at(130,115,rabbit,.93,-9)}
      ${at(207,43,tune('#ffe581'),.68,-13)}${at(254,72,tune('#fff7d1'),.48,6)}
      <path fill="#695266" d="M347 0h293v200H347Z"/><path fill="#d48d69" d="M359 0h281v200H359Z"/>
      <path fill="#ffd285" d="M394 0h130l116 144H359Z"/><path fill="#955852" d="M359 153h281v47H359Z"/>
      ${at(495,114,cookingPot,.94)}`,
  ],
};
