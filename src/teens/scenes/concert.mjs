// The view from the stage and the view from the audience share a yellow light.
const place = (x, y, item, scale = 1, angle = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">${item}</g>`;
const repeat = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');
const wash = (a, b, c) => `
  <defs>
    <linearGradient id="sky" x2="0" y2="1">
      <stop stop-color="${a}"/><stop offset=".65" stop-color="${b}"/><stop offset="1" stop-color="${c}"/>
    </linearGradient>
  </defs>
  <path fill="url(#sky)" d="M0 0h640v200H0z"/>`;
const shades = {
  day: ['#76b5d0', '#fbe5b9', '#ffc983'],
  gold: ['#a98bb0', '#ffb18a', '#fff4c3'],
  dusk: ['#5a5188', '#d98398', '#ffd190'],
  night: ['#22264a', '#564785', '#db82a3'],
};

function city(time, reverse = false) {
  return `${wash(...shades[time])}
    <g transform="${reverse ? 'translate(640) scale(-1 1)' : ''}">
      <circle cx="468" cy="65" r="38" fill="#fee3b0" opacity=".2"/>
      <circle cx="468" cy="65" r="21" fill="#fff3ca"/>
      <path fill="#fff2d1" opacity=".68" d="m6 42 89-9 31 4 58-5 57 5-100 7Zm312 35 57-6 14 2 53-3 96 6-59 1-29 4Z"/>
      <path fill="#7a719b" d="M0 97h63V82h42v20h38V86h75v19h70V78h23v-9h30v9h10v36h75V84h56v14h21V72h79v28h58v100H0Z"/>
      <path fill="#484568" d="M0 121h45v-19h85v28h51v-29h83v20h68v-18h64v16h47v-14h94v24h17V93h86v107H0Z"/>
      <path stroke="#ffd293" stroke-width="6" stroke-dasharray="8 5 7 22 9 6" d="M52 114h73m62 0h72m80 0h53m56 2h84m28-11h79M5 141h620"/>
      <path fill="#393552" d="M110 7h6l5 145h-14zm-26 18h59v5H84zM402 45h6v99h-6zm-12 9h35v4h-35Z"/>
      <path stroke="#393552" stroke-width="1.8" fill="none" d="M-7 42q76-2 101-15 120 78 310 28 132 27 260-27M-10 54q75-4 146-27 105 69 280 28 106 41 238-18"/>
    </g>`;
}

const handset = `
  <rect x="-39" y="-73" width="87" height="159" rx="13" fill="#262247" opacity=".37"/>
  <rect x="-44" y="-80" width="88" height="160" rx="12" fill="#282645"/>
  <rect x="-39" y="-75" width="78" height="148" rx="8" fill="#a4d9dc"/>
  <path fill="#e0f3e4" d="M-39-52h78v120h-78Z"/>
  <path stroke="#282645" stroke-width="6" stroke-linecap="round" d="M-8-71H8"/>`;
const phone = `${handset}
  <g fill="#56a6a0"><rect x="-29" y="-41" width="44" height="20" rx="7"/><rect x="-29" y="17" width="34" height="18" rx="7"/></g>
  <rect x="-15" y="-12" width="44" height="20" rx="7" fill="#b199d0"/>
  <path d="M-29 53h58" stroke="#c2ced1" stroke-width="8" stroke-linecap="round"/>`;
const pen = `
  <path stroke="#e5a473" stroke-width="10" d="m49-34 20 92"/>
  <path stroke="#51537c" stroke-width="9" d="m46-36 20 92"/>
  <path fill="#243452" d="m42-36 1-17 8 15Z"/>`;
const notebook = `
  <path fill="#2c354e" opacity=".27" d="M-105-55H118V72H-105Z"/>
  <path fill="#357576" d="M-112-63H112V65H-112Z"/>
  <path fill="#fff4d3" d="M-106-58Q-61-65 0-54q42-11 106-4V59Q43 53 0 62q-44-10-106-3Z"/>
  <path fill="#f3cb9a" d="M0-54 11-55 0 62Z"/>
  <path fill="none" stroke-width="2" stroke="#dfbda1" d="${repeat(6, i => `M-96 ${i*15-36}h83m26 0h80`)}"/>
  <path fill="none" stroke="#646185" stroke-width="4" d="M-94-36h63M-94-21h24m6 0h37M-94-6h39m5 0h14m-58 15h48"/>
  <path fill="#e06963" d="M69-59h14v33l-7-6-7 6Z"/>`;
const book = notebook + pen;
const ticket = `
  <path fill="#402849" opacity=".28" d="M-72-34H86V48H-72Z"/>
  <path fill="#fff2c3" d="M-78-39H78V-8a8 8 0 0 0 0 16v31H-78V8a8 8 0 0 0 0-16Z"/>
  <path fill="#c66283" d="M-78-39H78V-21H-78Z"/>
  <path d="M33-39v78" stroke="#734f72" stroke-width="2.5" stroke-dasharray="5 4"/>
  <path stroke="#66527e" stroke-width="5" d="M-59-6H14M-59 7h49M-59 20h34"/>
  <path fill="#e69070" d="m55-8 4 9 9 1-7 6 2 10-8-5-9 5 2-10-7-6 10-1Z"/>`;
// Yu keeps the money for her school trip in an envelope. Natsu's aquarium
// voucher falls from a card slot in her wallet, beside the three notes.
const bills = repeat(3, i=>place(-9 + i*6,-24 + i*11,`
  <rect x="-77" y="-38" width="154" height="77" fill="#c8cdda" stroke="#979bbc" stroke-width="3"/>
  <ellipse cx="37" rx="21" ry="26" fill="#8c94b7"/>
  <path stroke="#8489aa" stroke-width="7" d="M-66-26h52M-66 24h38"/>`,1, i*4-3));
const envelope = `
  <path fill="#392a4d" opacity=".25" d="M-88-29H98V74H-88Z"/>
  <path fill="#c17d69" d="M-94-32 0-90 94-32V66H-94Z"/>
  ${bills}
  <path fill="#f1b577" d="M-94-32 0 0l94-32v98H-94Z"/>
  <path fill="#ffda97" d="M-94 66 0 5l94 61Z"/>`;
const wallet = `
  <rect x="-106" y="-51" width="225" height="131" rx="15" fill="#392a4d" opacity=".4"/>
  <rect x="-112" y="-59" width="225" height="131" rx="15" fill="#52243e"/>
  <rect x="-107" y="-52" width="215" height="119" rx="10" fill="#b4556b"/>
  <path d="M-96-44H97V55H-96Z" fill="none" stroke="#f6b78b" stroke-width="2" stroke-dasharray="5 5"/>
  <path d="M0-58V72" stroke="#773951" stroke-width="8"/>
  <rect x="-90" y="-29" width="75" height="57" rx="6" fill="#ffc377"/>
  <path d="M-90-17h75" stroke="#764264" stroke-width="8"/>
  <path d="M-98-4h90v58h-90ZM10 20h88v34H10Z" fill="#8c405b"/>
  <path d="M-98-4h90m-90 26h90M10 20h88" stroke="#ed977f" stroke-width="4"/>
  <path d="M84-15h39v32H84a16 16 0 0 1 0-32" fill="#803752"/>
  <circle cx="85" cy="1" r="8" fill="#ffdc86"/>`;

// The stage snapshot in Yu's concert notebook is separate from the two-shot
// prints Mina buys. Only the April 5 print has a folded corner and a note.
const stageSnapshot = `
  <rect x="-40" y="-55" width="93" height="126" rx="3" fill="#3b315c" opacity=".34"/>
  <rect x="-46" y="-62" width="92" height="124" rx="3" fill="#fff9e6"/>
  <path fill="#755088" d="M-39-55H39V36H-39Z"/>
  <path fill="#f2a3b3" d="M-28-55h12L28 36H-39V-4ZM18-55h12l9 52v39h-62Z" opacity=".72"/>
  <path fill="#492e69" d="m-39 16 20-4 18 8 17-12 23 6v22h-78Z"/>
  <path stroke="#ffeeb5" stroke-width="5" stroke-linecap="round" d="m-10 27-4-23m26 18 7-27"/>
  <path fill="#e3747e" d="M19 45c-6-10-19 1 0 11 19-10 5-21 0-11Z"/>`;
const head = (ren, smile) => `
  <path fill="${ren?'#432e55':'#664051'}" d="M-17-1q0-20 17-20T17-1v17h-34Z"/>
  <circle cy="1" r="14" fill="#ffdbaf"/>
  <path fill="${ren?'#432e55':'#664051'}" d="M-16 0q1-18 16-18T16 0Q7-3 6-11L3-4-6-5l1-5q-4 8-11 10Z"/>
  <path d="${smile?'M-9 3q3-5 6 0m6 0q3-5 6 0':'M-6 1v2m12-2v2'}M-3 8q3 3 6 0" stroke="#51334c" stroke-width="2.2" fill="none" stroke-linecap="round"/>
  ${ren?'<path fill="#ffe16f" d="M-11-19l2 5h5l-4 3 2 5-5-3-5 3 2-5-4-3h5Z"/>':''}`;
const congrats = `
  <path fill="#dac5af" d="M-46-38l24 1-2-25Z"/>
  <path fill="#ffedc4" d="M-46-40h22v-22Z"/>
  <path d="M-39 44l8 1m5-2 4 2m-17 3 16 2m7-5 6-2m6-1 4 2m-39 12q5-8 8-2t10-3q0 9 12-2l7 4q4-9 7-4t9-2m6-5-3 8m-1 5v.1" stroke="#9d4263" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
const natsuHead = `
  <circle cx="5" cy="-24" r="9" fill="#343451"/>
  <path d="M-2-19q6-4 13 0" fill="none" stroke="#75e1cd" stroke-width="4" stroke-linecap="round"/>
  <circle cy="-2" r="17" fill="#343451"/>
  <circle cy="1" r="14" fill="#ffdbaf"/>
  <path fill="#343451" d="M-15 2q-3-19 15-19t15 18Q6-2 3-11Q-3-2-15 2Z"/>
  <path d="M-9 3q3-5 6 0m6 0q3-5 6 0M-3 8q3 3 6 0" stroke="#51334c" stroke-width="2.2" fill="none" stroke-linecap="round"/>`;
function twoShot(tilt, pose, { folded = false, natsu = false } = {}) {
  return `
    <rect x="-42" y="-57" width="93" height="125" rx="3" fill="#3b315c" opacity=".34"/>
    <path fill="#fff9e6" d="M-46 62V${folded?'-40L-24-62':'-62'}H46V62Z"/>
    <path fill="#e9989b" d="M-39-55H39V36H-39Z"/>
    <path fill="#775491" d="M-39-55H39L-39-4Z"/>
    <path d="M4-51v8m-4-4h8M26-34v8m-4-4h8" stroke="#ffe295" stroke-width="3"/>
    ${place(-18,-8,head(true,tilt>=0),1,tilt)}
    ${place(18,-8,natsu?natsuHead:head(false,tilt<=0),1,-tilt)}
    <path fill="#fff0af" d="M-39 36V24q1-12 21-12T2 36Z"/>
    <path fill="${natsu?'#ac345e':'#3a697d'}" d="M0 36q0-24 18-24t21 12v12Z"/>
    <path fill="#ce4662" d="M-27 13l9 5 9-5v12l-9-4-9 4Z"/>
    ${pose}
    ${folded?congrats:''}
    <path fill="#e15c78" d="M31 45c-6-10-19 1 0 11 19-10 5-21 0-11Z"/>`;
}
const aprilPrint = twoShot(7,'<path fill="#fff8d3" d="M5 1l3 8 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1Z"/>',{folded:true});
const natsuPrint = twoShot(8,'<path fill="#fff9e6" d="M8 14q10-4 21 0l-5 9-6-6-6 6Z"/>',{natsu:true});
const prints = [
  twoShot(12,'<path fill="#f45473" stroke="#fff6cd" stroke-width="2.5" d="M0 13C-11-3-25 17 0 31 25 17 11-3 0 13Z"/>'),
  twoShot(-6,'<path d="M17 11l6 13 8-13m-8 13v9" fill="none" stroke="#ffdbaf" stroke-width="6" stroke-linecap="round"/>'),
  twoShot(0,'<path fill="#ffe068" d="M0-54l3 7h8l-7 5 3 8-7-5-7 5 3-8-7-5h8Z"/>'),
];
const minaCase = `
  <rect x="-54" y="-93" width="108" height="186" rx="16" fill="#ffda9c" stroke="#55365c" stroke-width="4"/>
  <rect x="-46" y="-85" width="50" height="25" rx="12" fill="#573c5e"/>
  <circle cx="-34" cy="-73" r="8" fill="#222449"/><circle cx="-9" cy="-73" r="8" fill="#222449"/>
  <circle cx="13" cy="-73" r="5" fill="#fff5d5"/>
  ${place(0,13,aprilPrint,.97,-3)}`;
const pointCard = (stamps, color) => `
  <rect x="-90" y="-48" width="192" height="115" rx="10" fill="#392d55" opacity=".36"/>
  <rect x="-96" y="-57" width="192" height="114" rx="10" fill="#fff0d2"/>
  <path fill="${color}" d="M-96-48q0-9 10-9H86q10 0 10 9v15H-96Z"/>
  ${repeat(10,i=>place(i%5*34-68,(i<5?-7:30),`
    <circle r="13" fill="${i<stamps?'#e88283':'#ffe9c0'}" stroke="#e3998d" stroke-width="2"/>
    ${i<stamps?'<path fill="#fff4b3" d="m0-10 3 7 7 1-6 5 2 7-6-4-6 4 2-7-6-5 7-1Z"/>':''}`))}`;
const card = pointCard(7, '#a64e77');
const pass = `
  <path fill="#2f355d" opacity=".37" d="M-84-43H97V55H-84Z"/>
  <path fill="#74cfce" d="M-90-49H90V49H-90Z"/>
  <path fill="#478bb1" d="M-90 9Q-29-29 25 4T90 2v47H-90Z"/>
  <path fill="#275483" d="M-90 29Q-40 18 10 30t80-11v30H-90Z"/>
  <path fill="#ffe2a7" d="M-68-4q29-29 63-1L14-23V9L-6 1q-34 24-62-5Z"/>
  <circle fill="#294162" cx="-53" cy="-6" r="3"/>
  <path d="M37-48v96" stroke="#cceada" stroke-width="3" stroke-dasharray="4 4"/>
  <path fill="none" stroke="#e9ffe7" stroke-width="3" d="M-55-23a5 5 0 1 1 0-1m11-14a3 3 0 1 1 0-1"/>
  <path d="M48-26h29m-29 12h19" stroke="#ecffe1" stroke-width="6"/>`;
const baton = `
  <path stroke="#f7ab6a" stroke-width="44" opacity=".25" stroke-linecap="round" d="M0-67V22"/>
  <rect x="-13" y="-82" width="26" height="112" rx="10" fill="#ffce5d"/>
  <rect x="-10" y="-79" width="20" height="105" rx="8" fill="#fff7b4"/>
  <path fill="#594367" d="M-15 21h30v15h-4v48h-22V36h-4Z"/>
  <path stroke="#ffdf8e" stroke-width="5" d="M-11 40H11"/>
  <circle cy="54" r="4" fill="#eea581"/>`;
const mic = `
  <path d="M0 1v132" stroke="#20203c" stroke-width="7"/>
  <g transform="rotate(65)">
    <path fill="#2f254b" d="M-19-33h38L12 57h-24Z"/>
    <circle cy="-36" r="26" fill="#614b7d"/>
    <path fill="#c9afd4" d="M-25-32A26 26 0 0 1 13-59L-5-49Z"/>
    <path stroke="#27203c" stroke-width="6" d="M-26-36H26M-8 57H8"/>
    <path stroke="#f7bc7d" stroke-width="5" d="M-17-5H17"/>
  </g>`;

function classroom(time, props) {
  return `${city(time)}
    <path fill="#544d70" d="M0 0h99v143H0zm245 0h12v143h-12zm176 0h11v143h-11zm183 0h36v143h-36zM98 92h514v9H98Z"/>
    <path fill="#335963" d="M0 0h72v102H0Z"/>
    <path fill="#fceac1" d="M99 0h4v98h-4zM257 0h3v98h-3zm174 0h3v98h-3Z"/>
    <path fill="#fff7cb" opacity=".27" d="M104 0h72l-34 91h-38zm187 0h40l-38 91h-33zm237 0h30l-41 91h-30Z"/>
    <path fill="#514461" d="M0 100h640v100H0Z"/>
    <path fill="#e19a73" d="m0 123 640-19v96H0Z"/>
    <path fill="#ffc47f" d="m80 122 158-5-122 83H0v-27Zm177-6 151-5-90 89H141Zm181-6 170-5-45 95H357Z"/>
    <path fill="#fede9d" d="M0 122 640 103v3L0 126Z"/>
    ${props}`;
}
function counter(props, warm = false) {
  return `${warm ? wash('#b96b81','#eba679','#fcd19a') : wash('#4b3f77','#926497','#d89aa5')}
    <path fill="#fff0b9" opacity=".24" d="M0 0h178L73 200H0Zm241 0h45L208 200H121Zm155 0h205l-48 200H281Z"/>
    <path stroke="#482a4a" opacity=".23" stroke-width="2" d="M50 200 160 0M297 200 360 0M557 200 583 0"/>
    <path fill="#453358" opacity=".32" d="M0 170 640 125v75H0Z"/>
    ${props}`;
}
function windowSeat(time, props) {
  return `${city(time, true)}
    <path d="M0 0H74V200H0ZM401 0h19v146h-19zm186 0h53v200h-53ZM0 111h640v89H0Z" fill="#2d2b50"/>
    <path d="M0 119h640v9H0Z" fill="#a494af"/>
    <path d="m74 0 59 0-37 110H74Zm197 0h69l-53 110h-68Zm203 0h18l-41 110h-24Z" fill="#ffefc7" opacity=".18"/>
    <path d="M0 145q0-13 12-13h616q12 0 12 13v55H0Z" fill="#755b87"/>
    <path d="M0 146h640M0 178h640" fill="none" stroke="#9c7898" stroke-width="4"/>
    <path d="M0 147h640M0 180h640" fill="none" stroke="#35264f" stroke-width="3"/>
    ${props}`;
}
function stage(shade, props, wing = '') {
  return `${shade === 'rose' ? wash('#3d2f68','#dc82ac','#ffe499') : wash('#292c63','#7f6bc7','#f0b6df')}
    <path fill="#231e44" d="M0 0h640v18H0zm0 0h37v200H0zm603 0h37v200h-37Z"/>
    <g fill="#fff7c3" opacity=".25">
      <path d="M82 15h19l130 158H67Zm241 0h15l68 158H211Zm200 0h19l11 158H369Z"/>
      <path d="M192 15h20l149 158H207Zm235 0h19l-13 158H307Z"/>
    </g>
    <path stroke="#fff6d3" stroke-width="9" stroke-linecap="round" stroke-dasharray="18 41" d="M81 17H569"/>
    <path stroke="#ffdfb1" stroke-width="5" d="m49 40 10 6m93 74-7 9m82-39 7-6m-35-35 6 7m185 39-7 10m51-51 5 8m100 48 9-6m-222 39-4 7m-32-96 6-8m184 78 9 3m-378-15 7 4"/>
    <path fill="#302540" d="M0 155h640v45H0Z"/>
    <path fill="#936395" d="M38 155h566l36 45H0Z"/>
    <path fill="#ffc194" d="m187 156 139 2 54 42H73Zm283 0h47l74 44h-49Z" opacity=".6"/>
    <g fill="#2e2648"><path d="m65 176 17-32h83l18 32zm385 0 17-32h83l18 32Z"/><path fill="#564061" d="M82 144h83l4 8H78Zm385 0h83l4 8h-91Z"/></g>
    ${wing === 'right' ? '<path fill="#221d40" d="M640 0H421q84 120 62 200h157Z"/><path fill="#463063" d="M468 0h55l-6 119Zm77 0h53v200h-25Z"/>' : ''}
    ${wing === 'left' ? '<path fill="#211f41" d="M0 0h164l-41 103 92 97H0Z"/><path fill="#532f61" d="M43 0h36l28 103Zm49 112 73 88h-53Z"/>' : ''}
    ${props}`;
}

function lobby(props, reverse = false) {
  return `${wash('#32214d','#894872','#f6a277')}
    <g transform="${reverse ? 'translate(640) scale(-1 1)' : ''}">
      <path fill="#332345" d="M0 0h162v143H0Zm264 0h268v151H264Z"/>
      <path fill="#f7b793" d="M9 10h142v105H9Z"/>
      <path fill="#986292" d="m9 14 142 19v82H9Z"/>
      <path fill="#ffebaa" opacity=".65" d="M33 9h23l59 99H17ZM101 9h16l34 75v24H84Z"/>
      <path fill="#9b5888" d="M288 42h194v84H288Z"/>
      <path fill="#eda69b" d="M298 53h175v47H298Z"/>
      <path fill="#623d6c" d="M275 0h232l-12 46H261Z"/>
      <path stroke="#ffedbf" stroke-linecap="round" stroke-width="9" stroke-dasharray="2 22" d="M290 28H490"/>
      <path fill="#402448" d="M211 92h344v57H211z"/>
      <path fill="#c3788b" d="M207 90h354v7H207zm18 15h310v32H225Z"/>
      <path fill="#91547a" d="M0 135h640v65H0Z"/>
      <path fill="#eeaa95" d="M0 135h128l-28 65H0Zm182 0h21l-9 65h-48Zm91 0h181l80 65H263Z"/>
      <path d="M0 179h640" stroke="#664d79" stroke-width="3"/>
      <path stroke="#382444" stroke-width="7" d="M98 85v95m235-76v81m188-111v76"/>
      <path stroke="#382444" stroke-width="13" stroke-linecap="round" d="M77 184h42m191 4h46m142-34h43"/>
      <path d="M98 96q127 64 235 19 111 28 188-30" stroke="#59264b" stroke-width="9" fill="none"/>
      <path fill="#ffca97" d="M88 85a10 10 0 1 0 20 0 10 10 0 1 0-20 0M323 104a10 10 0 1 0 20 0 10 10 0 1 0-20 0M511 74a10 10 0 1 0 20 0 10 10 0 1 0-20 0"/>
    </g>
    ${props}`;
}

const aquarium = `
  ${wash('#172655','#176f95','#80e3d3')}
  <path fill="#aeecdd" d="m56 0 37 0 214 200H158Zm65 0h30l205 200h-39Zm430 0h14L418 200h-52Zm35 0h54v17l-97 183h-94Z" opacity=".2"/>
  ${repeat(9, i=>place(58 + i*65, 48+(i*35)%100, `
    <path fill="#b1e5d4" d="M-30 0q16-20 48-4l12-9v26L18 4Q-14 20-30 0Z"/>
    <circle cx="-18" cy="-2" r="2" fill="#29456a"/>`, .65 + (i%3)*.21, i%2 ? 5 : -10))}
  <path fill="#162b50" d="M0 200v-48l58 11q10-51 41-70l-13 66 24-25-5 34 41 21h206l53-18 10-19 24 10 32-3-19-44q31 15 36 37l12-29 4 42 19 8 27-3 31-27-7-37q28 23 26 47l50-3v50Z"/>`;
const earphones = `
  <path d="M-120 65q64 18 101-22t-14-39Q-105 3-76-22t82 39q37 54 46 12T39-32" fill="none" stroke="#f7e1cc" stroke-width="5" stroke-linecap="round"/>
  <path fill="#fff6d8" d="M-81-29q4-20 22-20l17 13q8 15-11 20l-13-5-12 10Zm96-20q5-14 22-7t9 23l-11 8-10-8-12-2Z"/>`;
const concertHall = `
  ${city('dusk')}
  <path fill="#6c4064" d="M180 0h287v185H180Z"/>
  <path fill="#332449" d="M202 67h240v108H202Z"/>
  <path fill="#9f6895" d="M220 85h96v81h-96zm106 0h96v81h-96Z"/>
  <path fill="#382348" d="M138 5h363v72H138Z"/>
  <path fill="#f7bf94" d="M149 16h341v50H149Z"/>
  <path d="M165 40h302" stroke="#ffefa1" stroke-linecap="round" stroke-width="17" stroke-dasharray="1 29"/>
  <path fill="#4c345a" d="M0 171h640v29H0Z"/>
  <path fill="#d19388" d="M178 166h291l53 34H111Z"/>
  <path stroke="#534067" stroke-width="5" d="M156 179h343m-366 13h385"/>`;

const hoodie = `
  <path fill="#39344b" opacity=".35" d="m-54-36 43-15h33l42 15 19 74-31 13-4-25v50H-38V25l-4 26-31-13Z"/>
  <path fill="#497b9c" d="m-56-44 38-14h36l38 14 17 75-24 8-8-37v66H-41V2l-8 37-24-8Z"/>
  <path fill="#76afb9" d="M-34-45q1-34 34-34t34 34L0-24Z"/>
  <path fill="#2b4865" d="M-24-48q21-27 48 0L0-27Z"/>
  <path fill="#659fae" d="M-29 47l10-28h38l10 28Z"/>
  <path d="M-9-33v31M9-33V3" stroke="#faf0ce" stroke-width="3"/>
  <path d="M-41 59h82" stroke="#394b6f" stroke-width="8"/>`;
const shop = `${phone}
  <rect x="-39" y="-52" width="78" height="109" fill="#fff4d3"/>
  ${place(0,-9,hoodie,.45)}
  <circle cx="-17" cy="39" r="6" fill="#497b9c"/>
  <circle cy="39" r="6" fill="#df8b93"/>
  <circle cx="17" cy="39" r="6" fill="#659fae"/>`;
const gates = `
  ${city('night')}
  <path fill="#282447" d="M0 0h640v29H0ZM55 0h22v137H55ZM563 0h22v137h-22Z"/>
  <path d="M55 31h110m30 0h205m30 0h102" stroke="#ffebaf" stroke-width="5"/>
  <path fill="#796787" d="M0 126h640v74H0Z"/>
  <path fill="#f3b685" d="M290 126h60l30 74H260Z"/>
  ${repeat(4, i=>place([12,159,415,562][i],81,`
    <path fill="#241f44" d="M0 13Q0 0 12 0h54l17 10v88L0 112Z"/>
    <path fill="#847e9f" d="M0 13Q0 0 12 0h54l17 10-54 23Z"/>
    <path fill="#475076" d="M0 13l29 18v81L0 98Z"/>
    <ellipse cx="35" cy="13" rx="17" ry="7" fill="#6bd4c3"/><ellipse cx="35" cy="13" rx="11" ry="4" fill="#433c66"/>
    <path fill="#78f0d0" d="m47 53 11-13 11 9-6 2v9l-10 2v-10Z"/>`))}`;
const sunsetRoad = `
  ${city('gold')}
  <path fill="#70627c" d="M0 117h640v83H0Z"/>
  <path fill="#ffbf90" d="m278 117 120 0 208 83H16Z"/>
  <path fill="#ffeed1" d="m312 117 16 0-72 83H151Zm45 0h8l95 83h-61Z"/>
  <path fill="#423653" d="M0 0h89v137l-89 26Zm523 0h117v193l-117-58Z"/>
  <path fill="none" stroke="#4b3751" stroke-width="6" d="M475 95l-22 27v19m-9-30 112 77m-76-56v26m49 3v39"/>
  <path fill="none" stroke="#514260" stroke-width="4" d="M0 157l190-52v29m-35-20v35m-48-22v34m-67-14v40"/>
  <path fill="#ffc090" d="M0 63h68v5H0ZM523 0h5v131h-5Z"/>`;

// A week later, details from the concert turn up in school and at home.
const camera = `
  <path d="M-54-24h22l12-14h35l11 14h28v61H-54Z" fill="#322d4d"/>
  <path d="M-51-17H51V1H-51Z" fill="#887896"/>
  <path d="M-45-26h13m62 17h12" stroke="#ffe6ac" stroke-width="6"/>
  <circle cy="4" r="25" fill="#a8bfd2"/><circle cy="4" r="20" fill="#222749"/>
  <circle cy="4" r="12" fill="#50628c"/><circle cx="-6" cy="-3" r="5" fill="#a3e6dc"/>`;
const rates = `
  <path fill="#3c284d" opacity=".3" d="M-114-67h249V88h-249Z"/>
  <path fill="#fff5d6" d="M-125-76h250V76h-250Z"/>
  <path fill="#744e83" d="M-125-76h250v38h-250Z"/>
  <path stroke="#fff0c0" stroke-width="6" d="M-102-56h49m12 0h67"/>
  ${repeat(3, i=>place(0,i*33-16, `
    <rect x="-113" y="-14" width="226" height="28" rx="4" fill="${i===0?'#f4c79a':'#efe0c7'}"/>
    <path stroke="#846282" stroke-width="5" d="M-104 0h${64-i*12}M47 0h13m7 0h34"/>
    <circle cx="30" r="10" fill="#d79154"/><circle cx="30" r="7" fill="#ffdc86"/>`))}`;
const songPage = `${notebook}
  <path fill="#fff4d3" d="M12-23H95V54H12Z"/>
  <path fill="#ffe6ba" stroke="#eca580" stroke-dasharray="4 3" stroke-width="2" d="M17-32h73v69H17Z"/>
  <path fill="#df968a" d="M17-32h16L17-16ZM90 37H74l16-16Z"/>
  ${place(53,2,camera,.37)}
  <path stroke="#e47e79" stroke-width="5" d="M-88 30h55"/>
  <path fill="#75528c" d="M-25 30v-22l19-5v21a7 5 0 1 1-3-4V10l-13 3v17a7 5 0 1 1-3-4Z"/>`;
const bag = (color, contents = '') => `
  <path d="M-30-15q0-42 30-42t30 42" fill="none" stroke="#292745" stroke-width="9"/>${contents}
  <rect x="-71" y="-27" width="142" height="83" rx="15" fill="#292745"/>
  <rect x="-66" y="-22" width="126" height="72" rx="11" fill="${color}"/>
  <path d="M-61-10H54M-32-25v76m64-76v76" stroke="#343252" stroke-width="7"/>
  <path d="M-33-24V-47M33-24V-47" stroke="#292745" stroke-width="8"/>
  <rect x="-19" y="5" width="38" height="15" rx="2" fill="#dcb599"/>`;
const runningOrder = `
  <path fill="#312746" opacity=".37" d="M-139-67h304V91h-304Z"/>
  <path fill="#fff2d8" d="M-152-78h304V78h-304Z"/>
  <path fill="#fabe90" d="M-134-78h42v9h-42Zm19 0h63v9h-63Z"/>
  ${['#edb343','#df7697','#5cb7b2','#9273b8'].map((color,i)=>place(i*66-99,-4,`
    <path fill="#444263" d="M-10-22h20L6 29H-6Z"/>
    <circle cy="-26" r="20" fill="${color}"/>
    <path stroke="#56416b" stroke-width="4" d="M-20-26h40"/>
    <path stroke="${color}" stroke-width="7" d="M-21 48h42"/>`)).join('')}`;
const calendar = `
  <rect x="-103" y="-62" width="222" height="143" rx="7" fill="#453056" opacity=".4"/>
  <rect x="-111" y="-70" width="222" height="143" rx="7" fill="#ffefd3"/>
  <path fill="#af607f" d="M-111-70h222v29h-222Z"/>
  <path stroke="#36365a" stroke-width="8" stroke-linecap="round" d="M-72-77v21M72-77v21"/>
  ${repeat(28, i=>place(i%7*29-87,Math.floor(i/7)*26-22,'<rect x="-9" y="-7" width="18" height="14" rx="3" fill="#e7c4ab"/>'))}
  <circle cx="87" cy="30" r="17" fill="none" stroke="#d65162" stroke-width="5"/>
  <path d="M76 40l27-22" stroke="#d65162" stroke-width="4"/>`;
const video = `${phone}
  <path fill="#624686" d="M-39-52h78v103h-78Z"/>
  <path fill="#bd759e" d="m-31-52 20 0 42 103h-70V-1ZM9-52h12l18 44v59H-27Z"/>
  <circle r="22" fill="#38254c" opacity=".75"/><path fill="#ffefc0" d="M-6-12 12 0-6 12Z"/>
  <path stroke="#82678b" stroke-width="4" d="M-31 62H31"/><circle cx="-21" cy="62" r="5" fill="#dc6579"/>`;
const purchases = `${phone}
  <path fill="#fff6db" d="M-39-52h78V68h-78Z"/>
  ${repeat(6,i=>place(0,i*14-40, `
    <circle cx="-28" r="4" fill="#df7895"/>
    <path stroke="#63527c" stroke-width="4" d="M-18 0H2m10 0H30"/>`))}
  <path stroke="#de7787" stroke-width="3" d="M-32 40H32"/>
  <path stroke="#944576" stroke-width="6" d="M-5 53H30"/>`;
const jellyfish = `
  <circle cy="-13" r="57" fill="#a1f6ee" opacity=".1"/>
  <path stroke="#96e3ff" stroke-width="4" fill="none" stroke-linecap="round"
    d="M-24-6q20 24 6 41t1 30M-7-9Q7 9 1 26t9 50M13-6q20 27 10 39t0 22M28-8q13 13 8 33"/>
  <path fill="#7fd5fb" stroke="#d6ffff" stroke-width="3" d="M-41-6C-40-64 39-64 41-6q-10 13-20 0Q10 7 0-6q-10 13-21 0-10 12-20 0Z"/>
  <path fill="#c5ffff" d="M-28-20q6-19 27-20-13 8-16 21Z"/>
  <circle cx="16" cy="-21" r="5" fill="#fff9fa"/>`;

// Recurring objects in the reflections stand for what the friends are weighing.
const coin = `
  <circle cy="3" r="14" fill="#ac5a43"/>
  <circle r="14" fill="#ffc05a" stroke="#ffe49a" stroke-width="2"/>
  <circle r="8" fill="none" stroke="#de863d" stroke-width="2"/>
  <path d="M-6-8l-3 4" stroke="#fff4ca" stroke-linecap="round" stroke-width="4"/>`;
const purse = (color, shade) => `
  <ellipse cy="54" rx="71" ry="12" fill="#372444" opacity=".33"/>
  <path fill="${shade}" d="M-46-31Q-96 54-40 57h81q55-4 5-88Z"/>
  <path fill="${color}" d="M-46-31Q-88 39-40 43h65q42-11 6-74Z"/>
  <path fill="none" stroke="#ffde97" stroke-linecap="round" stroke-width="7" d="M-57-9l11-22h92l11 22M-11-31l23-18m0 18-23-18"/>
  <g fill="#ffeb9e"><circle cx="-12" cy="-49" r="8"/><circle cx="12" cy="-49" r="8"/></g>
  <path fill="#ffe8ac" d="M-6 2C-24-17-41 7-6 25 24 7 10-15-6 2Z"/>`;
const travelPurse = purse('#69aeb4','#327287');
const soloPurse = purse('#ce7191','#924273');
const notes = `
  <path d="M-17 3v-32l40-9V-5" stroke="#81508e" stroke-width="7" fill="none"/>
  <path d="M-18-22l41-9" stroke="#81508e" stroke-width="5"/>
  <g fill="#81508e"><ellipse cx="-25" cy="6" rx="12" ry="10"/><ellipse cx="15" cy="-2" rx="12" ry="10"/></g>`;
const bookingForm = `${handset}
  ${place(0,-33,ticket,.39)}
  <path d="M-30-8h60v15h-60Zm0 22h60v15h-60Z" stroke="#76adaa" stroke-width="2" fill="#f6ffec"/>
  <rect x="-30" y="38" width="60" height="21" rx="5" fill="#be5672"/>
  <path d="M-18 48h35m-6-6 6 6-6 6" stroke="#fff3ce" stroke-width="3" fill="none"/>`;
const invitation = `${handset}
  <circle cx="-27" cy="-34" r="8" fill="#745286"/>
  <path fill="#5ea6a9" d="M-19-42H25q6 0 6 6V9q0 6-6 6H-9q-6 0-6-6v-43Z"/>
  <path d="M-7-28h30M-7-16h24M-7-4h29M-7 6h15" stroke="#ecfadc" stroke-width="4"/>
  <rect x="-32" y="43" width="64" height="16" rx="8" fill="#fffee4" stroke="#b7ccc9" stroke-width="2"/>`;
// The hall only appears inside the event notice on Yu's desk at home.
const openingNotice = `${handset}
  <path fill="#62446f" d="M-39-52h78v63H-39Z"/>
  <path fill="#efad8a" d="M-35-47h70v16H-35Z"/>
  <path d="M-30-39h61" stroke="#fff7c3" stroke-width="6" stroke-linecap="round" stroke-dasharray="1 9"/>
  <path fill="#2e254b" d="M-23-26h46V9H-23Z"/>
  <path fill="#db81a4" d="M-20-24h18V6h-18ZM2-24h18V6H2Z"/>
  <path d="M-30 21h60m-60 10h36m-36 12h54m-54 10h19" stroke="#598c94" stroke-width="5"/>`;
const yuAtHome = `
  ${wash('#6b5b91','#e8918e','#ffcc86')}
  <path fill="#553550" d="M0 0h640v16H0ZM0 80H640v21H0ZM477 0h13v80h-13Z"/>
  <path fill="#9d5667" d="M0 94h640v106H0Z"/>
  <path fill="#df916f" d="M163 94h316l-85 106H30ZM493 94h147v106H410Z"/>
  <path fill="#6c4259" d="M58 0h39v79H58Zm52 21h24v58h-24Zm56-26 56 76-22 13-55-76Z"/>
  <path d="M63 14h29m23 22h14" stroke="#f2b882" stroke-width="8"/>
  <ellipse cx="527" cy="145" rx="84" ry="17" fill="#583451" opacity=".47"/>
  <path d="M554 85q55-6 30 31-9 11-34 10" fill="none" stroke="#ffeab1" stroke-width="12"/>
  <path fill="#ffde9e" d="M465 69h95v51q0 28-48 28t-47-28Z"/>
  <ellipse cx="512" cy="69" rx="47" ry="14" fill="#fff9dc"/>
  <ellipse cx="512" cy="71" rx="40" ry="9" fill="#873f4b"/>
  <path d="M499 51q-9-14 1-24m23 20q8-7 0-14" fill="none" stroke="#fff5d3" stroke-width="4" opacity=".78"/>
  ${place(155,142,book,.84,-8)}${place(349,96,openingNotice,1.11,11)}`;
const reservations = `${handset}
  <path d="M-39-52h78V68h-78Z" fill="#ffedcc"/>
  ${repeat(10, i=>place(i%2*33-17,Math.floor(i/2)*22-39,`
    <rect x="-12" y="-9" width="24" height="18" rx="5" fill="${i<9?'#639a97':'#fae3c2'}" stroke="${i<9?'#639a97':'#c77878'}" stroke-width="2"/>
    ${i<9?'<path fill="none" stroke="#fff8c9" stroke-width="3" d="M-6-1l5 5 8-9"/>':''}`))}`;
const activeCall = `${handset}
  <path d="M-39-52h78V68h-78Z" fill="#43436f"/>
  <circle cy="2" r="28" fill="#7ecfc3" opacity=".18"/>
  <circle cy="2" r="22" fill="#7ecfc3"/>
  <path fill="#fff4d1" d="M-13-8l5-4 8 8-5 4q1 4 8 7l4-5 8 6-5 7Q-6 14-13-8Z"/>
  <path stroke="#ffa496" stroke-width="6" stroke-linecap="round" d="M-9 47H9"/>`;
const locked = `
  <rect x="-26" y="-49" width="54" height="74" rx="26" fill="none" stroke="#393654" stroke-width="13"/>
  <rect x="-46" y="-14" width="92" height="70" rx="13" fill="#cc7748"/>
  <rect x="-46" y="-16" width="92" height="62" rx="12" fill="#ffc869"/>
  <circle cy="9" r="11" fill="#463956"/>
  <path fill="#463956" d="M0 6l8 28H-8Z"/>`;
const unsent = `
  <path fill="#ffeabe" d="M-66-62q-17 0-17 17v72q0 17 17 17h77l29 24-2-24h28q17 0 17-17v-72q0-17-17-17Z"/>
  <circle cy="-8" r="38" fill="#9b5888"/>
  <path fill="#ffeabe" d="M-10-29 22-8-10 13Z"/>`;

// Two messages have arrived. Neither confirms a reservation.
const question = color => `
  <path fill="#282544" opacity=".34" d="M-72-31h154v74H-39l-23 16 2-16h-12Z"/>
  <path fill="#fff1cf" d="M-62-40H62q16 0 16 16v42q0 16-16 16H-33l-24 16 3-16h-8q-16 0-16-16v-42q0-16 16-16Z"/>
  <circle cx="-44" cy="-4" r="20" fill="${color}"/>
  <path fill="#fff3c0" d="m-44-18 4 9 10 1-8 7 2 10-8-5-8 5 2-10-8-7 10-1Z"/>
  <path stroke="#655276" stroke-width="5" stroke-linecap="round" d="M-11-10h64M-11 6h42"/>`;
const leaf = `<path fill="#f49255" d="M-18 12Q-20-10 17-13 17 18-18 12Z"/>
  <path stroke="#ffce80" stroke-width="3" d="M-24 17 6-4"/>`;

export const job = {
  opening: classroom('day', place(192,153,book,.7,-4) + place(400,101,reservations,1.1,9)),
  choice: classroom('gold', place(226,145,ticket,1.06,8) + place(421,115,phone,1.04,13)),
  branches: [
    counter(place(203,110,envelope,1.14,-9) + place(460,96,bookingForm,1.08,6), true),
    classroom('gold', place(340,120,book,1.18,-5)),
  ],
  outcomes: [
    stage('rose', place(303,70,mic,.81) + place(501,181,baton,.94,21)),
    counter(place(212,118,bag('#60789b',place(6,-38,envelope,.57,-9)),1.22,-4)
      + place(440,98,bookingForm,1.02,9), true),
    counter(place(315,106,book,1.42,7) + place(79,82,stageSnapshot,1,-13), true),
    sunsetRoad,
    city('gold') + `
      <path fill="#5a4865" d="M0 102h640v98H0ZM78 0h14v111H78Zm149 0h14v111h-14zm173 0h14v111h-14zm149 0h14v111h-14Z"/>
      <path fill="#b18784" d="M0 119h640v15H0Z"/>
      <path fill="#e5ab81" d="M0 134h640v66H0Z"/>
      <path fill="#ffe6ad" d="M87 134h131l-55 66H0Zm152 0h161l56 66H183Zm182 0h131l88 66H477Z"/>
      ${place(314,98,activeCall,1.08,-12)}`,
  ],
  perspectives: [
    windowSeat('night', place(244,118,ticket,.94,-12) + place(420,101,shop,1.13,8)),
    classroom('dusk', place(338,134,phone,.84,72)),
    counter(place(212,89,book,1,-13) + place(460,102,phone,.97,17)),
    yuAtHome,
    counter(place(252,113,book,1.15,-10) + place(476,124,phone,.95,16), true),
  ],
  later: [
    classroom('day', place(191,144,camera,1.13) + place(411,106,shop,1.04,14)),
    counter(place(199,108,book,.91,-12) + place(392,101,rates,1.04,5), true),
    counter(place(305,102,songPage,1.38,2) + place(429,72,pen,1.25,26), true),
    windowSeat('dusk', place(223,125,bag('#5e7597')) + place(403,129,bag('#98628c'))),
    counter(place(180,122,stageSnapshot,.99,-17) + place(359,95,runningOrder,1,5)),
  ],
  game: counter(place(132,99,ticket,1.06,-13) + place(320,90,ticket,1.06,1) + place(505,108,ticket,1.06,11)),
  result: city('dusk') + place(311,100,phone,1.13,-7)
    + place(134,78,question('#4e9e9c'),1.05,-7) + place(501,122,question('#a35c92'),1.03,6),
  answer: [
    stage('rose', place(277,85,mic,.72) + place(117,122,baton,1.11,-12)
      + place(500,119,travelPurse,1.15,8) + place(413,164,coin,1.06)),
    counter(place(139,108,soloPurse,1.08,-10) + place(497,108,travelPurse,1.08,10)
      + place(319,79,ticket,1.1) + place(279,154,coin) + place(359,154,coin),true),
    counter(place(248,103,notebook,1.21,-7) + place(315,110,notes,1.04,-7)
      + place(485,113,travelPurse,1.13,9) + place(407,135,coin) + place(381,156,coin)),
    classroom('dusk', place(321,99,reservations,1.06,8)),
    stage('violet', repeat(4,i=>place(169+i*99,76,mic,.71))),
  ],
};

// The two nearly identical messages above the screen differ only at the start.
const requestBubble = accent => `
  <path d="M-89-35H89Q104-35 104-20V19Q104 35 89 35H-49L-77 51L-72 35H-89Q-104 35-104 19V-20Q-104-35-89-35Z" fill="#fff4dc"/>
  <path d="M-82-14h26" stroke="${accent}" stroke-width="10" stroke-linecap="round"/>
  <path d="M-36-14H76M-82 3H56M-82 19H5" stroke="#655479" stroke-width="6" stroke-linecap="round"/>`;
// Mina turns the April print over, moving the fold from top left to top right.
const foldedPrint = `
  <path d="M-64-68H29L53-44V70H-64Z" fill="#3b2c4b" opacity=".48" transform="translate(8 8)"/>
  <path d="M-64-68H29L53-44V70H-64Z" fill="#f3d4c1"/>
  <path d="M-54-53H44V51H-54Z" fill="#413646"/>
  <path fill="#d6ada5" d="M29-68V-44H53Z"/>`;
export const fan = {
  epilogue: counter(place(150,113,foldedPrint,.99,-12) + place(304,99,phone,1.07,8)
    + place(464,47,requestBubble("#d8876e"),.9) + place(472,128,requestBubble("#52afaa"),.9)
  ),
  opening: stage('rose', place(206,101,minaCase,.96,-9) + place(420,101,baton,1.12,16), 'left'),
  choice: lobby(place(220,104,invitation,1,-12) + place(436,135,card,.97,-11)),
  branches: [
    counter(place(129,88,bills,1.08,-13) + place(340,88,wallet,1,-5) + place(476,132,pass,.97,10)),
    lobby(place(184,101,phone,1.08,-13),true),
  ],
  outcomes: [
    windowSeat('night', place(85,105,earphones,.69,-15) + place(158,110,video,.95,-10)
      + repeat(3,i=>place(287+i*119,111-i*5,prints[i],1.14,12*i-12))),
    counter(place(241,96,pass,1.06,-11) + place(434,115,card,.9,16), true),
    lobby(place(382,100,activeCall,1.05,18)),
    gates + place(319,101,activeCall,1.13,8),
    lobby(place(320,105,invitation,1.02,-8) + place(539,113,baton,.84,16), true),
  ],
  perspectives: [
    windowSeat('night', place(151,152,pass,.84,12) + place(309,142,earphones,.98,-23)),
    counter(place(279,116,card,1.1,11) + place(371,74,pass,.9,-15)),
    counter(place(205,94,card,.8,-16) + place(432,115,natsuPrint,1.12,20)),
    city('night') + place(424,106,activeCall,1,-13),
    windowSeat('dusk', place(389,144,pass,.95,-8)),
  ],
  later: [
    counter(place(200,98,calendar,1,-5) + place(437,124,pass,1.13,12)),
    aquarium + place(385,102,video,1.08,8),
    lobby(place(139,131,pointCard(0,'#457898'),.87,-12) + place(408,138,baton,.92,-21)
      + place(486,131,baton,.98,17)),
    counter(place(153,111,prints[0],.91,-16) + place(324,98,purchases,1,5) + place(514,103,earphones,1.09,15)),
    wash('#172345','#393367','#5586a9') + place(178,96,jellyfish,1.19,-17) + place(480,79,jellyfish,.82,21)
      + place(325,105,phone,1.01,-7),
  ],
  game: counter(place(201,130,ticket,1.12,-9) + place(349,96,book,.96,5) + place(473,104,aprilPrint,1.18,15),true),
  result: concertHall + `
    <path fill="#fff3b5" d="M220 85h202v81H220Z"/>
    <path fill="#ffcf83" opacity=".6" d="M220 166h202l81 34H137Z"/>
    <path fill="#8a517c" d="M220 85l48 14v51l-48 16Zm202 0-48 14v51l48 16Z"/>
    <path stroke="#f5be8d" stroke-width="5" d="M254 116v20m134-20v20"/>
    <path stroke="#fff9cd" stroke-width="7" stroke-linecap="round" d="M459 102l26-16m-24 34h35m-37 18 27 16"/>`
    + place(94,106,leaf,1.35,-48) + place(169,153,leaf,.79,63) + place(562,55,leaf,1.15,13),
  answer: [
    counter(place(154,113,pass,1,-13) + place(481,95,prints[2],1.12,11)
      + place(354,101,earphones,1.15),true),
    counter(place(208,114,card,1.09,-11) + place(434,91,unsent,1.04,6)),
    stage('violet', place(204,117,baton,1,17) + place(418,99,card,1.23,-7)
      + place(504,116,locked,1.17,9)),
    gates + place(306,99,activeCall,1.05,-11) + place(432,124,baton,.94,19),
    aquarium + place(275,142,baton,1.2,21) + place(366,142,baton,1.2,-21),
  ],
};

export const together = stage('violet', place(225,64,mic,.9) + place(378,140,baton,1.26,-12) + place(487,193,baton,.82,26));
