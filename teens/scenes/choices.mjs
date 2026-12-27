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
const phone = `
  <rect x="-45" y="-81" width="99" height="180" rx="16" fill="#171b37" opacity=".28"/>
  <rect x="-49" y="-90" width="98" height="180" rx="15" fill="#182440" stroke="#96b1cc" stroke-width="3"/>
  <rect x="-42" y="-83" width="84" height="162" rx="10" fill="#92e5de"/>
  <path stroke="#243651" stroke-width="6" stroke-linecap="round" d="M-9-78H9"/>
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
const ticket = `
  <path fill="#fef2c1" d="M-106-45H98v37a9 9 0 0 0 0 18v35h-204V8a9 9 0 0 0 0-18Z"/>
  <rect x="-96" y="-35" height="70" width="137" rx="4" fill="#414d93"/>
  <path fill="#98b6dc" d="M-91 27a42 42 0 0 1 84 0Z"/>
  <path d="M-91 27q42-61 84 0M-73 27q10-80 49 0M-91 27H29" fill="none" stroke="#fefaeb" stroke-width="2"/>
  ${pose(-8,-8,0,.64,glint)}
  <path d="M55-43v85" stroke="#906c6e" stroke-dasharray="5 4" stroke-width="2"/>
  <circle cx="75" cy="-20" r="10" fill="#eaa762"/>
  <path stroke="#495582" stroke-width="13" stroke-dasharray="2 2 5 4" d="M75-4v39"/>`;
const bench = `<path fill="#253158" d="M-145-15h290v18h-290Zm20 15h13v51h-13Zm230 0h13v51h-13Z"/>
  <path fill="#d39572" d="M-145-15h290l-15-15h-260Z"/><path fill="#5676a1" d="M-145-53h285v11h-285Zm0-19h285v11h-285Z"/>
  <path stroke="#33345a" stroke-width="6" d="M-113-76v57M113-76v57"/>`;
const counter = `<path fill="#51598c" d="M0 104h269v96H0Z"/><path fill="#fae1ad" d="M0 98h276v9H0Z"/>
  <path fill="#364775" d="M0 109h267v12H0Z"/><path fill="#172740" d="M54 90h79v6H54ZM85 67h12v28H85Z"/>
  <rect x="37" y="25" width="113" height="60" rx="5" fill="#263551"/><circle cx="96" cy="55" r="4" fill="#7e91b9"/>
  ${pose(207,68,0,.47,podium)}`;
const call = `
  <rect x="-44" y="-82" width="88" height="168" rx="12" fill="#19274b" stroke="#b8e6dc" stroke-width="3"/>
  <rect x="-38" y="-74" width="76" height="152" rx="10" fill="#526abc"/>
  <circle cy="-17" r="26" fill="#233765"/>${pose(0,-17,0,.8,glint)}
  <circle cx="-17" cy="48" r="13" fill="#ff8864"/><circle cx="17" cy="48" r="13" fill="#96ead5"/>
  <path d="M-26 49q9-9 18 0M11 44q3 10 13 9" stroke="#fff" stroke-linecap="round" stroke-width="4" fill="none"/>`;
const pair = `${pose(272,86,-8,1.08,seat)}${pose(403,86,6,1.08,seat)}`;
const starTicket = `<path fill="#ffd06e" d="M0-45 14-16 45-14 21 10 28 42 0 27-28 42-21 10-45-14-14-16Z" stroke="#fff8e0" stroke-width="6"/>
  <path fill="#fff4c9" d="M-31-10-12-11-1-31-6-5Z"/>`;
export const login = {
  opening: `${dome(368,53)}
    <path d="M242 0h155l-79 115Z" fill="#a2e9ff" opacity=".12"/>
    ${pose(320,135,0,.86,podium)}${row(15,175,1.1,7)}`,
  choice: `${table('#707d9e','#313760')}${pose(172,97,-14,1.22,ticket)}
    ${pose(200,127,1,1.15,ticket)}${pose(433,96,11,.99,phone)}`,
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
      ${pose(464,109,27,.8,call)}`,
    `${lobby}${counter}<path fill="#d89c75" d="M188 138h452v62H126Z"/>
      ${pose(375,166,0,1,'<g transform="scale(1 .38)">'+pose(0,0,79,1.13,call)+'</g>')}`,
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
  later: `${table('#6f82ac','#353661')}${pose(229,101,-11,1.37,starTicket)}${pose(395,101,12,1.37,starTicket)}`,
  game: `${sky('#142354','#368eab')}${stars}
    <g stroke="#d3edff" stroke-width="2" fill="none"><path d="M28 64 166 119 300 60 453 108 568 28"/><path stroke-dasharray="5 8" d="M300 60 222 170M300 60 397 186"/></g>
    ${pose(166,119,0,.82,glint)}${pose(300,60,0,1.64,glint)}${pose(453,108,0,.86,glint)}`,
  answer: `${sky('#192756','#cc858d')}${stars}${skyline}
    <path fill="#484d83" d="M177 169a143 143 0 0 1 286 0Z"/>
    <path d="M189 169a131 131 0 0 1 262 0M243 169q0-136 77-136t77 136" fill="none" stroke="#7789b5" stroke-width="4"/>
    <path d="M110 151h420v49H110Z" fill="#22274d"/><path d="M123 171h396" stroke="#ffd894" stroke-width="14" stroke-dasharray="21 9"/>
    ${pose(457,45,0,.88,glint)}${pose(499,32,0,.46,glint)}`,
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
const pencil = `
  <path fill="#283953" d="M-7-94H7V62L0 90-7 62Z"/>
  <path d="M0 62v18" stroke="#ffd6a3" stroke-width="6"/>
  <path d="M-7-64h14M-7-82h14" stroke="#c5eef0" stroke-width="4"/>
  <path d="M-4-55V55" stroke="#7ba1ae" stroke-width="2"/>`;
const form = `
  <path d="M-67-80H80v181H-67Z" fill="#4f3040" opacity=".3"/>
  <path d="M-75-89H72V92H-75Z" fill="#fff4da"/>
  <path d="M-61-68H60" stroke-width="9" stroke="#4c8394"/>
  <path d="M-62-44H59V66H-62ZM-62-17H59M-62 11H59M-62 38H59M-23-44V65" stroke="#aba9aa" stroke-width="2" fill="none"/>
  <path stroke="#8697a0" stroke-width="5" d="M-56-31h23m-23 28h17m-17 28h26m-26 27h20"/>`;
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
export const account = {
  opening: `${gym}${ring}
    <path fill="#fce592" opacity=".32" d="M390 0h67l-29 172H197Z"/>
    <path d="M40 0h200v25H40Zm421 0h149v25H461Z" fill="#374557"/>
    <path d="M47 13h185m239 0h137" stroke="#fff5ce" stroke-width="13" stroke-dasharray="21 5"/>`,
  choice: `${kitchen}${pose(290,92,-10,.95,form)}${pose(439,99,5,.93,form)}
    ${pose(113,93,71,1,mug)}${pose(539,99,11,.97,pencil)}`,
  branches: [
    `${kitchen}${pose(211,103,-16,1.13,form)}
      <path d="M195 65q16-22 24-2l10-14q5 9 16-2" stroke="#364b67" stroke-width="4" fill="none"/>
      ${pose(316,109,27,.96,pencil)}${pose(463,103,-7,.98,phone)}`,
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
  later: `${gym}<path fill="#40565c" d="m0 142 640-21v79H0Z"/>
    ${pose(267,97,0,1.05,bag)}${pose(453,145,63,.77,glove)}`,
  game: `${gym}${ropes}${pose(197,108,21,1.22,glove)}
    ${pose(451,108,-21,1.22,'<g transform="scale(-1 1)">'+glove+'</g>')}`,
  answer: `${sky('#f1b58f','#ffe3aa')}${skyline}
    <path fill="#ffec9e" d="M182 0h58l294 200H339Z" opacity=".25"/>
    ${ring}${pose(162,150,-75,.67,glove)}${pose(235,164,68,.58,glove)}`,
};
