// 「二つ星の片方」 / 「赤コーナー」 — 640 × 200 panels.
// Alternating the view across the counter or ring keeps both sides recognisable.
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

// 金額を数字の記号に置き換えず、申込書、練習道具、遠征バッグを繰り返し登場させる。
const gym = `
  ${sky('#82b4b7','#ffe6a3')}
  <path fill="#45767f" d="M0 103h640v97H0ZM0 0h52v110H0Zm195 0h13v120h-13Zm217 0h13v120h-13Zm182 0h46v120h-46ZM0 47h640v8H0Z"/>
  <path fill="#ffefa8" opacity=".35" d="M119 0h51L30 200H0v-32Zm115 0h186L282 200H94Zm222 0h19L335 200h-19Z"/>
  <path fill="#245562" d="M0 110h640v11H0ZM0 161l640-30v69H0Z"/>
  <path fill="#92b6b4" d="M0 168 640 138v62H0Z"/>`;
const ropes = `
  <path stroke="#172f44" stroke-width="15" d="M-5 68 645 28M-5 129l650-38M-5 183l650-37"/>
  <path stroke="#82aaa9" stroke-width="2.5" d="M-5 64 645 24M-5 125l650-38M-5 179l650-37"/>`;
const ring = `
  <path fill="#38878b" d="M0 166 379 120l261 17v63H0Z"/>
  <path stroke="#bce2d6" fill="none" stroke-width="4" d="m23 200 375-56 242 17"/>
  <path fill="none" stroke="#2f3d50" stroke-width="13" d="M-10 22 382 41l268-29M-10 85l392-8 268-12M-10 148l392-37 268-2"/>
  <path fill="none" stroke="#d1c2a4" stroke-width="2" d="M-10 19 382 38l268-29M-10 82l392-8 268-12M-10 145l392-37 268-2"/>
  <rect x="372" y="3" width="27" height="121" rx="4" fill="#8d2738"/>
  <rect x="359" y="12" width="41" height="105" rx="8" fill="#e8493c"/>
  <rect x="364" y="14" width="8" height="94" rx="4" fill="#fe895a"/>`;
const glove = `
  <path fill="#872035" d="M-34 16Q-65-5-52-58q9-31 54-28t47 34v45q-3 24-21 31l-2 33h-58Z"/>
  <path fill="#e64939" d="M-32 14Q-61-4-48-55q5-28 49-27t43 33l-3 43q-5 18-13 22Z"/>
  <path fill="#fc7951" d="M-47-44q0-34 50-32 17 1 29 11-66-9-79 21Z"/>
  <path fill="#a02537" d="M42-44Q31-23 19-33T0-4q13 8 44-3Z"/>
  <path fill="#902038" d="M-48-29q11-18 29-7L2-17Q25-2 7 14h-27q-32-12-28-43Z"/>
  <path fill="#fb6043" d="M-46-23q7-22 25-11L-3-17Q15-6 4 4h-27q-24-8-23-27Z"/>
  <path fill="#ed5341" d="M-32 18 28 16l-3 38h-54Z"/>
  <path d="M-27 44h49" stroke="#ffe9cc" stroke-width="8"/>
  <path d="M-37-16q-2-11 10-12" stroke="#ffaf76" fill="none" stroke-width="4" stroke-linecap="round"/>`;
const pad = `
  <path d="M-40 23q-10-48 13-75 17-23 46-16 29 6 22 75l-7 41q-42 32-68 0Z" fill="#f6ba84"/>
  <path d="M-38 23q-10-48 13-75 17-23 46-16 25 8 17 75l-5 38q-39 28-65-1Z" fill="#29324c"/>
  <circle cy="-10" r="25" fill="#d34b42"/><circle cy="-10" r="17" fill="#f98962"/>
  <path d="M-25 35H25" stroke="#ece1ba" stroke-width="7"/>`;
const coloredPencil = (wood, highlight) => `
  <path fill="${wood}" d="M-7-94H7V62L0 90-7 62Z"/>
  <path d="M0 62v18" stroke="#ffd6a3" stroke-width="6"/>
  <path d="M-7-64h14M-7-82h14" stroke="#c5eef0" stroke-width="4"/>
  <path d="M-4-55V55" stroke="${highlight}" stroke-width="2"/>`;
const pencil = coloredPencil('#283953','#7ba1ae');
const form = `
  <path d="M-67-80H80v181H-67Z" fill="#4f3040" opacity=".3"/>
  <path d="M-75-89H72V92H-75Z" fill="#fff4da"/>
  <path d="M-61-68H60" stroke-width="9" stroke="#4c8394"/>
  <path d="M-62-44H59V66H-62ZM-62-17H59M-62 11H59M-62 38H59M-23-44V65" stroke="#aba9aa" stroke-width="2" fill="none"/>
  <path stroke="#8697a0" stroke-width="5" d="M-56-31h23m-23 28h17m-17 28h26m-26 27h20"/>`;
// Fold the lower half up. Leave the heading and top edge visible.
const foldedForm = `
  <path d="M-72-49H79V53H-72Z" fill="#4f3040" opacity=".3"/>
  <path d="M-75-59H72V42H-75Z" fill="#fff4da"/>
  <path d="M-61-38H60" stroke="#4c8394" stroke-width="9"/>
  <path d="M-62 34V-14H59V34M-23-14V34M-62 13H59" fill="none" stroke="#aba9aa" stroke-width="2"/>
  <path d="M-56-1h23" stroke="#8697a0" stroke-width="5"/>
  <path d="M-75 10 72-19V42H-75Z" fill="#885645" opacity=".32"/>
  <path d="M-76 1 69-29 72 42H-75Z" fill="#f6dda9"/>
  <path d="M-76 1 69-29" stroke="#fff7d1" stroke-width="4"/>
  <path d="M-75 39H72" stroke="#dba97d" stroke-width="5"/>`;
const mug = `
  <path fill="none" d="M38 11Q78 10 63-14L35-21" stroke="#f5e7c8" stroke-width="14"/>
  <circle cy="7" r="50" fill="#8d6558" opacity=".6"/>
  <circle r="50" fill="#ffe9c3"/><circle r="42" fill="#975841"/><circle cy="4" r="36" fill="#6f3b36"/>
  <path d="M-31 7q4 22 24 26" stroke="#e9a974" stroke-width="4" fill="none" stroke-linecap="round"/>`;
const bag = `
  <path d="M-40-31q6-54 42-54t42 56" fill="none" stroke="#282e47" stroke-width="10"/>
  <rect x="-138" y="-49" width="276" height="121" rx="41" fill="#213349"/>
  <rect x="-138" y="-46" width="268" height="110" rx="38" fill="#40607a"/>
  <path d="M-114-31h211" stroke-width="5" stroke="#aac5c4"/>
  <path d="M-63-45v107M57-45v107" stroke-width="15" stroke="#243f54"/>
  <rect x="-43" y="-14" width="81" height="64" rx="11" fill="#2d4359"/>
  <path stroke="#cc6148" stroke-width="10" d="M-36-2H31"/>
  <path fill="#e9ce99" d="M76-35l10 3-6 23-10-3Z"/>`;
const road = (top, bottom) => `
  ${sky(top,bottom)}${skyline}
  <path fill="#454454" d="M0 200 317 155h33l290 45Z"/>
  <path fill="#f3d6a7" d="m325 200 5-19h7l5 19ZM330 173l2-11h2l2 11Z"/>
  <path fill="#16283c" d="M83 200 80 25h11l4 175Zm468 0 2-152h9l-1 152Z"/>
  <path fill="none" stroke="#26334a" stroke-width="6" d="M86 60q3-46 64-38M556 78q-2-36-53-30"/>
  <path stroke="#fff0b9" stroke-width="6" stroke-linecap="round" d="M124 26h24m351 26h23"/>
  <path fill="#fff9aa" opacity=".2" d="M125 29h24l96 171H54Zm369 24h30l46 147H403Z"/>`;
const kitchen = table('#76484f','#d18158');
const packingList = `
  <path fill="#142738" opacity=".4" d="M-73-72H81V92H-73Z"/>
  <path fill="#fff5cc" d="M-79-81H74V57L52 82H-79Z"/>
  <path fill="#deaa86" d="M52 82V57H74Z"/>
  ${repeat(4,i=>`<g transform="translate(-61 ${i*24-62})">
    <rect width="12" height="12" fill="none" stroke="#456781" stroke-width="2"/>
    <path d="M2 3l4 6L17-4" stroke="#488b87" stroke-width="3" fill="none"/>
    <path d="M22 6h${[91,64,83,68][i]}" stroke="#748b9b" stroke-width="5" stroke-dasharray="18 3 26 5 9 2"/>
  </g>`)}
  <path d="M-62 44q5-11 10-3l4 5 5-9 7 7 11-4 5 4 12-6 6 6 10-6 5 4 18-6m12-12-3 13m-1 6v1M-64 57l99-5" fill="none" stroke="#d54a42" stroke-linecap="round" stroke-width="4"/>`;
const sneaker = `
  <path fill="#343a50" d="M-70 22v-39l24-11Q-15-7 3-33L32-6Q89 2 76 29H-60Z"/>
  <path fill="#cb5348" d="M-65 16v-30l18-9Q-16 0 2-28L30-1Q70 4 71 17Z"/>
  <path d="M-38-6-6 14 18-7M2-18l-10 9M11-10l-10 9m19-1-9 9" fill="none" stroke="#ffcc93" stroke-width="5"/>
  <path fill="#ffedc2" d="M-70 11q86 10 147 1v12q-76 9-147-2Z"/>`;
const timer = `
  <path d="M-14-66v-23h28v23M40-57l10-14 14 11-11 17Z" fill="#262c43"/>
  <path d="M-23-85h46" stroke="#db4b42" stroke-width="12" stroke-linecap="round"/>
  <circle r="71" fill="#172e40"/><circle r="62" fill="#fce9ba"/>
  <circle r="52" stroke="#537381" stroke-width="9" stroke-dasharray="4 23.23" fill="none"/>
  <path d="M0-52a52 52 0 0 1 16 2.5" fill="none" stroke="#e54e3b" stroke-width="11"/>
  <path d="M-4 14 15-45" stroke="#cf4737" stroke-width="5" stroke-linecap="round"/>
  <circle r="8" fill="#213344"/>
  <path d="M-13 27h29" stroke="#e27856" stroke-width="6" stroke-dasharray="6 5"/>`;
const calendar = `
  <path fill="#583341" opacity=".45" d="M-184-78h384V94h-384Z"/>
  <path fill="#fff3cd" d="M-192-85h384V82h-384Z"/>
  <path d="M-192-85h384v28h-384Z" fill="#386579"/>
  <path d="M-177-76h355" stroke="#192c44" stroke-width="15" stroke-dasharray="6 26"/>
  <path d="M0-57V82" stroke="#dac1a1" stroke-width="6"/>
  ${repeat(2,i=>`<g transform="translate(${i*188-171} -35)">
    <path d="M0 0h64" stroke="#6a7c87" stroke-width="9"/>
    <path d="M0 24h157M0 47h157M0 70h157M0 93h157" stroke="#a4a8a4" stroke-width="15" stroke-dasharray="16 7"/>
    <path d="M0 24v69" stroke="#dda486" stroke-width="16" stroke-dasharray="15 8"/>
    <ellipse cx="${i ? 77 : 146}" cy="${i ? 47 : 70}" rx="18" ry="15" fill="none" stroke="#ef4a3e" stroke-width="5"/>
  </g>`)}`;

const phoneBack = `
  <rect x="-44" y="-82" width="98" height="180" rx="17" fill="#1c223d" opacity=".4"/>
  <rect x="-49" y="-90" width="98" height="180" rx="17" fill="#364765" stroke="#91b5bf" stroke-width="3"/>
  <path d="M-45-27 45-67v27l-90 40Z" fill="#495d7e"/>
  <rect x="-42" y="-81" width="42" height="43" rx="11" fill="#1d2a43"/>
  <circle cx="-29" cy="-68" r="8" fill="#53869c"/><circle cx="-13" cy="-52" r="8" fill="#53869c"/>
  <circle cx="-12" cy="-69" r="4" fill="#ffda96"/>`;
const inquiry = `
  <path d="M-38-17q0-10 10-10h56q10 0 10 10v25q0 10-10 10h-27l-18 13 1-13h-12q-10 0-10-10Z" fill="#ffe8ba"/>
  <path d="M-16-4h32" stroke="#4b6078" stroke-width="9" stroke-linecap="round" stroke-dasharray=".1 15.9"/>`;
const car = `
  <ellipse cy="55" rx="117" ry="9" fill="#23243c" opacity=".55"/>
  <path fill="#283649" d="M-99 9h34v40q0 10-9 10h-16q-9 0-9-10Zm164 0h34v40q0 10-9 10H74q-9 0-9-10Z"/>
  <rect x="-112" y="-25" width="224" height="22" rx="9" fill="#313851"/>
  <path fill="#78b8bb" d="M-101 30V-5l13-45q4-12 20-12H68q16 0 20 12l13 45v35Z"/>
  <path fill="#214661" d="M-86-7l11-43H75L86-7Z"/>
  <path fill="#59819b" d="M-39-50h23L-50-7h-24Zm38 0h43L9-7h-44Z"/>
  <rect x="-101" y="-6" width="202" height="49" rx="13" fill="#4a838f"/>
  <path d="M-90 9h36m108 0h36" stroke="#fff2ad" stroke-width="12" stroke-linecap="round"/>
  <path d="M-43 9h86" stroke="#283649" stroke-width="10"/>
  <path d="M-25 31h50" stroke="#fbe8b9" stroke-width="15"/>`;
const medal = ribbon => `
  <path d="M-41-90h28L16-3h-27Zm82 0H13L-15-3h26Z" fill="${ribbon}"/>
  <circle cy="31" r="45" fill="#be6e40"/><circle cy="27" r="45" fill="#ffdf7b"/>
  <circle cy="27" r="35" fill="#efa847" stroke="#f8c05c" stroke-width="3"/>
  <path d="M0 0 8 17 27 20 13 33 17 52 0 43-17 52-13 33-27 20-8 17Z" fill="#ffed9f"/>`;
const calculator = `
  <rect x="-48" y="-68" width="111" height="157" rx="12" fill="#47394a" opacity=".38"/>
  <rect x="-54" y="-78" width="108" height="156" rx="12" fill="#273e54"/>
  <rect x="-44" y="-67" width="88" height="36" rx="5" fill="#a5c6ae"/>
  ${repeat(4,i=>`<path d="M-42 ${i*22-12}h64" stroke="#c4d9ca" stroke-width="15" stroke-dasharray="16 6"/>`)}
  <path d="M32-19V19" stroke="#e97355" stroke-width="18" stroke-dasharray="16 6"/>
  <path d="M32 25v37" stroke="#ffcc7b" stroke-width="18"/>`;

export const account = {
  opening: `${gym}${ring}
    <path fill="#fce592" opacity=".32" d="M390 0h67l-29 172H197Z"/>
    <path d="M40 0h200v25H40Zm421 0h149v25H461Z" fill="#374557"/>
    <path d="M47 13h185m239 0h137" stroke="#fff5ce" stroke-width="13" stroke-dasharray="21 5"/>`,
  choice: `${kitchen}${pose(268,99,-9,.94,form)}${pose(432,122,8,.96,foldedForm)}
    ${pose(113,93,71,1,mug)}${pose(539,99,11,.97,pencil)}`,
  branches: [
    `${kitchen}${pose(211,103,-16,1.13,form)}
      <path d="M195 65q16-22 24-2l10-14q5 9 16-2" stroke="#364b67" stroke-width="4" fill="none"/>
      ${pose(316,109,27,.96,pencil)}${pose(463,99,-7,.98,phoneBack)}`,
    `${kitchen}${pose(310,98,6,1.1,form)}
      <path d="M223 89 389 108l-15 98-164-16Z" fill="#deb582" opacity=".35"/>
      <path d="M223 89 389 108" stroke="#bd9d7c" stroke-width="2"/>
      ${pose(125,65,8,.82,mug)}${pose(486,113,-28,.96,pencil)}`,
  ],
  outcomes: [
    `${gym}${ropes}${pose(332,131,174,1.1,glove)}${pose(252,130,195,.98,glove)}
       <path d="M264 69Q259 2 315 33l14 35" fill="none" stroke="#572637" stroke-width="5"/>`,
    `${gym}<path d="M0 86H640V200H0Z" fill="#8f664d"/><path fill="#d59b6d" d="M0 88h640v12H0Z"/>
      ${pose(471,130,-8,.8,book)}${pose(117,110,0,.73,bag)}`,
    `${kitchen}${pose(334,103,-5,1.14,book)}
      ${pose(474,113,33,1,pencil)}${pose(151,86,170,.85,mug)}`,
    `${gym}${ropes}${pose(196,102,-12,1.21,pad)}${pose(425,116,20,1.29,pad)}`,
    `${kitchen}${pose(334,80,13,1.05,form)}${pose(304,103,-2,1,form)}
      ${pose(500,92,-33,.9,mug)}${pose(141,117,164,.83,mug)}`,
  ],
  perspectives: [
    `${road('#544068','#f49d71')}
      <g fill="#eb9b82" opacity=".7"><path d="M145 72l93-9 66 10 69-2-96 10Zm164 18 177-6-47 10Z"/></g>`,
    `${table('#384866','#816571')}${pose(337,83,-17,1.15,phone)}
      ${pose(515,103,27,.83,glove)}${pose(105,90,147,.81,glove)}`,
    `${sky('#253253','#c58a84')}${stars}${skyline}
      <path fill="#26334e" d="M0 137h640v63H0ZM32 0h28v141H32ZM470 0h9v139h-9Z"/>
      ${pose(388,126,0,.89,bag)}${pose(206,133,-66,.75,glove)}`,
    `${road('#6aa7b9','#ffd88d')}<circle cx="392" cy="88" r="19" fill="#fff9d3"/>
      <path fill="none" stroke="#4c6570" stroke-width="2" d="m250 39 7 4 6-5m8 12 6 3 7-6m-71-16 7 5 6-6"/>`,
    `${table('#ad8a67','#f7c982')}${pose(227,83,11,.88,form)}
      ${pose(393,96,0,.99,call)}${pose(548,100,-12,.85,pencil)}`,
  ],
  later: [
    `${gym}<path fill="#40565c" d="m0 142 640-21v79H0Z"/>
      ${pose(198,98,0,1.02,bag)}${pose(451,98,9,1,packingList)}`,
    `${road('#82a7bc','#ffdea4')}
      <g transform="translate(333 0) skewX(-10)"><path fill="#88b2b2" d="M0 0h400v200H0Z"/><path stroke="#52818a" stroke-width="12" d="M0 38h400M195 0v195"/>${ring}
        <path d="M0 0v200" stroke="#ffebc0" stroke-width="6"/></g>
      ${pose(178,123,0,.84,bag)}${pose(474,139,60,.88,glove)}${pose(520,101,41,.83,glove)}`,
    `${sky('#6c86a8','#ffdd8d')}<circle fill="#ffedb7" cx="418" cy="94" r="40"/>${skyline}
      <path fill="#384a62" d="M0 0h94v146h452V0h94v200H0Z"/>
      <path fill="#dfa680" d="M0 133h640v67H0Z"/><path fill="#fecc87" d="M208 133h267l103 67H103Z"/>
      <ellipse cx="268" cy="174" rx="122" ry="14" fill="#b67067"/>
      ${pose(238,122,-5,.98,sneaker)}${pose(292,149,3,1.1,sneaker)}`,
    `${gym}${ropes}${pose(143,103,-24,1.2,pad)}${pose(304,110,19,1.16,pad)}
      ${pose(506,116,-8,1.03,timer)}`,
    `${kitchen}${pose(304,103,-3,.97,calendar)}${pose(68,103,75,.74,mug)}
      ${pose(541,105,22,.95,coloredPencil('#da4638','#fb9867'))}`,
  ],
  game: `${gym}${ropes}${pose(197,108,21,1.22,glove)}
    ${pose(451,108,-21,1.22,'<g transform="scale(-1 1)">'+glove+'</g>')}`,
  result: `${sky('#6e819e','#efb887')}${skyline}
    <path fill="#44465e" d="M0 159h640v41H0Z"/>
    <path fill="#ffe9bb" d="M231 0h229l-42 200H189Z"/>
    <path fill="#bb764c" opacity=".23" d="M249 0h179L196 200Z"/>
    ${pose(100,120,-6,.61,bag)}
    ${pose(281,84,5,.93,medal('#cf4c41'))}${pose(387,87,7,.93,medal('#407698'))}
    ${pose(527,115,2,.86,sneaker)}${pose(550,145,-4,.9,sneaker)}
    <path stroke="#fff5d9" stroke-width="5" d="M231 0l-42 200M460 0l-42 200"/>`,
  answer: [
    `${gym}${ropes}${pose(246,105,-13,.94,phoneBack)}
      ${pose(362,55,3,.98,inquiry)}${pose(483,86,-6,1.13,inquiry)}${pose(377,141,-2,.9,inquiry)}`,
    `${road('#515979','#eda372')}${pose(323,118,0,1.17,car)}
      <path d="M225 139 130 200h91l40-61Zm195 0 94 61h-91l-39-61Z" fill="#ffecac" opacity=".34"/>`,
    `${table('#386370','#80b3ad')}${pose(150,84,6,1.28,medal('#e64a3f'))}
      ${pose(490,84,-6,1.28,medal('#3b587c'))}${pose(320,98,-4,.93,form)}`,
    `${sky('#f1b58f','#ffe3aa')}${skyline}${ring}
      <path fill="#ffec9e" d="M182 0h58l294 200H339Z" opacity=".25"/>
      ${pose(212,118,60,1.13,glove)}${pose(430,103,-42,1.08,pad)}`,
    `${kitchen}${pose(177,94,-14,.92,form)}${pose(271,104,7,.91,form)}
      ${pose(368,104,11,.86,pencil)}${pose(476,96,-5,1.07,calculator)}`,
  ],
};
