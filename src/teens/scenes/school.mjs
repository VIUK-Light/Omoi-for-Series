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
const cosmos = (color = '#d65067') => `
  <g fill="${color}">${row(8, i => `<path transform="rotate(${i*45})" d="M0 3Q-14-12-9-25l5-3 4 3 6-4 4 5Q14-14 0 3Z"/>`)}
  <path fill="#fff7d8" opacity=".36" d="M0 0-4-24 1-11 11-16Zm0 0 16 9-13-4-4 17Z"/></g>
  <circle r="7" fill="#ac384b"/><circle r="5.5" fill="#ffc43d"/>
  <path d="M-3-1h.1m4-1h.1M-1 2h.1" stroke="#fff9bc" stroke-width="2.5" stroke-linecap="round"/>`;
const papers = `<rect x="-90" y="-77" width="180" height="154" fill="#fef1d4"/>
  <path stroke="#a7b3ae" stroke-width="2" d="M-75-42H75m-150 17H75M-75-8H75M-75 9H75m-150 17H75m-150 17H75m-150 17H75"/>
  <path stroke="#d98779" stroke-width="3" d="M-55-65V66"/>`;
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
