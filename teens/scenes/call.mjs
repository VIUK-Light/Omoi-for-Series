// 「今日、電話できない」. All drawings are local, including the three memories.
// Nao's phone has a coral case, Wataru's a blue one. The two copies of the
// baseball manga are distinguished by the cover colour as well as the number.
const place = (x, y, scale, angle, drawing) =>
  `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">${drawing}</g>`;
const repeat = (n, fn) => Array.from({ length: n }, (_, i) => fn(i)).join('');
const box = (x, y, w, h, color, r = 0) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${color}"/>`;
const disk = (cx, cy, r, color) => `<circle cx="${cx}" cy="${cy}" r="${r}" fill="${color}"/>`;
const lines = (d, color, width = 3) =>
  `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"/>`;
const shade = (x, y, rx, ry) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#261e46" opacity=".33"/>`;
const gradient = (id, a, b, side = 0) => `<defs><linearGradient id="${id}" x2="${side}" y2="1">
  <stop stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs>`;
const base = (a, b) => gradient('base', a, b, .32) + box(0, 0, 640, 200, 'url(#base)');
const gleam = (x, y, r) => place(x, y, r, 0, '<path d="M0-10Q1-1 7 0 1 1 0 10-1 1-7 0-1-1 0-10" fill="#fff6ca"/>');
const ink = '#292547', ivory = '#fff1cd', mint = '#85ebe2', rose = '#fb8780';

function town(day = false) {
  return (day ? base('#72bfd1', '#fff1bc') : base('#212758', '#b0779d')) +
    (day ? `<path fill="#fffae2" d="M-20 51Q5 26 44 39q27-45 69-17 29-5 41 17 53-10 73 12ZM302 27q19-10 32-8Q351 1 379 9q28-23 67 7 38-3 53 11Z"/>`
      : `${repeat(30, i => disk((i * 109) % 635 + 3, 5 + (i * i * 21) % 70, i % 2 + .55, '#fbdebf'))}
         ${gleam(237, 35, 1)}${gleam(551, 48, .7)}
         <path fill="#ffe8ab" d="M390 14a24 24 0 1 0 25 32 24 24 0 0 1-25-32"/>`) +
    `<path fill="${day ? '#81b7a8' : '#63588c'}" d="M0 96 91 56l90 35 131-36 96 37 87-27 89 21 56-20v96H0Z"/>
    ${repeat(16, i => {
      const y = 71 + ((i * 53) % 33);
      return place(i * 41, y, 1, 0, `
        <path fill="${day ? '#e5daca' : '#393a69'}" d="M0 0h42v80H0Z"/>
        <path fill="${day ? '#94adae' : '#494779'}" d="M0 0h13v80H0ZM25-6h12v6H25Z"/>
        ${repeat(4, j => box(17 + j % 2 * 12, 7 + 13 * (j >> 1), 8, 7, day ? '#8bb3bd' : (i + j) % 3 ? '#f7bf92' : '#7779ad'))}`);
    })}
    <path fill="${day ? '#579791' : '#282947'}" d="M0 123q21-35 60-11 14-26 42-2 23-12 39 8 40-17 72 4 52-32 98-9 10-13 30-1 21-12 33-4 18-22 66 0 11-12 20-4 45-36 90 8 42-37 90 8v70H0Z"/>`;
}

function room(day = false) {
  return `${town(day)}
    ${lines('M324 117V14m-18 12h37m-31 9h26M0 5Q177 57 324 23q114 45 316 27', day ? '#64919c' : '#36325d', 2)}
    ${box(0,0,76,142,day ? '#daa992' : '#433758')}${box(575,0,65,158,day ? '#efa784' : '#504060')}
    ${lines('M77 0v135M465 0v135M573 0v135M0 128h640', day ? '#fff3c5' : '#302944', 10)}
    <path fill="${day ? '#9edacd' : '#675886'}" d="M0 0H183Q180 89 127 157H0ZM513 0h127v157H568Q525 94 513 0Z"/>
    <path fill="${day ? '#d0e7c9' : '#9482ad'}" d="M145 0Q135 94 65 157h42Q155 107 167 0ZM545 0q13 109 65 157h30Q571 97 566 0Z"/>
    <path fill="${day ? '#ffdd9f' : '#916078'}" d="M0 145 640 116v84H0Z"/>
    <path fill="${day ? '#d28e6d' : '#644964'}" d="M0 152 640 123v77H0Z"/>
    <path opacity=".26" fill="#ffe6ad" d="M206 138 445 127l-110 73H47ZM477 126l70-4-76 78H362Z"/>`;
}
function desk(warm = false) {
  return `${warm ? base('#ba706a','#edac80') : base('#393354','#92728c')}
    <path fill="${warm ? '#fcce91' : '#e59b8b'}" opacity=".45" d="M220 0H640V200H86Z"/>
    <path fill="#ffe0aa" opacity=".16" d="M293 0h242L319 200H71ZM582 0h32L410 200h-46Z"/>
    <path stroke="#442a4f" stroke-width="3" opacity=".28" d="M0 57 640 8M0 156 640 107M321 131v69M115 48v100"/>
    <path stroke="#fff4c6" opacity=".25" stroke-width="2" d="M0 61 640 12M0 160 640 111M10 91l74-6m424-29 108-8M75 190l64-5"/>`;
}
const lamp = `
  ${shade(-34, 5, 72, 11)}
  ${lines('M0 0-25-92 45-144','#343150',12)}
  ${lines('M3 0-22-92 45-144','#78b9b7',4)}
  ${disk(-25,-92,11,'#539395')}${disk(-25,-92,5,ivory)}
  <path fill="#477b8c" d="M-50-2Q0-23 50-2v10H-50Z"/>
  <path fill="#73bcb5" d="M-50-2Q0-23 50-2Z"/>
  <path fill="#ffd799" opacity=".26" d="M40-111 118-144 299-1 83 31Z"/>
  <path fill="#f48669" d="M41-107q-23-57 24-66 29-2 53 32Z"/>
  <path fill="#ffb266" d="M65-173q30-2 53 32l-29 13Z"/>
  <ellipse cx="78" cy="-124" rx="44" ry="9" transform="rotate(-22 78 -124)" fill="#fff0b1"/>`;
const books = repeat(6, i=>box(i*15,-(i%3)*7,13,105,['#588aa4','#e69a79','#ffe6ac','#6d6b99','#91c7b0','#ef7581'][i],2)
  +box(i*15+2,8,9,5,ivory)+box(i*15+2,73,9,9,'#454368'));
const pot = `
  ${shade(-5,6,39,8)}
  <path d="M2-17Q-4-80-52-85q-2 53 54 68M3-26Q-15-97 22-116 46-65 3-26" fill="#328185"/>
  <path d="M5-26Q3-79 60-76 60-31 5-26M-7-23Q-59-23-61-55-12-61-7-23" fill="#83bea1"/>
  ${lines('M0-25 20-91M6-27l35-35M-9-24-44-70','#bce0a7',2)}
  <path d="M-29-38H29L22 6H-21Z" fill="#e99070"/><path d="M-4-38H29L22 6H-6Z" fill="#ffbf8b"/>
  ${box(-33,-42,66,10,ivory,3)}`;
const mug = `${shade(0,26,49,10)}${lines('M25-18q39-7 17 24l-21 7','#edaf90',8)}
  <path fill="#da786e" d="M-34-29H34L29 20Q0 37-28 20Z"/>
  <path fill="#ffbb83" d="M-25-29H22L19 25Q-3 33-20 22Z"/>
  <ellipse cy="-29" rx="34" ry="10" fill="#ffe3b0"/><ellipse cy="-27" rx="28" ry="6" fill="#783e54"/>${gleam(0,0,1.4)}`;
const pen = `${box(-5,-66,10,117,'#1b566a',2)}${box(-5,-62,5,110,'#5badac')}
  <path fill="#f5be86" d="M-5 51H5L0 68Z"/><path fill="${ink}" d="M-2 61h4l-2 7Z"/>${box(-5,-64,10,10,ivory)}`;
const work = `
  ${box(-91,-82,192,217,'#53435d')}${box(-98,-88,192,217,'#ffedce')}
  ${box(-82,-70,58,9,'#9b7c80')}${lines('M36-62h43M-80-48H78','#bf9e99',2)}
  ${repeat(5,i=>lines('M-78 '+(i*32-18)+'h156','#d0b8ae',1.5))}
  ${lines('M-59-26l8-10m-8 1 9 9m6-5h8m-4-4v8m10-9q11-2 0 10h7m6-6h7m-7 4h7m7-9 3 11 6-10M35 5h32L35-13Z M41 5v-5h-6M-55 27l9 10m-8 0 8-9m92 75V53m-30 26h59m-52 20 42-39','#706380',2)}`;
const pads = `
  ${lines('M-80 113C-111 9-65-13-25 18S60 65 51 2M-64 13Q-117-86-79-73 M50 2l21-28','#f7dabd',4)}
  ${place(-79,-64,1,-32,earpiece())}${place(70,-24,1,38,earpiece())}`;
function earpiece() {
  return `${box(-4,0,8,30,'#e0d2d2',3)}${disk(0,-1,13,ivory)}${box(-9,-6,12,7,'#575273',3)}`;
}

const ball = `${disk(0,0,23,ivory)}
  ${lines('M-15-16q18 17 0 32M15-16Q-2 0 15 16M-12-2l8-3M-12 2l8 3M12-2l-8-3m8 7-8 3','#e8685e',2)}`;
function manga(volume) {
  const six = volume === 6;
  return `
    ${box(-58,-67,127,170,'#352845',4)}${box(-61,-78,124,170,'#974755',3)}
    ${box(-57,-72,118,159,'#ffe2b3')}${box(-65,-88,124,166,six?'#34899b':'#d56955',3)}
    ${box(-55,-88,114,166,six?'#5ed2c8':'#ffbf56',3)}
    <path fill="${six?'#33518a':'#993753'}" d="M-55 40 59-49V78H-55Z"/>
    <path fill="${six?'#21406b':'#623562'}" d="M-55 59 59-29V78H-55Z"/>
    ${lines('M-43-66H18M-43-54H-9',ivory,6)}
    ${place(2,9,1,-38,box(-7,-52,14,54,'#e68252',6)+box(-4,-12,8,63,'#ffa459')+box(-7,46,14,6,ivory,2))}
    ${place(23,3,.9,25,ball)}
    ${lines('M-41 19l50-39m-21 29-24 19M19 33l27-19',ivory,2)}
    ${disk(36,55,16,ivory)}
    ${lines(six?'M40 47q-10 0-9 11q1 10 10 3 3-12-10-5':'M30 48h12l-9 15',ink,3)}
    ${six?'<path fill="#fa555e" d="M-22 80H-6v25l-8-6-8 6Z"/>':''}`;
}
const dog = `<path fill="#fbf4de" stroke="#474559" stroke-width="2.5" d="M-22 4q-24-4-12-16 6 8 17 6h21l8-14 5 5q10-2 10 6l11 2Q36 6 19 4l-5 20h-6V11l-24 1-4 12h-6Z"/>
  ${disk(24,-8,2,ink)}${disk(37,-7,2,ink)}
  <path fill="${ink}" d="M6-14l13-3q-5 20-13 13ZM-14-5h17q-9 17-17 0"/>`;
const spectator = `
  ${lines('M0 0 14 59m-14-59L-12 59m25 2h8m-33 0h8',ink,6)}
  <path d="M-16-38 3-40 17 12H-15Z" fill="#545670"/>
  ${disk(-7,-53,14,ivory)}${lines('M-13-34 -19-6M3-34l18 30 7-2',ink,5)}
  <path fill="${ink}" d="M-24-51q-5-24 25-18l8 7 14 3H-9v9Z"/>${disk(1,-54,2,ink)}`;
function spread(reveal = false) {
  return `
    <path fill="#503351" d="M-139-76-6-64 145-77V77L4 92-139 79Z"/>
    <path fill="#fff0cb" d="M-143-86-3-74 134-86V71L-3 82-143 70Z"/>
    <path fill="#e5c7ac" d="M-16-75-3-74 8-75 1 80-12 80Z"/>
    ${lines('M-129-71-23-61V6L-129-2ZM-129 8l106 8v47l-106-6ZM17-60l105-10V59L17 63Z','#65617b',3)}
    ${lines('M-121-46l26 10m53 3 11-6m-16 18 15 3m-69 3 12-9M-12 71l-124-7','#928999',2)}
    ${place(-71,-34,.84,-20,ball)}
    ${box(-116,22,30,28,'#68617c',2)}${box(-83,26,46,7,'#9f8c92')}${box(-83,39,32,5,'#9f8c92')}
    ${repeat(5,i=>lines('M'+(26+i*21)+'-47v68','#c0aeb0',1.6))}
    ${lines('M20-37l98-7M20 12h99M20 47h99','#a0949d',2)}
    ${place(reveal?45:68,0,.76,0,spectator)}
    ${reveal ? lines('M65-4Q68 13 100 30','#51455e',1.8)+place(92,30,.64,0,dog)
      : disk(101,-20,14,'#fffaf0')+lines('M101-27v13','#9a8492',3)}`;
}

const handset = `<path d="M-17-12q-5 4 1 14T4 17q11 3 13-4l-2-7-9-2-4 5Q-7 5-10-4l5-4-4-10q-3-2-8 6Z" fill="#fffaed"/>`;
const profile = (x,y,r) => place(x,y,r/20,0,`${disk(0,0,20,'#96c2e6')}${disk(0,-5,7,ivory)}
  <path fill="#fff1cd" d="M-14 13q14-21 28 0-13 13-28 0"/>`);
function waveform(x, y, size, color) {
  return place(x,y,size,0, [2,5,3,8,16,7,12,3,4,9,5,2,5,13,9,18,12,5,7,2,3]
    .map((h,i)=>box(i*5-51,-h,3,2*h,color,1.5)).join(''));
}
const mic = `${box(-4,-10,8,14,ink,4)}${lines('M-8-3v2a8 8 0 0 0 16 0v-2M0 7v5m-4 0h8',ink,2)}`;
const silent = `${mic}${lines('M-11-10 10 10',ivory,5)}${lines('M-11-10 10 10','#ec5556',3)}`;
const bubble = (x,y,w,outgoing) =>
  `${box(x,y,w,17,outgoing?mint:'#fff1df',6)}${box(x+7,y+7,w-14,3,outgoing?'#47969e':'#bca1aa',1)}`;
function screen(mode) {
  switch (mode) {
    case 'off': return '<path fill="#413852" d="M-40-53 2-76h26L-40-15ZM-40-5l80-69v9l-80 68Z"/>';
    case 'alert': return `${box(-36,-33,72,39,'#fff2d8',6)}${disk(-24,-20,6,'#3fafa7')}${box(-13,-23,35,5,'#617792',2)}
      ${lines('M-28-7h47','#b98d96',3)}`;
    case 'tonight':
      return profile(0,-53,9) + bubble(2,-36,33,true) + bubble(-35,-13,57) +
        bubble(-35,10,43) + bubble(-35,33,49);
    case 'type':
      return profile(0,-53,9) + bubble(-35,-36,43) + bubble(-35,-13,58) +
        box(-34,12,68,14,ivory,4) + box(-28,14,2,9,'#4a8d94') +
        repeat(24,i=>box(-34+i%8*8.7,33+Math.floor(i/8)*10,7,8,'#ddcde0',1.5));
    case 'monday':
      return profile(0,-53,9) + bubble(-23,-29,58,true) + bubble(-35,-4,36) + bubble(-16,21,51,true);
    case 'chat':
      return profile(0,-53,9) + bubble(-35,-29,58) + bubble(-1,-4,36,true) + bubble(-35,21,51);
    case 'log':
      return repeat(3,i=>place(0,i*31-30,1,0,
        `${disk(-26,0,8,mint)}${place(-26,0,.3,0,handset)}
         ${box(-10,-4,40,4,ivory,2)}${box(-10,3,24,2,'#b1b8e0')}`));
    case 'duration':
      return `${profile(0,-38,15)}${place(0,3,.9,0,
        lines('M-35-6h10V7H-35ZM-20 7h10V-6h-10v7h10M6-6v7h10M14-6V7M23-6h10V7H23ZM23 0h10',ivory,2.5))}
        ${disk(-2,-1,1.4,ivory)}${disk(-2,4,1.4,ivory)}${place(0,37,.7,135,handset)}`;
    case 'map': return `${lines('M-36-48 39 24M22-70-18 74M-40 25 39-2M-33-74l-7 36M-19 67 39 44','#fcf7dd',6)}
      ${box(-30,-20,18,22,'#64baa7',4)}${place(7,-11,1,0,pin)}`;
    case 'ring': case 'dial':
      return `${profile(0,-25,23)}${box(-17,6,34,5,ivory,2)}
        ${mode==='ring' ? disk(23,43,14,'#39c699')+place(23,43,.51,0,handset) : ''}
        ${place(mode==='ring'?-22:0,43,1,0,hangup)}`;
    default:
      return `${profile(0,-36,19)}${waveform(0,3,.62,mint)}
        ${place(-22,42,1,0,`${disk(0,0,15,ivory)}${mode==='mute'?silent:mic}`)}
        ${place(22,42,1,0,hangup)}`;
  }
}
const hangup = `${disk(0,0,14,'#fa5f6b')}${place(0,0,.54,135,handset)}`;
const pin = `<path fill="#e35463" d="M0 21Q-30-14 0-19 30-14 0 21"/>${disk(0,-6,6,ivory)}`;
function phone(mode, his = false) {
  return `<g>
    ${box(-50,-78,99,174,'#342544',16)}${box(-47,-86,94,174,his?'#509abb':rose,15)}
    ${box(-43,-82,86,166,'#211d3b',13)}
    ${mode === 'off' ? '' : box(-39,-78,78,158,mode==='map'?'#bbddcd':his?'#34577c':'#635996',10)}
    ${screen(mode)}${box(-12,-75,24,5,'#181936',3)}
    ${mode === 'off' ? '' : box(-15,71,30,3,'#e0d4ee',2)}
    ${box(46,-37,3,20,his?'#5caaca':'#f49c8b',1)}
  </g>`;
}
const buzz = lines('M-62-34q-19 33 0 68M-73-44q-26 46 0 88M62-34q19 33 0 68M73-44q26 46 0 88','#fff3ad',5);

const alarm = `
  ${lines('M-28 27l-10 15m64-15 10 15','#663855',8)}
  ${disk(-5,0,44,'#bc4b62')}${disk(0,0,44,rose)}${disk(0,0,38,ivory)}
  ${repeat(12,i=>place(0,0,1,30*i,lines('M0-34v4','#cc9784',3)))}
  ${lines('M0-25V18',ink,5)}${disk(0,0,4,rose)}
  <path fill="#d0586a" d="M-44-27q-8-24 24-21ZM44-27q8-24-24-21Z"/>`;
const controller = `
  ${shade(-4,31,91,26)}
  <path d="M-40-41Q-78-46-89 25T-37 29H37Q100 115 89 25T40-41Z" fill="#221e3b"/>
  <path d="M-40-43Q-76-53-88 15T-36 20H36Q100 98 88 15T40-43Z" fill="#9294c4"/>
  <path d="M-42-43Q-85-46-82 4L-51 15H49L82 4Q85-46 42-43Z" fill="#e4d9d5"/>
  ${box(-25,-38,50,17,'#686795',5)}
  ${lines('M-67-13h25m-12-12v24',ink,9)}
  ${[rose,'#5dbcaf','#efb962','#7578be'].map((c,i)=>place(56,-12,1,i*90,disk(0,-12,6,c))).join('')}
  ${[-21,21].map(x=>disk(x,11,12,ink)+disk(x,9,8,'#575079')).join('')}`;
const video = `
  <path fill="#221d3d" d="M-120 69V-63q0-8 8-8h224q8 0 8 8V69Z"/>
  ${box(-111,-62,222,123,'#65629c',2)}
  ${disk(60,-22,25,'#f9ad93')}
  <path fill="#403d76" d="M-111 31-23-28 32 5 61-5 111 21V61H-111Z"/>
  <path fill="#283057" d="M-111 51-44 21 23 40 69 18 111 36V61H-111Z"/>
  ${lines('M-96 48H95','#ada4d9')}${lines('M-96 48H88',rose)}${disk(88,48,5,rose)}
  <path fill="#aeb1ca" d="M-120 68H120L139 88H-139Z"/><path fill="#595578" d="M-109 71H109l8 10H-117Z"/>`;
const bag = `
  ${shade(0,45,114,20)}${lines('M-70 12V-64Q-67-106-27-104T15-57V-9','#3d3351',11)}
  <path fill="#292442" d="M-94-57Q-34-79 54-84L101-55 69-20-79-24Z"/>
  <path fill="#64608c" d="M66-42 101-55 112 39 60 60Z"/>
  <path fill="#413f69" d="M-99-43 68-61 76 57-85 71Z"/>
  ${lines('M-88-34 59-49M-82 54 63 42','#9285a8',3)}
  ${lines('M-44-54v-45Q-43-124 10-121 43-121 36-62','#64557a',10)}
  ${box(-50,4,61,18,'#e7b199',4)}${lines('M45-48v52','#ddaf92')}
  ${gleam(44,11,1.8)}`;
function bed(day) {
  return `${room(day)}
    <path fill="${day?'#ffc693':'#655682'}" d="M0 85h320Q377 45 463 58l177 16v126H0Z"/>
    <path fill="${day?'#ffe8bd':'#a493ba'}" d="M-5 87q18-42 170-37T319 118Q147 165-7 151Z"/>
    <path fill="${day?'#ffcb99':'#897ba4'}" d="m7 125 83-15-48 25q164-3 210-20l-38-28 96 24 31 44H0Z"/>
    <path fill="${day?'#8dc9bd':'#5d6798'}" d="M0 155q55-15 146-5l181-32q98-22 313-5v87H0Z"/>
    <path fill="${day?'#ace2cb':'#747cb0'}" d="M0 172Q136 149 265 182 456 122 640 134v66H0Z"/>
    <path fill="${day?'#47989b':'#3e477b'}" opacity=".65" d="M4 200q97-40 221 0ZM640 156q-128-4-268 44H640Z"/>
    ${day ? '<path opacity=".3" fill="#fffbd0" d="M204 0h207L191 200H0ZM451 0h32L262 200h-32Z"/>' : ''}`;
}

const door = `
  ${base('#6b5379','#d18d8d')}
  ${box(375,0,195,186,'#3c3259')}${box(384,0,175,164,'#ffe5a7')}
  ${box(384,18,175,123,'#fabc85')}${box(450,25,41,36,'#fff6c6')}${box(456,30,29,24,'#e28a60')}
  <path fill="#8e586a" d="M473-10 561 0V165L473 192Z"/><path fill="#a56970" d="M486-10 556 0V159L486 178Z"/>
  ${disk(488,87,8,'#582f53')}${lines('M487 85l20-2','#efb36f',7)}
  <path fill="#ffda94" opacity=".7" d="M384 141H473L425 200H155Z"/>
  ${place(588,177,.9,1,pot)}`;
const towels = `
  ${shade(0,30,120,19)}
  ${repeat(3,i=>place(i%2*8-5,10-i*23,1,0,box(-90,-6,178,26,['#8392c2','#ffe4bd','#f09584'][i],11)+
    lines('M-67 1H75M58 0v10','#fff5d6',3)))}`;
const inlineMic = `
  ${lines('M-240 90Q-202-5-66 1H90Q241 0 247-132','#fbe6c9',6)}
  ${box(-58,-13,117,34,'#9183a4',17)}${box(-60,-16,118,31,ivory,16)}
  ${lines('M-44 0h10M22 0h10m-5-5V5','#a291aa',3)}
  ${disk(-4,0,10,'#e5c6bf')}${disk(43,0,2,ink)}${disk(48,0,2,ink)}`;
const deskChair = `
  ${lines('M-63 40v-93M63 40v-93','#526582',9)}
  ${box(-78,-66,156,67,'#be755c',13)}
  ${box(-78,-69,155,59,'#f1b06e',12)}
  ${disk(-60,-37,4,'#ab7771')}${disk(60,-37,4,'#ab7771')}`;
function school(desks) {
  return `${town(true)}
    ${box(298,0,342,132,'#dfbf9a')}${box(319,0,292,100,'#745d62')}${box(324,0,282,92,'#286065')}
    ${lines('M330 91h267','#d5835e',6)}${box(544,81,39,9,'#dbafa4',2)}
    ${lines('M357 32h72m-68 8h35m-35 11h80m40-39v49h53l-53-49','#93b7a7',2)}
    ${lines('M12 0v141M171 0v140M294 0v138M0 84h295M0 124h296',ivory,9)}
    ${box(0,130,640,70,'#ba7c69')}${place(60,122,.44,1,pot)}
    ${desks}
    <path fill="#fffbc9" opacity=".2" d="M88 0h122l265 200H168ZM260 0h44l247 200h-36Z"/>`;
}
const table = `<path fill="#a96852" d="M-114-18H95L119 13v10H-127V12Z"/>
  <path fill="#fab778" d="M-109-20H97l22 32H-127Z"/>${lines('M-104 24v62M94 24v63','#525975',10)}`;
const shop = `
  ${base('#f89472','#ffe097')}
  ${box(0,0,482,179,'#be665b')}${box(20,19,412,143,'#693c54')}
  ${repeat(2,i=>repeat(5,j=>place(22+j*80,40+55*i,.52,0,books)+place(70+j*80,60+55*i,.31,0,books)))}
  ${lines('M0 89h429M0 144h425M0 149h425','#dda264',6)}
  ${lines('M176 0v174M325 0v174M423 0v174','#723c4b',9)}
  <path fill="#fff4bc" opacity=".22" d="M98 0h83L64 169H0ZM263 0h52L187 162h-58Z"/>
  <path d="M0 0H465V29H0Z" fill="#337883"/>
  <path d="M1 29H455L447 40H0Z" fill="#28476a"/>
  ${repeat(12,i=>box(40*i,-14,18,45,i%2?'#fff1c3':'#87d7b6',3))}
  ${box(452,0,26,170,'#933e41')}${box(474,0,166,170,'#dc946b')}
  ${box(494,44,123,122,'#4b5268')}${box(500,51,108,114,'#608599')}
  ${place(557,108,.5,-4,pot)}${box(0,163,640,40,'#ae7163')}
  ${lines('M71 156h310M487 156h153','#ffdaa5',4)}
  ${box(374,8,72,67,'#ffce78',5)}
  <path fill="#fff7d8" d="M382 24q14-2 26 6v31q-13-9-26-6zM413 30q11-9 25-6v31q-13-3-25 6Z"/>`;

const presenter = `
  ${lines('M-67 22l-10 16M67 22l10 16',ink,5)}
  ${box(-87,-34,174,66,ink,5)}${box(-81,-29,162,55,'#537abb',2)}
  <path fill="#93b8e2" d="M-81-29h60l-59 55ZM81-29H59L7 26h28Z"/>
  <path fill="#242b53" d="M-32 26q11-24 32-21 21-3 32 21Z"/>
  <path fill="${ivory}" d="M-9 8h18L0 24Z"/>
  ${disk(0,-5,17,'#ffbd88')}
  <path fill="${ink}" d="M-17-1q-8-25 17-25t17 25l-7-14-26 5Z"/>
  ${lines('M-13-7h10v6h-10ZM3-7h10v6H3ZM-3-5h6M-3 4h6',ink,2)}
  ${box(-74,10,47,8,'#fff3ac',2)}${box(-74,10,10,8,rose,2)}${gleam(55,-7,.92)}`;
const lampLight = `${room()}${place(63,159,.9,0,lamp)}`;
const consoleDesk = `${desk()}${place(141,50,1.16,-14,controller)}`;
const pathMap = `${base('#93c6bb','#cbe4c7')}
  ${repeat(6, i => box(40+i*142,86-(i%2)*100,110,70,i%2?'#76b09e':'#e9c999',6))}
  ${lines('M-8 19 640 139M0 199 640 35M198-9l-44 223M339-8l44 221M563 0l-79 200',ivory,18)}
  <path fill="none" stroke="#378799" stroke-width="6" stroke-dasharray="3 13" stroke-linecap="round" d="M174 68 363 103 533 61"/>
  ${place(174,49,1.4,0,pin)}${place(533,42,1.4,0,pin)}
  ${place(350,87,.94,6,phone('map'))}`;

// The three 480 × 92 strips live inside the open call log, below the main scene.
export const snapshots = {
  sat: `${box(0,0,480,92,'#665882')}${box(0,69,480,23,'#bf8079')}
    ${place(113,76,.54,0,pot)}${place(244,42,1,0,presenter)}${place(353,26,.53,0,books)}`,
  sun: `${box(0,0,480,92,'#343460')}${waveform(68,49,1,rose)}${waveform(408,45,1,mint)}
    ${place(184,35,1.8,0,bubble(-28,-8,56))}${place(282,62,1.8,0,bubble(-28,-8,56,true))}`,
  mon: `${box(0,0,480,92,'#534677')}${place(241,43,1.08,-10,phone('monday'))}
    ${place(63,48,.67,24,pads)}${place(427,56,.8,20,manga(6))}`,
};

export const call = {
  opening: `${room()}${place(151,113,1,-7,bag)}${place(312,111,.92,15,manga(6))}
    ${place(434,114,.79,-7,phone('alert'))}${place(568,150,1.4,0,pot)}`,
  choice: `${desk()}${place(69,136,.88,30,pads)}${place(262,100,1.05,-12,manga(6))}
    ${place(400,97,.99,12,phone('tonight')+buzz)}${place(594,39,1.1,0,mug)}`,
  branches: [
    `${lampLight}${place(258,161,.92,18,work)}${place(361,146,.86,42,pen)}
      ${place(440,110,.91,-14,phone('talk'))}${place(576,113,.92,-33,manga(6))}`,
    `${desk()}${place(260,109,1,-6,spread())}${place(480,105,.88,8,phone('chat'))}
      ${place(57,45,.95,-18,mug)}${place(603,51,1,14,pot)}`,
  ],
  game: `${desk()}${place(89,89,1.4,-22,pads)}${place(323,98,1,-11,phone('log'))}
    ${place(533,87,1.15,23,manga(6))}`,
  result: `${base('#242449','#665795')}${waveform(116,104,1.85,'#9e94cc')}${waveform(520,105,2,mint)}
    ${place(316,105,1,8,phone('talk'))}${gleam(414,33,1.3)}${gleam(229,153,.87)}`,
  // In order: finish homework late, pretend to sleep, ten minutes, decline, talk about Monday.
  outcomes: [
    `${desk()}${place(115,73,1.42,-23,phone('talk'))}${place(347,123,1.22,7,work)}
      ${place(481,104,1.3,18,pen)}${place(588,84,1,12,mug)}`,
    `${bed(false)}${place(114,100,.9,-16,phone('mute'))}${place(357,99,1.05,4,spread(true))}
      ${place(578,113,.73,18,pads)}`,
    `${desk(true)}${place(52,93,.86,16,mug)}${place(223,98,1,12,phone('duration'))}
      ${place(481,95,1.12,-9,spread())}`,
    `${door}${place(224,99,1.03,-12,phone('ring')+buzz)}${place(77,163,.86,3,towels)}`,
    `${lampLight}${place(262,122,.82,-18,manga(6))}${place(410,110,.88,10,phone('chat'))}
      ${place(552,147,.91,0,mug)}`,
  ],
  perspectives: [
    `${consoleDesk}${place(377,102,.98,14,phone('talk',true))}${place(553,100,.9,35,pads)}`,
    `${room()}${place(144,151,1.01,-11,phone('talk',true))}${place(352,90,1.16,0,video)}
      ${place(544,163,.76,6,controller)}`,
    `${desk()}${place(63,91,1.29,-22,controller)}${place(323,120,1.5,-8,phone('type',true))}
      ${place(536,47,1,25,pen)}${place(596,130,1.15,-16,mug)}`,
    `${base('#292644','#975271')}${place(320,96,.96,6,phone('dial',true))}
      ${repeat(5,i=>place([66,138,210,430,542][i],147-(i%2)*92,.68+i*.07,0,disk(0,0,28,'#bd5167')+handset))}`,
    `${room()}${place(46,85,.86,0,books)}${place(211,149,.8,5,controller)}
      ${place(418,112,.83,-15,phone('chat',true))}${place(584,163,1.22,-2,pot)}`,
  ],
  later: [
    `${door}${place(245,110,1.25,22,inlineMic)}${place(35,137,1,-16,work)}
      ${lines('M372 153l20 9M375 130l21-5M365 105l18-11',ivory,4)}`,
    `${school(place(95,151,.89,3,deskChair)+place(466,127,.95,-4,deskChair)+place(448,154,1.9,0,table))}
      ${place(319,120,.84,-10,manga(7))}${place(561,158,.86,57,pen)}`,
    `${shop}${place(185,129,1.16,-10,phone('chat'))}${place(559,189,.88,0,bag)}`,
    `${bed(true)}${place(191,111,.91,71,phone('off'))}`,
    `${lampLight}${place(113,146,.85,23,pads)}${place(329,105,.98,-7,manga(7))}
      ${place(464,106,.89,11,phone('alert'))}${place(547,70,.88,0,books)}`,
  ],
  answer: [
    `${desk(true)}${place(65,159,1.23,22,work)}${place(248,67,1.1,15,pen)}
      ${place(345,103,1.37,-10,alarm)}${place(552,75,.99,-19,pads)}`,
    `${desk(true)}${place(196,91,1,-16,manga(6))}${place(345,101,.96,7,manga(7))}
      ${place(497,95,1.67,13,dog)}${place(568,136,.89,-12,ball)}`,
    pathMap,
    school(place(89,136,.92,0,deskChair)+place(89,142,.97,0,table)+place(448,165,.91,-8,deskChair)+
      place(483,181,1.13,0,table)+place(579,161,.7,0,bag)),
    `${base('#393866','#746197')}<path d="M0 0H362L284 200H0Z" fill="#a15d79"/>
      ${place(131,94,.94,-19,phone('monday'))}${place(509,106,.94,19,phone('chat',true))}
      ${waveform(319,98,1.86,ivory)}${gleam(266,33,1)}${gleam(344,166,.9)}`,
  ],
};
