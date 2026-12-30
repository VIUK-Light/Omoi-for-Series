// 「昨日の三万円」 640 × 200. The same small apartment, from three seats at the table.
const place = (x, y, scale, angle, art) =>
  `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">${art}</g>`;
const times = (n, draw) => Array.from({ length: n }, (_, i) => draw(i)).join('');
const gradient = (id, top, bottom) => `
  <defs><linearGradient id="${id}" x2="0" y2="1">
    <stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/>
  </linearGradient></defs>`;
const wall = (a, b) => `${gradient('wall',a,b)}<path fill="url(#wall)" d="M0 0h640v200H0Z"/>`;
const shadow = (x, y, w, h) =>
  `<ellipse fill="#472d51" opacity=".26" cx="${x}" cy="${y}" rx="${w}" ry="${h}"/>`;
const light = `
  <path fill="#fff4b6" opacity=".48" d="M23 200 235 0h137L160 200ZM189 200 401 0h227L416 200ZM442 200 640 12v25L467 200Z"/>`;
const wood = `
  ${wall('#b9604e','#f9b477')}
  <path d="m-5 44 646-37M0 134l640-40M0 223l650-45" fill="none" stroke="#994652" stroke-width="2.5" opacity=".46"/>
  <path d="m0 48 640-37M0 138l640-40M0 227l650-45" fill="none" stroke="#f7c68e" stroke-width="2.5" opacity=".6"/>
  <path d="m15 81 119-6m286 55 106-6m20 27 92-6m-343 16 60-3M121 16l161-10" stroke="#f8c78c" stroke-width="3" stroke-linecap="round" opacity=".5"/>`;
const glints = `
  <path fill="#fffbd1" d="m111 41 3-10 3 10 8 3-8 2-3 10-3-10-8-2ZM496 32l2-7 2 7 6 2-6 2-2 7-2-7-6-2Z"/>
  <g fill="#fffad0"><circle cx="159" cy="15" r="2"/><circle cx="146" cy="70" r="3"/><circle cx="522" cy="56" r="2"/><circle cx="470" cy="14" r="2"/></g>`;
const leaves = `
  <path d="M10 95Q39 11 102-7M38 46 19 1m-2 71L1 55m66-33 32 6" fill="none" stroke="#47685c" stroke-width="4"/>
  <path d="M26 61Q41 34 80 52 47 87 26 61ZM52 30Q26 31 35-9 61-4 52 30ZM7 91Q-12 45 11 38q13 24-4 53Z" fill="#286665"/>
  <path d="M38 45Q7 51 7 13q26 0 31 32Zm21-18Q93 2 119 29 69 42 59 27ZM8 94Q34 60 52 79T8 94Z" fill="#5b9170"/>
  <path d="M77 4q12-26 46-9Q89 15 77 4ZM44 53l29 1-22 4Z" fill="#b1c567"/>`;
const plant = `
  ${shadow(-12,10,48,10)}
  <path d="M-8-26Q-45-45-34-88-2-74-8-26ZM-4-28Q-10-93 29-94 29-59-4-28Z" fill="#277876"/>
  <path d="M-4-34Q4-71 52-65 41-35-4-34ZM-8-30Q-51-17-58-52-23-58-8-30Z" fill="#68a363"/>
  <path d="M-3-42q-5-31 15-44M0-37l43-25" fill="none" stroke="#bed074" stroke-width="3"/>
  <path fill="#fbca91" d="M-37-38h68l-9 48h-51Z"/><path fill="#d27660" d="M-37-38h53L-8 10h-21Z"/>
  <path stroke="#f19468" stroke-width="10" d="M-41-38h76"/>`;
const clock = hour => `
  ${shadow(-11,51,68,10)}
  <path stroke="#663f54" stroke-width="9" d="m-23 29-13 25m59-25 13 25"/>
  <circle cx="-6" r="53" fill="#8a4553"/><circle r="53" fill="#ee6852"/><circle r="45" fill="#fff1c8"/>
  ${times(12,i=>`<path transform="rotate(${30*i})" stroke="#b58a6d" stroke-width="3" d="M0-39v6"/>`)}
  <path d="M0 0v-29M0 0 ${hour===9?'-24 0':'-20 -12'}" stroke="#373657" stroke-width="6" stroke-linecap="round"/>
  <circle r="5" fill="#ee6852"/><path d="M-37-26Q-6-65 35-28" stroke="#fff9cf" opacity=".55" stroke-width="4" fill="none"/>`;
const tea = `
  ${shadow(-18,49,68,15)}
  <path d="M39-12q42-9 32 21T34 31" fill="none" stroke="#f8ecbf" stroke-width="12"/>
  <path d="M-48-23H48L43 28Q41 53 0 53T-43 28Z" fill="#5d9996"/>
  <path d="M-5-10h52L43 28Q42 50-4 53Z" fill="#bfe3bf"/>
  <ellipse rx="48" ry="22" cy="-23" fill="#fff7d8"/>
  <ellipse rx="41" ry="16" cy="-22" fill="#7c3a39"/>
  <path d="M-34-15q28-21 71-2-29 21-71 2Z" fill="#ae5837"/>
  <path d="M-3-13q20 0 29-7" fill="none" stroke="#ffbc70" stroke-width="3" stroke-linecap="round"/>`;
const note = `
  <path d="M-110-51H110V51H-110Z" fill="#dee1b1" stroke="#6e9277" stroke-width="2"/>
  <path d="M-101-43H101V43H-101Z" fill="#bad4aa" stroke="#71a186" stroke-width="3"/>
  <path d="M-94-34h55m-55 7h34m-34 7h21m119 52h46" stroke="#507e70" stroke-width="4"/>
  <ellipse cx="-8" rx="32" ry="38" fill="#e9e6bc"/>
  <circle cx="-73" cy="9" r="13" fill="none" stroke="#79a985" stroke-width="5"/>
  <path fill="#699882" d="M40 28q0-13 13-19l1-6q-8-9-5-24t19-14q16 2 15 16l-3 17-7 11q19 7 19 19Z"/>
  <path d="M53-6h10m5 0h11" stroke="#417870" stroke-width="3"/>`;
const envelope = `
  <path d="M-148 40 88 41 114 56 90 78H-166Z" fill="#743955" opacity=".38"/>
  <rect x="-127" y="-37" width="254" height="106" rx="3" fill="#d78b50"/>
  ${place(-3,-37,1,-8,note)}${place(1,-33,1,7,note)}${place(0,-22,1,0,note)}
  <path fill="#ffdf9f" d="m-127-37 126 55 128-55V69h-254Z"/>
  <path fill="#e9b074" d="M-127 69 0 7 127 69Z"/>
  <path fill="#fff0c5" d="M-127 69 0 12 127 69Z"/>`;
const bill = `
  <rect x="-90" y="-45" width="180" height="90" rx="2" fill="#fff6cf"/>
  <path d="M-82-34h89m-89 9h36m12 0h64m-112 13h40m-40 9h65m-65 29h55" stroke="#7a8c81" stroke-width="4"/>
  <path d="M50-43v84" fill="none" stroke="#936861" stroke-width="2" stroke-dasharray="5 3"/>
  <path d="M-82 7H39v28H-82ZM58 9h24v24H58ZM59-28h22v17H59Z" stroke="#db6350" stroke-width="3" fill="none"/>
  <path d="M-77 15h61m6 0h40m-45 11h45m29-27h23" stroke="#c07f67" stroke-width="4"/>`;
const markedBill = `${bill}
  <path d="M-6-14h33M-6-5h46" stroke="#c3524c" stroke-width="5"/>`;
const pencil = `
  <path d="M-71 0-49-7v14Z" fill="#ffedaf"/><path d="M-72 0-62-3v6Z" fill="#4c3645"/>
  <path fill="#246d77" d="M-49-7H71V7H-49Z"/><path stroke="#88bea0" stroke-width="4" d="M-49-4H70"/>
  <path stroke="#fcc079" stroke-width="6" d="M57-7V7"/>`;
const phone = screen => `
  <rect x="-58" y="-94" rx="15" width="110" height="196" fill="#30304e"/>
  <rect x="-54" y="-97" rx="15" width="110" height="196" fill="#516381"/>
  <rect x="-49" y="-92" rx="12" width="100" height="184" fill="#fffae2"/>
  ${screen}
  <path d="M-15-85H13" stroke="#262944" stroke-width="5" stroke-linecap="round"/>
  <path d="M-13 86H13" stroke="#62657e" stroke-width="3" stroke-linecap="round"/>`;
const memo = newLoan => phone(`
  <path d="M-48-67h98" stroke="#f7ba65" stroke-width="8"/>
  ${times(3,i=>`<g transform="translate(-30 ${i*34-44})">
    <path d="M17-4h49M17 3h33" fill="none" stroke="#749393" stroke-width="4"/>
    <circle r="8" stroke="${i%2?'#df6653':'#73b9a7'}" fill="none" stroke-width="3"/>
  </g>`)}
  ${newLoan ? '<path d="M-13 54h49M-13 61h33" stroke="#749393" stroke-width="4"/>' : ''}`);

// Kitchen: a mint tiled wall, one bright window and two wooden chairs.
const windowView = `
  <path fill="#a1d9d6" d="M162 0H505v102H162Z"/>
  <path d="M162 34q17-12 40-8 24-24 59-3 19-6 38 9Zm191-19q20-13 37-11t34 9Z" fill="#fffbdb"/>
  <path d="M159 82q26-35 47-22 17-19 35-9 40-27 64 19 19-13 36-7 11-18 37-8 29-36 74 0l54 7v40H159Z" fill="#88b688"/>
  <path d="M159 87q31-18 59 2 25-22 42-13 20-4 31 9 25-6 49 5 28-23 72-15 53-33 95 7v21H159Z" fill="#5b9c88"/>
  <path d="M157 0v103h352V0M322 0v100" fill="none" stroke="#407882" stroke-width="10"/>
  <path d="M165 0v96h336V0M330 0v96" fill="none" stroke="#fff4c5" stroke-width="7"/>
  <path d="M145 102H526" stroke="#438084" stroke-width="12"/>
  <path d="M145 99H526" stroke="#ffdfa2" stroke-width="7"/>
  <path d="M136 0h58l9 46-33 52 4-52ZM471 0h69l-21 51 8 50-40-51Z" fill="#fbf3c6"/>
  <path d="M151 0h18l23 47-22 51 6-51ZM487 0h11l10 50 19 51-31-51Z" fill="#efbc84"/>`;
const chair = `
  <path fill="none" stroke="#78444a" stroke-width="13" d="M-76 66V-15q0-10 11-10H65q11 0 11 10v81M-42-20v78m42-78v78m42-78v78"/>
  <rect x="-83" y="-29" width="166" height="25" rx="7" fill="#96534c"/>
  <path d="M-79-25H81" stroke="#f6b579" stroke-width="5"/>`;
const kitchen = `
  ${wall('#4a8990','#b4d7ae')}
  <path d="M0 36h640M0 81h640M42 0v123M90 0v128m476 0V0m48 0v128" stroke="#b4d6bb" stroke-width="2" fill="none" opacity=".5"/>
  ${windowView}${place(437,91,.7,0,plant)}
  ${place(115,111,.89,0,chair)}${place(525,108,1,0,chair)}
  <path fill="#c77b58" d="M0 130H640v70H0Z"/>
  <path fill="#ffda8f" d="M171 130h190l-100 70H35ZM390 130h106l-49 70H285Z"/>
  <path stroke="#ac5a50" stroke-width="2" opacity=".46" d="M0 169h640"/>
  <path opacity=".24" d="M325 0h122L312 131H161Z" fill="#fff7bc"/>`;
const skyline = `
  ${times(13,i=>`<g transform="translate(${i*54-18} ${62+(i*37)%60})">
    <path d="M0 0h52v135H0Z" fill="${i%2?'#323a67':'#464576'}"/>
    <path d="M8 12h34M8 28h34M8 44h34" stroke="${i%3?'#776591':'#ffc187'}" stroke-dasharray="9 6" stroke-width="6"/>
  </g>`)}
  <path d="M0 142Q60 97 100 140T200 112q24-26 69 15 34-18 91 13 39-35 74-12 41-24 77 7 38-42 68-12 36-37 61 0v77H0Z" fill="#252c52"/>`;
const night = `
  ${wall('#253667','#e0968d')}
  <circle cx="425" cy="48" r="28" fill="#ffe6ae"/>
  <path d="M0 29Q334 112 640 8M0 39Q334 122 640 18" stroke="#47456c" stroke-width="2" fill="none"/>
  ${skyline}
  <path d="M0 0h100v175H0ZM552 0H640V200H552ZM245 0h16v174h-16Z" fill="#141f3d"/>
  <path fill="#414264" d="M0 159H640v41H0Z"/><path fill="#756182" d="M0 159H640v7H0Z"/>`;
const cupboard = `
  ${wall('#304f59','#bc9068')}
  <path d="M21 0H59v200H21ZM548 0h26v200h-26Z" fill="#904949"/>
  <path fill="#ffbc7e" d="M20 0h9v200h-9ZM545 0h9v200h-9Z"/>
  ${times(8,i=>`<rect x="${63+i*17}" y="${12+i*9%30}" width="15" height="140" rx="2" fill="${['#477b72','#cc7350','#ffe1a2','#5a555f'][i%4]}"/>`)}
  <path fill="#ffcd89" d="M0 134H640v40H0Z"/>
  <path fill="#ad5c48" d="M0 166H640v22H0Z"/>
  <path d="M205 138h179l47-27 16-56h-90Z" fill="#815263" opacity=".52"/>
  <path fill="#ef9c69" d="M237 138l12-87 171-17 15 104Z"/>
  <path fill="#faf1c5" d="M260 131l-4-85 172-22 22 107Z"/>
  <path d="M269 54l146-18m-147 29 156-20" stroke="#8e9786" stroke-width="4"/>
  ${place(366,99,1,-3,bill)}
  ${place(502,130,.73,0,plant)}
  <path d="M421 0h97L305 177H145Z" fill="#fff4be" opacity=".12"/>`;
const barley = `
  <path d="M-33-68H33L26 58Q5 68-26 58Z" fill="#e0fff2" opacity=".85"/>
  <path d="M-27-35H27L22 52Q3 59-21 52Z" fill="#a54f2b"/>
  <ellipse rx="27" ry="6" cy="-35" fill="#eb933a"/>
  <path d="M-24 3H25L21 51Q0 58-21 51Z" fill="#d67733"/>
  <path d="M-18-22l23-6 6 22-22 6Zm36 7L5-8l12 16Z" fill="#ffd570" opacity=".65"/>
  <ellipse rx="33" ry="7" cy="-68" fill="none" stroke="#ffffe2" stroke-width="3"/>
  <path d="M-21-56l2 56M21 32l-1 14" stroke="#fff7c5" stroke-width="5" stroke-linecap="round" opacity=".86"/>`;
const fridge = `
  ${wall('#437781','#a9d2b1')}
  <path fill="#243458" d="M22 0H262v182H22Z"/>
  <path d="M44 0h198v168H44Z" fill="#426180"/>
  <path d="M50 100h150v28H50Z" fill="#273c58"/>
  <path d="M65 18h128v75H65Z" fill="#282645"/>
  <path d="M70 23h118v65H70Z" fill="#6ccece"/>
  <path d="M70 76 107 43 142 70 166 51 188 77v11H70Z" fill="#74a16e"/>
  <path d="M91 25 149 88H123L70 33V23Z" fill="#f7ffcf" opacity=".18"/>
  <path d="M244 0h167l-12 200H244Z" fill="#326165"/>
  <path fill="#b2ded1" d="M265 0h159l-13 200H265Z"/>
  <path fill="#fff7c5" d="M294 0h130l-13 200H294Z"/>
  <path d="M301 71H420M301 150h119" stroke="#84bcaf" stroke-width="7"/>
  <path fill="#84b287" d="M316 66V5h34l8 61ZM366 67V26h27v41Zm-56 77V90h101v54Z"/>
  <path d="M445 0H640v200H396Z" fill="#6b9b96"/>
  <path d="M472 0H640v200H414Z" fill="#cde2bb"/>
  <path fill="#d99863" d="M0 167H640v33H0Z"/>
  ${shadow(401,180,97,10)}
  ${place(450,113,1.13,0,barley)}
  <path fill="#336f6c" d="M519 37h40v28l19 14v89h-80V79l21-18Z"/>
  <path fill="#f4dfa0" d="M503 96h70v47h-70Z"/>
  <path d="M526 74h-7l10-17V36h7" stroke="#d2e7ad" stroke-width="5" fill="none"/>
  <path d="M517 34h45" stroke="#207673" stroke-width="15"/>`;
const overnight = `
  ${wall('#334271','#bc8a92')}${skyline}
  <circle cx="260" cy="37" r="21" fill="#ffebbc"/>
  <path d="M0 147h310v53H0Z" fill="#54537b"/>
  ${place(156,99,1.18,0,clock(10))}
  <path d="M0 0H380L275 200H0Z" fill="#344d87" opacity=".28"/>
  <path d="M366 0h274v200H273Z" fill="#f7df90"/>
  <path d="M366 0h274v116H313Z" fill="#87ccc5"/>
  <path d="M329 81q37-22 65-8 45-28 83 2 21-24 62-16 39-37 101-4v75H306Z" fill="#679d80"/>
  <circle cx="593" cy="27" r="21" fill="#fff9b1"/>
  <path d="M366 0 273 200M306 129h334" stroke-width="6" stroke="#fff5ce"/>
  ${place(471,99,1.18,0,clock(9))}${glints}`;


// Siblings' room and the little blue car. Use the exact same view for the TV and the photo.
const room = `
  ${wall('#3d546f','#83a69a')}
  <path d="M405 0h235v118H405Z" fill="#9be0d3"/>
  <path d="M424 0v110h191V0M513 0v110" stroke="#fff3cd" stroke-width="8" fill="none"/>
  <path d="M367 0h80l10 120H341ZM591 0h60v130h-76Z" fill="#3b897d"/>
  <path d="M369 0h25l-20 120h-25ZM628 0h22v136h-31Z" fill="#29646b"/>
  <path d="M425 32h12l13 88h-18Z" fill="#7eb898"/>
  <path d="M0 0h77v124h-77Z" fill="#243553"/>
  ${times(4,i=>`<path fill="${['#76989b','#855066','#ffac60','#df7165'][i]}" d="M${i*16} ${25+i*4}h14v93H${i*16}Z"/>`)}
  <path d="M0 115H640v85H0Z" fill="#ad7557"/>
  <path d="M403 0h166L336 200H86Z" fill="#ffe99b" opacity=".26"/>`;
const pad = `
  ${shadow(0,33,89,17)}
  <path d="M-36-33h72q25-13 38 31L83 32Q81 67 43 31L31 20h-62l-15 14Q-83 64-82 30l12-42q11-33 34-21Z" fill="#272c4a"/>
  <path d="M-38-37Q-60-44-69-8l-9 33q3 16 31-9H43l22 12q11 4 10-10l-9-30Q60-42 38-37Z" fill="#4f5980"/>
  <path stroke="#f0e6ba" stroke-width="7" d="M-59-11h24m-12-12V1"/>
  <circle cx="-22" cy="3" r="11" fill="#1e2c49"/><circle cx="24" cy="3" r="11" fill="#1e2c49"/>
  <circle cx="45" cy="-20" r="5" fill="#62d3b8"/><circle cx="54" cy="-9" r="5" fill="#ff9467"/>`;
const headset = `
  ${shadow(-14,41,107,19)}
  <path d="M-72 11Q-85-76 0-76T70 17" fill="none" stroke="#1c2941" stroke-width="23"/>
  <path d="M-75-13Q-68-81 0-81T74-11" fill="none" stroke="#f8c16b" stroke-width="8"/>
  ${[-1,1].map(s=>`<g transform="scale(${s} 1) rotate(12)">
    <rect x="58" y="-19" width="44" height="79" rx="17" fill="#242842"/>
    <rect x="57" y="-18" width="13" height="72" rx="6" fill="#42788a"/>
    <rect x="82" y="-7" width="28" height="52" rx="13" fill="#f17859"/>
  </g>`).join('')}
  <path d="M94 45Q78 79 37 67" fill="none" stroke="#242842" stroke-width="6"/>
  <rect x="21" y="59" width="31" height="16" rx="8" fill="#292d47"/>`;
const car = `
  <path d="M-58 14v-28h9v-18h68v9h10v11H51V0h7v19H-56Z" fill="#163873"/>
  <path d="M-54-7h103V6h7v6H-54Z" fill="#2876cd"/>
  <path d="M-48-29h65v8h8v10h-76v-12h3Z" fill="#318ddd"/>
  <path d="M-39-24h24v13h-26Zm34 0H9v7h9v6H-5Z" fill="#c3f3ec"/>
  <path d="M-56-5h9V8h-9Z" fill="#f66c4e"/><path d="M40-7h12v10H40Z" fill="#ffe588"/>
  <path fill="#152456" d="M-42-6h12V0h10v6h-14V1h-8Z"/>
  ${[-32,33].map(x=>`<g transform="translate(${x} 17)">
    <path d="M-12-7h5v-5H7v5h5V7H7v5H-7V7h-5Z" fill="#192338"/><rect x="-5" y="-5" width="10" height="10" fill="#b7c7d4"/>
  </g>`).join('')}`;
const town = `
  <path d="M-162-82h324v164h-324Z" fill="#6dcee4"/>
  <path d="M-162-3h22v-22h40v17h27v38h114V-9h38v-14h37v14h46v91h-324Z" fill="#58ac73"/>
  <path d="M-88 47V-43h127v90Z" fill="#ffe29d"/>
  <path d="M-102-34v-11h17v-12h20v-12H12v12h20v12h20v11Zm6 39V-6H48V5Z" fill="#c45643"/>
  ${[-73,-29,5].map(x=>`<path fill="#52758d" d="M${x}-26h17v16h-17Z"/>`).join('')}
  <path d="M-162 39h324v43h-324Z" fill="#f4c282"/>
  <path d="M-40 42V9h25v33ZM2 31V12h25v19Z" fill="#6f5160"/>
  ${place(89,26,.96,0,car)}
  <path d="M-151-55h24v-13h38v14h12v8h-74ZM82-53h17v-7h22v9h14v8H82Z" fill="#fffbd8"/>`;
const tv = `
  <path fill="#20223d" d="M-175-92h350V96h-350Z"/>
  <path stroke="#19223a" stroke-width="11" d="m-118 94-20 16m256-16 20 16"/>
  ${town}`;
const photo = `
  <rect x="-180" y="-92" width="360" height="187" rx="21" fill="#343253" stroke="#5b657c" stroke-width="6"/>
  ${town}
  <ellipse cx="-32" cy="-44" rx="95" ry="29" fill="#fffbe3" opacity=".84"/>
  <path d="M-94-82h66l74 164H-22Z" fill="#fffbe5" opacity=".18"/>
  <path d="M-30 74H23" stroke="#fffced" stroke-width="4" stroke-linecap="round"/>`;
const coin = (x,y,outer,inner) => `
  ${shadow(x-5,y+8,16,10)}
  <ellipse cx="${x}" cy="${y+4}" rx="16" ry="11" fill="${outer}"/>
  <ellipse cx="${x}" cy="${y}" rx="16" ry="11" fill="${inner}"/>
  <ellipse cx="${x}" cy="${y}" rx="12" ry="8" stroke="${outer}" stroke-width="1.5" fill="none"/>`;
const copper = (x,y)=>coin(x,y,'#a04c47','#f8a066');
// ¥1,600 on the desk: 2 × 500, 3 × 100 and 30 × 10.
const savings = `
  ${coin(-23,0,'#9a7954','#ffdf77')}${coin(22,0,'#9a7954','#ffdf77')}
  ${times(3,i=>coin(-33+i*33,35,'#73778b','#e9f1f1'))}
  ${times(3,i=>times(10,j=>copper(80+j*34,-12+i*29)))}`;
const pig = `
  <path d="M62 7q28 7 28-11t-12-7q-8 6 6 16t18-9" fill="none" stroke="#f77f78" stroke-width="6"/>
  <rect x="-46" y="25" width="24" height="38" rx="9" fill="#b5575c"/>
  <rect x="21" y="29" width="24" height="34" rx="9" fill="#b5575c"/>
  <ellipse rx="71" ry="52" fill="#f98982"/>
  <path d="M-70-4Q-59-53 8-51q43 2 55 37-12 42-75 41T-70-4Z" fill="#ffae95"/>
  <ellipse cx="-71" cy="7" rx="20" ry="15" fill="#ec776f"/>
  <path fill="#dc665e" d="M-49-29q2-38 26-26l-7 29Z"/>
  <path d="M-78 3v8m10-8v8" stroke="#833b54" stroke-width="5"/>
  <circle cx="-47" cy="-10" r="5" fill="#3b3252"/>
  <path d="M-6-38H23" stroke="#753b50" stroke-width="5" stroke-linecap="round"/>
  <path d="M24-31q17 2 22 12" stroke="#ffebba" stroke-width="7" stroke-linecap="round" fill="none"/>`;
const pigDesk = `
  ${wood}${light}
  ${shadow(259,143,138,25)}
  ${place(235,91,1.31,-161,pig)}
  <ellipse cx="264" cy="33" rx="41" ry="12" transform="rotate(19 264 33)" fill="#733857"/>
  <ellipse cx="114" cy="120" rx="43" ry="16" fill="#3d3958"/>
  <path fill="#699e95" d="M430 166 589-7l26 22-159 173Z"/>
  <path stroke="#e6f2bd" stroke-width="8" stroke-dasharray="2 8" d="m452 180 157-170"/>
  ${times(3,i=>coin(478+i*37,172,'#73778b','#e9f1f1'))}
  ${times(8,i=>copper(72+i*48,159+(i*7%19)))}
  ${coin(402,90,'#9a7954','#ffdf77')}${coin(349,120,'#9a7954','#ffdf77')}`;


// The four replies and the extra question each leave something different behind.
const wallet = `
  ${shadow(-11,54,108,15)}
  <rect x="-98" y="-36" width="196" height="90" rx="9" fill="#864d46"/>
  ${place(0,-24,.83,-3,note)}
  <rect x="-98" y="-16" width="196" height="79" rx="9" fill="#2b6368"/>
  <rect x="-91" y="-9" width="182" height="65" rx="6" fill="none" stroke="#ffbd73" stroke-width="2" stroke-dasharray="4 3"/>
  <path fill="#f08a5a" d="M100 4H64Q45 24 64 41h36Z"/><circle cx="72" cy="22" r="7" fill="#ffe593"/>`;
const eggs = `
  ${wall('#44677a','#80ac98')}
  <path d="M0 106H640v94H0Z" fill="#d18a63"/>
  <path d="M-20 138H370L238 200H-20Z" fill="#455061"/>
  <path d="M184 119 426 54" stroke="#343247" stroke-width="27" stroke-linecap="round"/>
  <ellipse cx="161" cy="136" rx="145" ry="56" fill="#33354b"/>
  <ellipse cx="161" cy="117" rx="146" ry="55" stroke="#78938f" stroke-width="7" fill="#252c40"/>
  <ellipse cx="161" cy="121" rx="131" ry="40" fill="#ba6338"/>
  ${times(10,i=>`<path d="M${68+i*15} 95q-40 12 13 25t-9 25" stroke="${i%2?'#fbb74f':'#f69345'}" fill="none" stroke-width="9" stroke-linecap="round"/>`)}
  <path d="M80 116l36-13-6 24Zm84 13 39-9-13 15Zm43-21 24-14 7 20Z" fill="#98bd65"/>
  <path d="M101 61Q79 41 111 8m59 65Q141 53 171 35m54 20q-13-15 6-44" stroke="#fff7cf" stroke-linecap="round" stroke-width="10" fill="none" opacity=".39"/>
  ${shadow(457,174,115,15)}
  <path fill="#e9d4a0" d="M384 134h196l-13 37H398Z"/>
  ${[440,520].map(x=>`<ellipse fill="#fff4ce" cx="${x}" cy="121" rx="34" ry="46"/>
    <path d="M${x-22} 87q-17 70 51 59l-5 13h-51Z" fill="#f0c28f"/>`).join('')}
  <path d="M382 139h199l-14 36H397Z" fill="#8caf96"/>
  <path d="M382 139h199" fill="none" stroke="#c0ddad" stroke-width="8"/>
  <path d="M293 0h177L361 200H173Z" fill="#fff8c8" opacity=".13"/>`;
const meal = `
  <rect x="-135" y="-36" width="266" height="95" rx="13" fill="#954d42"/>
  <ellipse rx="57" ry="20" cx="-49" cy="31" fill="#613849"/>
  <path fill="#fff9d6" d="M-100-12q10-39 23-31 22-16 42-6 29-2 36 37Z"/>
  <path fill="#9ccbc1" d="M-101-12H1Q-12 53-85 28Z"/>
  <path d="M-96-4H-4m-87 12h81" stroke="#44848c" stroke-width="4"/>
  <path d="M16-6h92Q98 36 63 36T16-6Z" fill="#462e39"/>
  <ellipse cx="62" cy="-6" rx="43" ry="12" fill="#ba5f34" stroke="#733643" stroke-width="4"/>
  <path d="M36-6h17m12-2h11" stroke="#ffdd8a" stroke-width="6"/>
  <path d="M-40 42h155m-155 10h155" stroke="#f5b365" stroke-width="4"/>`;
const genkan = `
  ${wall('#713e4a','#dd764b')}
  <path fill="#393659" d="M8 0H361v159H8Z"/>
  <path fill="#68455a" d="M32 0H333v140H32Z"/>
  <path d="M102 0v143M210 0v143" stroke="#5d3949" stroke-width="4"/>
  <path d="M54 46h67" stroke="#e4a969" stroke-width="11" stroke-linecap="round"/>
  <path fill="#f9bf70" d="M253 0h41v78h-41ZM0 143H640v57H0Z"/>
  <path d="M0 142h302l-102 58H0Z" fill="#b76d54"/>
  <path d="M310 133 506 0h73L393 150Z" fill="#ffcd79" opacity=".42"/>
  ${shadow(383,182,133,15)}
  <path fill="#fff3cc" d="M402 42V12h69v30l27 25v96h-98Z"/>
  <path fill="#6da7ba" d="M405 20h64l25 36h-64Zm30 54h62v59h-62Z"/>
  <path fill="#f79b53" d="M324 129 311 53q-8-35 39-39 31-4 48 30l13 78Z"/>
  <path fill="#ffedaf" d="M324 85q-6-35 30-39t49 33l10 59-82 10Z"/>
  <path fill="#fff3d3" opacity=".92" d="M286 74q34 32 126 18l60-12 45-26-13 113q-39 32-195 7Z"/>
  <path d="M306 93Q330-53 384 99M439 97q86-148 63 19" fill="none" stroke="#fff6d5" stroke-width="10"/>
  <path d="m316 101 34 74-30-13Zm163-1-19 77 40-37Z" fill="#e3bfa0"/>`;
const jobPage = `
  <path fill="#ffeab8" fill-rule="evenodd" d="M-176-108H172v216h-348ZM-155-60V65H32V-60Z"/>
  <path stroke="#c57756" stroke-width="17" d="M-160-81H151"/>
  <path stroke="#977665" stroke-width="5" d="M-155 77H32M-155 88H-32"/>
  ${times(11,i=>`<path d="M48 ${-57+i*14}h${i%3?102:70}" stroke="#927669" stroke-width="6"/>`)}`;
const jobPageClipping = `<path fill="#fff1c1" d="M-94-62H93V62H-94Z"/>
    <path fill="#cb6553" d="M-84-53H81v22H-84Z"/>
    <path d="M-82-19h73m-73 14H2m-84 14h63m-63 13H5m-87 19H79" stroke="#8c7a62" stroke-width="6"/>
    <path fill="#609c97" d="M21-22h60v52H21Z"/>
    <path d="M24-12h54m-54 21h54" stroke="#f7cd7e" stroke-width="7" stroke-dasharray="8 2"/>`;
const scissors = `
  <path d="M0 3-25-113-30-89 2 12ZM0 3 25-110 29-97 4 15Z" fill="#b6d1ce"/>
  <path d="M-25-103 0 3 25-106" stroke="#f0f3d7" stroke-width="4" fill="none"/>
  <path d="M0 0-23 29m23-29 23 29" stroke="#426675" stroke-width="10"/>
  <ellipse cx="-23" cy="43" rx="18" ry="23" stroke-width="10" stroke="#317786" fill="none"/>
  <ellipse cx="23" cy="43" rx="18" ry="23" stroke-width="10" stroke="#317786" fill="none"/>
  <circle r="5" fill="#385169"/>`;
const form = column => `
  <rect x="-120" y="-83" width="240" height="166" rx="4" fill="#fff7d6"/>
  <path d="M-105-64h68m6 0h23" stroke="#497580" stroke-width="9"/>
  <path d="M-104-49h209v18h-209Z" fill="#a9d4bd"/>
  ${times(6,i=>`<path d="M-105 ${-31+i*20}h210" stroke="#a2ad94" stroke-width="2"/>`)}
  ${times(8,i=>`<path d="M${-105+i*30}-49V69" stroke="#a2ad94" stroke-width="1.5"/>`)}
  <ellipse cx="${column}" cy="1" rx="12" ry="8" stroke="#dc513d" stroke-width="3.5" fill="none" transform="rotate(-8 ${column} 1)"/>`;
const checkout = `
  ${wall('#4c7984','#e5bb82')}
  <path stroke="#ffe8ab" stroke-width="9" d="M10 4h190m249 0h169"/>
  ${times(3,i=>`<g transform="translate(0 ${i*37+24})">
    ${times(26,j=>`<rect x="${j*25}" y="${j%3*3}" width="22" height="31" rx="3" fill="${['#dd7750','#e6c068','#93b6a0','#719f89','#b45752'][(j*i+j+i)%5]}"/>`)}
    <path d="M0 32h640" stroke="#576972" stroke-width="8"/>
  </g>`)}
  <path d="M0 131h640v69H0Z" fill="#406679"/>
  <path d="M0 133h640v29H0Z" fill="#a8cec8"/>
  <path d="M303 64h53v89h-53Z" fill="#242b48"/>
  <rect x="221" y="12" width="201" height="102" rx="8" fill="#34445d"/>
  <path fill="#8cdec6" d="M232 22h178v80H232Z"/>
  <path stroke="#468c89" stroke-width="9" d="M249 40h115m-115 16h61m21 0h53m-42 25h41"/>
  <path d="M217 132h220l28 51H191Z" fill="#e2debc"/>
  <path d="m238 148 171 0M229 161h187" stroke="#70818b" stroke-width="10" stroke-dasharray="21 5"/>
  <path d="M113 154V92l-19-15h54v15l-17 9 1 53Z" fill="#343450"/>
  <path fill="#ffbf67" d="M83 140h75v22H83Z"/>
  <path fill="#f36d56" d="M482 104h162v75H498Z"/>
  <path stroke="#983c4b" stroke-width="34" stroke-dasharray="9 10" d="M507 140H626"/>
  <path d="M539 115q-20-58 82-55" fill="none" stroke="#353959" stroke-width="8"/>
  <path fill="#fffbd0" opacity=".16" d="M170 0h206L164 200H0Z"/>`;

const chat = phone(`
  <path fill="#8ed6b9" d="M-27-66h71v39l-12-9h-59Z"/>
  <path fill="#ffbd75" d="M-42-16h70v30h-58l-12 9Z"/>
  <path d="M-19-55H29M-19-47h29M-34-4h49m-49 8h26" stroke="#606984" stroke-width="4"/>
  <path d="M-42 56H41" stroke="#d1dbbc" stroke-width="21"/>
  <path fill="#408d82" d="M22 48 39 56 22 64Z"/>`);
const compose = phone(`
  <path d="M-38-61h50m-50 14h75m-75 9h67m-67 9h39m-39 16h72m-72 10H1" stroke="#75888c" stroke-width="4"/>
  <path stroke="#2f847f" stroke-width="3" d="M8-8V2"/>
  <path stroke="#54af9a" stroke-width="11" d="M18 16h24"/>
  ${times(3,i=>`<path stroke="#b2bdb8" stroke-width="9" stroke-dasharray="8 3" d="M-41 ${37+i*14}h86"/>`)}`);
const receiver = phone(`
  <rect x="-48" y="-76" width="98" height="146" fill="#314465"/>
  <circle cy="-28" r="28" fill="#68b7b3"/>
  <circle cy="-36" r="9" fill="#ffda96"/>
  <path d="M-19-12q19-29 38 0-19 18-38 0Z" fill="#ffda96"/>
  <circle cy="41" r="13" fill="#ed675a"/>
  <path d="M-8 44q8-8 16 0" fill="none" stroke="#fff3c4" stroke-width="3"/>`);

export const account = {
  opening: `${wood}${light}
    ${place(122,96,1,0,clock(9))}
    ${place(336,112,.99,-8,envelope)}
    ${place(570,157,1.44,0,plant)}
    ${place(0,0,.79,0,leaves)}${glints}`,
  choice: `${kitchen}
    ${shadow(302,176,136,13)}
    <g transform="translate(313 160) scale(1 .48)">${place(0,0,1.25,-8,bill)}</g>
    ${place(479,118,.85,0,tea)}${place(163,174,.8,14,pencil)}`,
  branches: [cupboard, fridge],
  game: `${wood}${light}${place(319,100,.88,12,memo(false))}
    ${place(90,45,.86,0,tea)}${place(158,147,.96,-28,pencil)}
    ${place(553,119,.9,8,bill)}${place(473,0,.75,0,leaves)}`,
  result: overnight,
  // A: three notes, B: two to Mum and one for school, C/D: the console, E: work.
  outcomes: [
    `${wood}${light}${place(139,104,.87,-18,memo(true))}
      ${place(308,115,.93,-22,note)}${place(365,101,.94,-4,note)}
      ${place(414,83,.94,14,note)}<g transform="translate(640) scale(-.72 .72)">${leaves}</g>`,
    `${wood}${light}${place(151,78,.9,-16,note)}${place(154,110,.9,3,note)}
      ${place(397,75,1.03,-15,bill)}${place(472,128,1.03,9,wallet)}`,
    `${room}${place(257,67,.67,0,tv)}
      <path d="M0 142h640v58H0Z" fill="#78524f"/>
      ${place(200,153,.88,0,pad)}${place(430,99,1.1,8,headset)}`,
    genkan,
    `${kitchen}${place(316,154,.9,0,tea)}
      ${place(180,215,1.86,0,chair)}
      ${place(537,179,.79,-10,bill)}`,
  ],
  perspectives: [
    eggs,
    `${night}${place(336,103,.85,9,receiver)}
      ${place(111,133,.92,0,tea)}${place(551,168,1,0,plant)}`,
    pigDesk,
    `${room}${place(269,94,.94,0,tv)}
      ${place(489,136,.63,8,photo)}`,
    `${wood}${light}${place(253,91,.99,-7,jobPage)}
      ${place(449,104,.78,17,jobPageClipping)}
      ${place(529,128,.95,23,scissors)}`,
  ],
  later: [
    `${wall('#384467','#9d6675')}
      ${place(503,117,1.17,14,bill)}
      ${place(177,101,1.05,-8,markedBill)}
      ${place(322,100,.94,6,compose)}
      ${place(61,168,.85,-54,pencil)}`,
    `${kitchen}${place(391,120,.72,0,meal)}${place(170,150,.92,0,meal)}
      ${place(542,149,.59,13,bill)}
      <circle cx="573" cy="166" r="8" stroke="#e65b49" stroke-width="3" fill="none"/>`,
    `${wood}${light}${place(130,80,1.12,0,savings)}
      ${place(316,167,1.05,-3,pencil)}${place(3,0,.7,0,leaves)}`,
    `${wood}${light}${place(328,101,.95,-2,photo)}${place(47,129,.83,0,barley)}
      ${place(567,176,1.09,0,plant)}`,
    `${wall('#74958c','#b1c9a5')}
      <path d="M0 16h640M0 183h640" stroke="#5b8686" stroke-width="5"/>
      ${place(223,100,1,-5,form(90))}${place(456,102,.86,10,chat)}
      ${place(374,118,.96,-68,pencil)}
      ${place(592,54,.77,0,tea)}`,
  ],
  answer: [
    `${night}${place(318,129,1.1,-76,compose)}
      ${place(520,163,1,0,plant)}
      ${place(139,92,.95,2,clock(9))}`,
    `${kitchen}
      <rect x="176" y="0" width="288" height="193" fill="#563957" opacity=".35"/>
      ${place(323,90,1.17,0,form(-30))}
      <path d="M182 4h282" stroke="#be5946" stroke-width="18"/>
      ${place(500,144,.78,20,bill)}`,
    `${wood}${light}
      <path fill="#4d3447" d="M0 0h640v24H0ZM80 0h70l-17 123H98ZM510 0h52l12 92h-43Z"/>
      <path fill="#602e47" opacity=".39" d="M0 146 98 123h35L0 188ZM398 127l134-35h42L443 142Z"/>
      ${shadow(302,171,74,12)}
      <g transform="translate(341 129) rotate(16)">
        <circle cx="5" r="43" fill="#924446"/><circle r="43" fill="#f9995e"/>
        <circle r="36" stroke="#b6583a" stroke-width="3" fill="none"/>
        <path d="M-23-8l11-7v31M9-15Q0-15 0 1t10 15q10 0 10-16T9-15" fill="none" stroke="#b85b38" stroke-width="6"/>
      </g>`,
    `${room}
      <path d="M102 0h357v127H102Z" fill="#21233e"/><path d="M115 0h330v115H115Z" fill="#34445b"/>
      <path d="M130 0h102l96 115H226ZM286 0h21l96 115h-21Z" fill="#7d99aa" opacity=".31"/>
      <path d="m142 121-20 25m294-25 17 26" stroke="#202844" stroke-width="9"/>
      <path fill="#74474a" d="M17 163 579 163v37H17Z"/>
      <path fill="#dea86e" d="M58 135H531l48 28H17Z"/>
      <path fill="#ffdb97" d="M228 141H363l14 16H211Z"/>
      <path d="M376 129q84-4 61 32t42 39" stroke="#29304b" stroke-width="5" fill="none"/>`,
    checkout,
  ],
};
