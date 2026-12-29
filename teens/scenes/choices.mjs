// 「二つ星の片方」 — 640 × 200 panels.
const pose = (x, y, angle, scale, image) =>
  `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">${image}</g>`;
const repeat = (count, draw) => Array.from({ length: count }, (_, i) => draw(i)).join('');
const sky = (top, horizon) => `
  <defs><linearGradient id="horizon" x2="0" y2="1">
    <stop stop-color="${top}"/><stop offset="1" stop-color="${horizon}"/>
  </linearGradient></defs>
  <path fill="url(#horizon)" d="M0 0h640v200H0Z"/>`;
const stars = `<g fill="#f0ffff">${repeat(83, i =>
  `<circle cx="${i * 137 % 643}" cy="${i * i * 29 % 171}" r="${[.8,1,1.5,.7][i%4]}"/>`)}</g>`;
const glint = `<circle fill="#91deff" opacity=".18" r="24"/>
  <circle fill="#d9fbff" opacity=".45" r="11"/>
  <path fill="#fffad7" d="M0-26 3-4 20 0 3 4 0 26-3 4-20 0-3-4Z"/><circle fill="#fff" r="5"/>`;
const skyline = `<path fill="#32405d" d="M0 138h26v-19h11v4h27v28h18v-17h34v-5h16v14h67v-35h44v16h82v24h55v-28h29v-16h22v19h22v18h34v-29h55v13h34v-33h10v-4h15v7h14v16h30v100H0Z"/>
  <path stroke="#ffcc8b" stroke-width="4" stroke-dasharray="7 6 4 4 6 17" d="M8 157h123m78-36h28m258 2h42m48-15h22m-18 12h29M486 135h147"/>
  <path fill="#212846" d="M0 147h55v16h105v30h130v-12h178v-23h39v-24h29v10h57v10h47v54H0Z"/>`;
const handset = `
  <rect x="-45" y="-81" width="99" height="180" rx="16" fill="#171b37" opacity=".28"/>
  <rect x="-49" y="-90" width="98" height="180" rx="15" fill="#182440" stroke="#96b1cc" stroke-width="3"/>
  <rect x="-42" y="-83" width="84" height="162" rx="10" fill="#92e5de"/>
  <path stroke="#243651" stroke-width="6" stroke-linecap="round" d="M-9-78H9"/>`;
const phone = `${handset}
  <path stroke="#388eb3" stroke-width="19" stroke-linecap="round" d="M-7-43H24M-3-17H24"/>
  <path stroke="#effffe" stroke-width="19" stroke-linecap="round" d="M-24 13h17"/>
  <path stroke="#4782ab" stroke-width="3" stroke-linecap="round" d="M-25 13h.1m9 0h.1m9 0h.1"/>`;
const book = `<path fill="#273954" opacity=".38" d="M-134-65h284V94h-284Z"/>
  <path fill="#b5554a" d="M-141-73h282V80h-282Z"/>
  <path fill="#fff0cb" d="M-136-73q62-14 136 6 73-20 136-6V68Q64 58 0 75q-71-17-136-7Z"/>
  <path fill="#e6bf9a" d="M0-67 12-70 4 72 0 75Z"/>
  <path fill="none" stroke="#b69e8a" stroke-width="3" stroke-dasharray="35 5 20 4 12 3 25" d="M-118-37h100m-100 18h90m-90 18h78m-78 18h94m-94 18h80M23-37h98M23-19h83M23-1h86M23 17h70M23 35h99"/>
  <path d="M37-28h68M-111 26h65" stroke="#df7160" stroke-width="3"/>`;
const table = (light, shade) => `
  ${sky(light, shade)}
  <path stroke="#301f49" opacity=".13" stroke-width="2" d="M0 44L640 3M0 146l640-41M320 0l2 23M125 138l7 62M426 17l5 101"/>
  <path fill="#fff4c2" opacity=".22" d="M136 0h88L87 200H0Zm120 0h232L359 200H117Z"/>`;
const podium = `
  <path fill="#333376" d="M-36-26h72v40h-72Z"/><path fill="#557ec2" d="M-32-26h64v10h-64Z"/>
  <path fill="#192546" d="M-37 33h74v12h-74ZM-16 5h32v31h-32Z"/>
  <g transform="rotate(-15)">
    <path fill="#182547" d="M-62-32H60V2H-62Z"/>
    <path fill="#4f70ae" d="M-46-28h92v6h-92Z"/>
    ${[-51,51].map(x => `<g transform="translate(${x} -15)">
      <circle r="28" fill="#284475"/><circle r="23" fill="#152443"/>
      <g fill="#94e2ee"><circle r="6"/><circle cx="14" cy="3" r="3"/><circle cx="-11" cy="-9" r="4"/><circle cx="-8" cy="12" r="3"/><circle cx="6" cy="-13" r="3"/></g>
    </g>`).join('')}
  </g>`;
const seat = `
  <path fill="#6275aa" d="M-46 35v-50q0-20 20-20h52q20 0 20 20v50Z"/>
  <path fill="#343f78" d="M-46 38v-49q0-20 20-20h52q20 0 20 20v49Z"/>
  <rect x="-30" y="-22" rx="8" width="60" height="25" fill="#46558d"/>
  <path fill="#1c274f" d="M-51 39V10h10v12h82V10h10v29Z"/>`;
const row = (x, y, scale, n) => `<g transform="translate(${x} ${y}) scale(${scale})">${repeat(n,i => pose(i*104,0,0,1,seat))}</g>`;
function dome(x, y) {
  return `${sky('#10174a','#5596c5')}${stars}
    <g stroke="#76cfe7" stroke-width="1.5" opacity=".36" fill="none">
      <path d="M-10 84Q320 226 650 84M-10 24Q320 169 650 24M45-8Q320 96 595-8"/>
      <path d="M40 120Q75 40 300-5M130 150Q178 52 300-5M241 165Q235 80 300-5M572 130Q549 70 340-5M466 165Q445 80 340-5M373 165Q395 60 340-5"/>
    </g>
    <path d="M0 25q85 114 320 114T640 25v175H0Z" fill="#1c2656"/>
    <path d="M0 46q78 102 320 102T640 46" stroke="#74ccc6" stroke-width="4" fill="none"/>
    ${pose(x,y,0,1.25,glint)}${pose(x+50,y-12,0,.65,glint)}`;
}
const lobby = `
  ${sky('#599bc5','#ffd2a0')}${skyline}
  <path fill="#31537a" d="M0 0h640v17H0ZM102 0h7v171h-7Zm150 0h7v163h-7Zm150 0h7v158h-7Zm150 0h7v147h-7ZM0 83h640v5H0Z"/>
  <path d="M45 17h65L7 169H0v-77Zm213 0h99L254 169H155Z" fill="#fffede" opacity=".19"/>
  <path fill="#383461" d="m0 144 640-24v80H0Z"/>
  <path fill="#7482ac" d="m0 150 640-24v74H0Z"/>
  <path fill="#ced0ce" d="m154 145 50-2 124 57H213Zm213-8 116-5 157 44v24h-99Z" opacity=".38"/>`;
const printTicket = torn => `
  <path fill="#fef2c1" d="M-106-45${torn ? 'H55l-4 9 5 9-6 9 6 9-5 9 6 9-6 9 4 9-5 9 5 9' : 'H98v37a9 9 0 0 0 0 18v35'}H-106V8a9 9 0 0 0 0-18Z"/>
  <rect x="-96" y="-35" height="70" width="137" rx="4" fill="#414d93"/>
  <path fill="#98b6dc" d="M-91 27a42 42 0 0 1 84 0Z"/>
  <path d="M-91 27q42-61 84 0M-73 27q10-80 49 0M-91 27H29" fill="none" stroke="#fefaeb" stroke-width="2"/>
  ${pose(-8,-8,0,.64,glint)}
  ${torn ? '' : `<path d="M55-43v85" stroke="#906c6e" stroke-dasharray="5 4" stroke-width="2"/>
  <circle cx="75" cy="-20" r="10" fill="#eaa762"/>
  <path stroke="#495582" stroke-width="13" stroke-dasharray="2 2 5 4" d="M75-4v39"/>`}`;
const ticket = printTicket(false);
const bench = `<path fill="#253158" d="M-145-15h290v18h-290Zm20 15h13v51h-13Zm230 0h13v51h-13Z"/>
  <path fill="#d39572" d="M-145-15h290l-15-15h-260Z"/><path fill="#5676a1" d="M-145-53h285v11h-285Zm0-19h285v11h-285Z"/>
  <path stroke="#33345a" stroke-width="6" d="M-113-76v57M113-76v57"/>`;
const counter = `<path fill="#51598c" d="M0 104h269v96H0Z"/><path fill="#fae1ad" d="M0 98h276v9H0Z"/>
  <path fill="#364775" d="M0 109h267v12H0Z"/><path fill="#172740" d="M54 90h79v6H54ZM85 67h12v28H85Z"/>
  <rect x="37" y="25" width="113" height="60" rx="5" fill="#263551"/><circle cx="96" cy="55" r="4" fill="#7e91b9"/>
  ${pose(207,68,0,.47,podium)}`;
const callScreen = `
  <rect x="-44" y="-82" width="88" height="168" rx="12" fill="#19274b" stroke="#b8e6dc" stroke-width="3"/>
  <rect x="-38" y="-74" width="76" height="152" rx="10" fill="#526abc"/>
  <circle cy="-17" r="26" fill="#233765"/>${pose(0,-17,0,.8,glint)}`;
const call = `${callScreen}
  <circle cx="-17" cy="48" r="13" fill="#ff8864"/><circle cx="17" cy="48" r="13" fill="#96ead5"/>
  <path d="M-26 49q9-9 18 0M11 44q3 10 13 9" stroke="#fff" stroke-linecap="round" stroke-width="4" fill="none"/>`;
const activeCall = `${callScreen}
  <path stroke="#8dfce3" stroke-width="4" stroke-linecap="round" d="M-22 20v6m7-11v16m7-20v24m8-19v14m8-18v22m7-19v16m7-11v6"/>
  <circle cy="55" r="15" fill="#fb684d"/>
  <path d="M-10 56q10-10 20 0" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none"/>`;
const endedCall = `${callScreen}
  <rect x="-38" y="-74" width="76" height="152" rx="10" fill="#111a36" opacity=".68"/>
  <path d="M-23 39q22-20 46 0" stroke="#ff9582" stroke-width="9" stroke-linecap="round" fill="none"/>
  <path d="M-19 53 19 15" stroke="#212c50" stroke-width="12"/>
  <path d="M-19 53 19 15" stroke="#ffd4bc" stroke-width="5" stroke-linecap="round"/>`;
const pair = `${pose(272,86,-8,1.08,seat)}${pose(403,86,6,1.08,seat)}`;
const starTicket = `<path fill="#ffd06e" d="M0-45 14-16 45-14 21 10 28 42 0 27-28 42-21 10-45-14-14-16Z" stroke="#fff8e0" stroke-width="6"/>
  <path fill="#fff4c9" d="M-31-10-12-11-1-31-6-5Z"/>`;
// One week later, in normal choice order and then the unlocked ending.
const unanswered = `${handset}
  ${[55,41,59].map((width,i) => `<g transform="translate(31 ${-58+i*32})">
    <rect x="-${width}" width="${width}" height="23" rx="7" fill="#326eac"/>
    <path d="M-9 21 3 25 0 14Z" fill="#326eac"/>
    <path d="M-8 8h-${width-16}m0 7h${width-27}" stroke="#a6e4e8" stroke-linecap="round" stroke-width="3"/>
  </g>`).join('')}
  <rect x="-35" y="53" width="70" height="17" rx="8" fill="#effffe"/>
  <path d="M-25 57v9" stroke="#5677ab" stroke-width="2"/>`;
const removedKey = `${handset}
  <circle cy="-14" r="34" fill="#4f72a9"/>
  <g transform="translate(0 -14) rotate(-38)" stroke="#ffebac" fill="none" stroke-width="7">
    <circle cx="-13" r="10"/><path d="M-4 0h29m-7 0v10m-11-10v8"/>
  </g>
  <circle cx="22" cy="10" r="12" fill="#e55a58" stroke="#fff1df" stroke-width="2"/>
  <path d="M15 10h14" stroke="#fff" stroke-width="4"/>
  <rect x="-31" y="40" width="62" height="14" rx="7" fill="none" stroke="#5786a9" stroke-width="3"/>`;
const bedroom = `${sky('#181e47','#6264a6')}
  <path fill="#384275" d="M0 56h640v5H0Z"/>
  <path fill="#1a2147" d="M0 83q9-14 25-10l95 16v115H0Zm640 9h-40v108h40Z"/>
  <path fill="#858ac3" d="M0 130q81-6 205 17 175-25 435-7v60H0Z"/>
  <path fill="#ccc7e4" d="M13 130Q2 81 61 97l109 25q17 6 17 24Z"/>
  <path fill="#4e5b94" d="M0 159q103-21 235-4t405-7v52H0Z"/>
  <path d="M34 163q75-17 150-5m20 5q50 10 60 33M447 160q44 1 57 40" fill="none" stroke="#7485b3" stroke-width="6"/>
  <path fill="#fff9be" opacity=".19" d="M314 101 202 21l76-9 40 89Zm45 5L425 3l58 10-121 94Z"/>
  ${pose(239,32,0,1.18,glint)}${pose(450,21,0,.74,glint)}
  <ellipse cx="352" cy="178" rx="116" ry="14" fill="#323968"/>
  <path fill="#c18b6e" d="M257 100l63-20h100l-31 22Z"/>
  <path fill="#dca077" d="M257 100h132v79H257Z"/>
  <path fill="#86576a" d="M389 100l31-20v76l-31 23Z"/>
  <path fill="#ffe4a8" d="M308 100l49-20h16l-42 20v23l-6-4-6 4-6-4-5 5Z"/>
  <path fill="#ffe5aa" d="M298 94l3-4 6 1-1-4 5-2-7-1-2-4-3 4-6 1 5 3Zm64 0 5-2 3 2-1-4 3-2-4-1-1-4-2 4-4 1 3 2Z"/>
  <path d="M266 178h112" stroke="#ffecb8" stroke-width="4" stroke-linecap="round"/>`;

// Two kinds of permission. The letter stays sealed unless its recipient opens it.
const sealed = `
  <rect x="-85" y="-44" width="176" height="109" rx="7" fill="#14203f" opacity=".34"/>
  <rect x="-88" y="-53" width="176" height="108" rx="6" fill="#eeb986"/>
  <path fill="#ffdfac" d="M-88 49-16-10h32l72 59q0 6-6 6H-82q-6 0-6-6Z"/>
  <path fill="#cf835f" d="M-88-45-10 18q10 8 20 0l78-63Z"/>
  <path fill="#fff2ca" d="M-88-47q0-6 6-6H82q6 0 6 6L9 10q-9 7-18 0Z"/>
  <circle cy="6" r="20" fill="#5568a7"/>${pose(0,6,0,.33,starTicket)}`;
const opened = `
  <rect x="-85" y="-29" width="176" height="94" rx="7" fill="#14203f" opacity=".34"/>
  <path fill="#ffda99" d="M-88-31-9-94q9-7 18 0l79 63Z"/>
  <path fill="#b8685c" d="M-88-31H88v79H-88Z"/>
  <g transform="rotate(4)">
    <rect x="-70" y="-76" width="140" height="115" rx="3" fill="#fff5d6"/>
    <path stroke="#687ca0" stroke-width="4" stroke-linecap="round" d="M-52-57h42m-42 15h66m11 0h24M-52-27h29m12 0h48M-35-12h58"/>
  </g>
  <path fill="#eeb986" d="M-88-31 0 26l88-57v80q0 6-6 6H-82q-6 0-6-6Z"/>
  <path fill="#ffdfac" d="M-88 49-12 3q12-7 24 0l76 46q0 6-6 6H-82q-6 0-6-6Z"/>
  <circle cy="24" r="20" fill="#5568a7"/>${pose(0,24,0,.33,starTicket)}`;
// His two reserved seats and her one unread message are separate clues.
const seatNotice = `
  <rect x="-100" y="-56" width="200" height="112" rx="12" fill="#ecf7f8"/>
  <path d="M65 49 91 72V46Z" fill="#ecf7f8"/>
  <path d="M-74-36Q0-51 74-36" fill="none" stroke="#7299b5" stroke-width="6" stroke-linecap="round"/>
  ${repeat(18, i => {
    const x = (i%6)*30 - 75;
    const y = Math.floor(i/6)*25 - 16;
    const reserved = i===8 || i===9;
    return `<g transform="translate(${x} ${y})">
      <rect x="-10" y="-9" width="20" height="17" rx="4" fill="${reserved ? '#da604d' : '#b1c9dc'}"/>
      ${reserved ? '<path d="M-5 0l4 4 6-9" fill="none" stroke="#fff3bc" stroke-linecap="round" stroke-width="3"/>' : ''}
    </g>`;
  })}`;
const unread = `${sealed}
  <circle cx="76" cy="-45" r="28" fill="#e55650" stroke="#fff3d0" stroke-width="4"/>
  <path d="M69-54 77-59V-32" stroke="#fff8d3" stroke-width="7" stroke-linecap="round" fill="none"/>`;
const padlock = `
  <path d="M-22-7v-13a22 22 0 0 1 44 0v13" stroke="#ffebba" stroke-width="10" fill="none"/>
  <rect x="-34" y="-10" width="68" height="50" rx="8" fill="#ffc464"/>
  <circle cy="10" r="8" fill="#343461"/><path d="M0 10v18" stroke="#343461" stroke-width="7"/>`;
const recordingMic = `
  <ellipse cy="77" rx="58" ry="9" fill="#362951" opacity=".5"/>
  <path fill="#172745" d="M-46 65h92v13h-92ZM-8 24H8v42H-8Z"/>
  <path stroke="#25365d" d="M-42-16V0a42 42 0 0 0 84 0v-16" fill="none" stroke-width="10"/>
  <rect x="-30" y="-81" width="60" height="104" rx="30" fill="#192948"/>
  <rect x="-28" y="-80" width="46" height="94" rx="23" fill="#506896"/>
  <path stroke="#97d5df" stroke-width="5" d="M-22-58H8m-34 12H8m-34 12H8m-34 12H8"/>
  <circle cx="-5" cy="-4" r="6" fill="#ff9266"/>`;
const camera = `
  <rect x="-51" y="-28" width="102" height="66" rx="9" fill="#2f436d"/>
  <path d="M-51-16H51V0H-51Zm30-9 6-15h30l6 15Z" fill="#526cac"/>
  <circle cx="32" cy="-16" r="5" fill="#ffce8d"/>
  <circle cy="5" r="26" fill="#95d8da"/><circle cy="5" r="19" fill="#1a234c"/>
  <circle cx="-6" cy="-1" r="7" fill="#72a6cf"/>`;
const request = (object, yes) => `
  <path d="M-73 37v-77q0-19 19-19H54q19 0 19 19v77q0 19-19 19H-13l-28 19 2-19h-15q-19 0-19-19Z" fill="#fdf3d5"/>
  ${object}
  <circle cx="70" cy="41" r="27" fill="${yes ? '#308b7b' : '#da6255'}" stroke="#fff0ce" stroke-width="5"/>
  <path fill="none" stroke="#fff0ce" stroke-linecap="round" stroke-width="7" d="${yes ? 'M58 42l8 9 16-20' : 'M58 41h24'}"/>`;

export const login = {
  opening: `${dome(368,53)}
    <path d="M242 0h155l-79 115Z" fill="#a2e9ff" opacity=".12"/>
    ${pose(320,135,0,.86,podium)}${row(15,175,1.1,7)}`,
  choice: `${table('#707d9e','#313760')}${pose(153,83,-7,1,seatNotice)}
    ${pose(327,100,8,.99,phone)}${pose(485,115,7,.92,unread)}`,
  branches: [
    `${table('#7f8fb3','#2e3b64')}${pose(292,70,-13,1.32,ticket)}${pose(346,128,13,1.24,ticket)}`,
    `${lobby}${counter}${pose(414,98,17,1.08,call)}
      <path stroke="#fff6c6" stroke-width="5" fill="none" stroke-linecap="round" d="M487 53q9 22-4 36M502 50q16 29-4 48M376 22q-24 4-25 27M368 9q-28 10-31 37"/>`,
  ],
  outcomes: [
    `${dome(170,47)}${pose(478,114,0,1.24,podium)}
      <path d="M443 100 123 0H290ZM547 81 480 0H539Z" fill="#adbcee" opacity=".12"/>${row(65,201,1.64,5)}`,
    `${lobby}${pose(378,140,0,1.05,bench)}${pose(497,113,2,.31,ticket)}`,
    `${lobby}<path fill="#404271" d="M0 30h58v25h50v26h50v26h50v26h50v26h50v25h50v16H0Z"/>
      <path d="M0-29 447 198M7 34V5M108 83V26m99 110V77m100 108v-60" stroke="#1f2a50" fill="none" stroke-width="8"/>
      ${pose(463,100,17,.99,endedCall)}`,
    `${lobby}${counter}<path fill="#d89c75" d="M188 138h452v62H126Z"/>
      <ellipse cx="400" cy="178" rx="91" ry="12" fill="#713b53" opacity=".48"/>
      ${pose(393,95,-13,1.02,activeCall)}`,
    `${lobby}${counter}${pose(486,150,0,.84,bench)}
      <path fill="#efa878" d="M0 173h356l90 27H0Z"/>${pose(160,180,0,.47,ticket)}`,
  ],
  perspectives: [
    `${dome(409,49)}${row(20,119,.53,12)}${row(0,148,.78,9)}${row(3,195,1.19,6)}
      <path d="M90 115q18-7 40 0l8 20-49 3Z" fill="#ffbc83"/>`,
    `${dome(263,94)}
      <path d="M33 42 123 36 174 71 270 95l47-14 35 23 63-41 112-37" fill="none" stroke="#bfdeeb" stroke-width="2" opacity=".5"/>
      ${pose(123,36,0,.38,glint)}${pose(174,71,0,.3,glint)}${pose(415,63,0,.48,glint)}${row(34,203,1.2,6)}`,
    `${sky('#abbad8','#ffe8ca')}<path fill="#5d7696" d="M0 0h520v118H0Z"/>
      <path fill="#9bd1de" d="M0 0h512v109H0Z"/>
      <path fill="#efebda" opacity=".46" d="M154 0h60l-81 109H73ZM244 0h21l-81 109h-21Z"/>
      <rect x="552" y="32" width="51" height="38" rx="4" fill="#f4efdc"/>
      <path stroke="#4d577c" stroke-width="3" stroke-dasharray="3 4" d="M560 48h35m-35 7h35"/>
      <path fill="#f7edd8" d="M0 139h640v61H0Z"/>
      <ellipse cx="284" cy="174" rx="135" ry="19" fill="#a1bcce"/>
      <path d="M268 147v-41q0-17 18-17t18 17v9" fill="none" stroke="#536385" stroke-width="14"/>
      <path d="M268 143v-40q0-13 13-13" stroke="#96cfdc" stroke-width="4" fill="none"/>
      <path d="M302 122q-7 14 3 14t-3-14Z" fill="#639cc4"/>`,
    `${table('#cc8b68','#885f78')}${pose(308,103,-8,1.17,book)}
      ${pose(486,109,26,.84,'<path d="M-7-85H7V66L0 93-7 66Z" fill="#414977"/><path stroke="#fff9d9" stroke-width="4" d="M-7-70H6M0 80v9"/>')}`,
    `${dome(467,37)}${row(24,90,.49,13)}
      <path fill="#172149" d="M0 135h640v65H0Z"/>${pose(-160,-32,0,1.4,pair)}
      <path fill="#90bee0" d="M144 147h153l8 30H131Zm180 0h147l16 30H316Z"/>`,
  ],
  later: [
    `${sky('#141c45','#665d92')}${stars}${skyline}
      <path fill="#262d57" d="M0 169h640v31H0ZM155 0h20v170h-20ZM540 0h25v170h-25Z"/>
      ${pose(353,104,-7,1.14,unanswered)}`,
    `${table('#9089be','#484273')}${pose(197,95,-9,1.23,ticket)}${pose(486,107,7,1.23,printTicket(true))}`,
    `${sky('#55699b','#faa483')}${skyline}
      <path fill="#363357" d="M0 0h63v33h66v33h66v33h66v33h66v33h66v35H0ZM572 0h68v200h-68Z"/>
      <path d="M63-31 552 210M146 2v64m128 0v66m128-3v71" stroke="#222947" fill="none" stroke-width="9"/>
      ${pose(359,100,13,.98,removedKey)}`,
    bedroom,
    `${table('#6f82ac','#353661')}${pose(229,101,-11,1.37,starTicket)}${pose(395,101,12,1.37,starTicket)}`,
  ],
  game: `${sky('#142354','#368eab')}${stars}
    <path d="M-8 40Q320 218 648 40M-8 0Q320 160 648 0" stroke="#88d6ef" opacity=".44" fill="none" stroke-width="2"/>
    <path d="M187 103 22 0H217L231 111ZM394 48 459 0H618L429 74Z" fill="#baf9ff" opacity=".23"/>
    <path d="M0 112Q320 220 640 112V200H0Z" fill="#19274e"/>
    ${pose(320,113,0,1.86,podium)}
    ${row(0,183,.98,3)}${row(436,183,.98,3)}`,
  result: `${sky('#302859','#6d7db1')}${stars}
    <path fill="#fff1cd" d="M144 39h142q15 0 15 15v71q0 15-15 15h-92l-32 23 6-23h-24q-15 0-15-15V54q0-15 15-15Z"/>
    <path stroke="#ffdc81" stroke-width="4" d="M300 85q58-51 115-21" fill="none"/>
    ${pose(213,86,0,.53,recordingMic)}
    ${pose(409,66,0,1.5,glint)}
    <g opacity=".68"><rect x="447" y="95" width="91" height="73" rx="13" fill="#242650" stroke="#adabd0" stroke-width="3"/>
      ${pose(493,132,0,.62,padlock)}</g>`,
  answer: [
    `${dome(473,42)}${row(22,172,1.56,2)}${row(460,172,1.56,2)}
      ${pose(318,116,-6,1.06,opened)}`,
    `${lobby}${pose(164,144,0,.88,bench)}
      <path d="M312 0h328v200H312Z" fill="#15214a"/>
      <path d="M370 0h270v150H370Z" fill="#253769"/>
      <path d="M370 52q106 93 270 11m-270-58q128 91 270 10" stroke="#4f81ac" stroke-width="3" fill="none"/>
      ${pose(466,50,0,1.28,glint)}${pose(521,38,0,.6,glint)}
      ${row(422,149,1.08,3)}<path d="M316 0v200" stroke="#ffc673" stroke-width="6"/>`,
    `${sky('#162550','#546cad')}${stars}${skyline}
      ${pose(225,106,-10,.82,sealed)}
      ${pose(410,101,8,.99,handset + '<circle r="39" fill="#354a77"/>' + pose(0,0,0,.75,padlock))}
      <circle cx="460" cy="38" r="13" fill="#ff7867" stroke="#fff2c2" stroke-width="4"/>
      <path d="M491 36l21-5m-28 24 19 9" stroke="#ffdc92" stroke-width="6" stroke-linecap="round"/>`,
    `${dome(350,43)}
      <path d="M0 138h640v62H0Z" fill="#a56d69"/><path d="M0 138h640" stroke="#ffd195" stroke-width="6"/>
      ${pose(205,99,0,1.05,recordingMic)}
      ${pose(421,135,-5,1,'<g transform="scale(1 .62)">'+book+'</g>')}
      <path stroke="#8ce4dc" stroke-width="5" stroke-linecap="round" d="M260 60v6m11-16v26m11-36v46m11-33v20m11-15v10"/>`,
    `${sky('#192756','#cc858d')}${stars}${skyline}
      ${pose(198,94,-5,1.1,request(seat,true))}${pose(427,94,5,1.1,request(camera,false))}
      ${pose(576,38,0,.95,glint)}${pose(610,29,0,.46,glint)}`,
  ],
};
