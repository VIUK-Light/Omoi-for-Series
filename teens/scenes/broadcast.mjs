// A shared drawing travels from a poster to a phone, then to the school broadcast.
const at = (drawing, x, y, scale = 1, angle = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">${drawing}</g>`;
const desk = (dark = '#658984', light = '#c8d8ae') => `
  <path fill="${dark}" d="M0 0h640v200H0Z"/>
  <path fill="${light}" d="M27 0h214L113 200H0V42Zm242 0h330L471 200H141Z"/>
  <path opacity=".18" stroke="#294457" stroke-width="2" d="M0 64h640M0 155h640"/>
  <path opacity=".15" stroke="#fff8be" stroke-width="3" d="M0 67h640M0 158h640"/>`;
const cat = `
  <g stroke="#343955" stroke-width="4.2" stroke-linecap="round" stroke-linejoin="round">
    <path fill="none" d="M28 44q44 12 30-15"/>
    <path fill="#fff2cf" d="M-22 4q-28 2-24-22-6-12-14-1-7 29 28 42l-3 20q5 11 22 6h42q9 1 8-10l-17-43Z"/>
    <path fill="#fff2cf" d="M-34-22q-6-21-2-38l22 16q12-3 24 0l23-16 1 30q13 37-34 37-43-1-34-29Z"/>
    <path fill="#ef9857" stroke="none" d="M-34-56q-3 15 1 29 15 4 24-16h-6Z"/>
    <path fill="#42506a" stroke="none" d="m31-55-20 14q6 13 21 13ZM19 6q-4 19 11 21l-7-22Z"/>
    <path fill="none" d="M-17-21v4m32-4v4M-5-11q5 7 10 0m-18 38v21m23-21v21m-43-64-12-2m80 2 12-2m-12 9 9 2m-77-2-9 2"/>
    <path stroke="#dd7350" d="M-62-37l-9-9m19 4-3-10M-69-25l-12-2M-26 6q16 8 45 0"/>
  </g>
  <circle cx="-4" cy="14" r="5" fill="#ffbe3a"/>`;
const poster = `
  <path fill="#293c57" opacity=".26" d="M-121-73h260V94h-260Z"/>
  <path fill="#fdf2cd" d="M-130-84h260V84h-260Z"/>
  <path fill="#8ed2ce" d="M-119-74h238V59h-238Z"/>
  <circle fill="#ffdc83" cx="63" cy="-35" r="26"/>
  <path fill="#fff5cf" d="M-119-40h16q12-20 30-6 14-7 27 6h26v6h-99Zm159 17q13-15 25-6 14-3 20 4h34v6H40Z"/>
  <path fill="#4e6e86" d="M-119 4h31v-21h16v19h45v7h84v-22h26V8h36v51h-238Z"/>
  <path fill="#35425e" d="M-119 30-58 14l128 8 49 12v25h-238Z"/>
  <path fill="#ed8559" d="M-119 29-61 10l125 6 55 16-52-5-119-6Z"/>
  <path stroke="#ffdd98" stroke-width="10" stroke-dasharray="10 5" d="M-109 44H92"/>
  ${at(cat,0,-17,.73)}
  <path stroke="#799a91" stroke-width="5" d="M-116 70h40m12 0h38m43 0h44m9 0h38"/>`;
const pencil = color => `
  <path fill="#475562" opacity=".24" d="M-4-81h15V65L4 86-4 65Z"/>
  <path fill="${color}" d="M-8-88H8V62H-8Z"/>
  <path opacity=".25" fill="#202542" d="M1-88h7V62H1Z"/>
  <path fill="#f7d9a2" d="M-8 62H8L0 85Z"/>
  <path fill="#292b46" d="M-3 76h6l-3 9Z"/>`;
const letter = `
  <rect x="-99" y="-66" width="212" height="151" fill="#313553" opacity=".22" rx="3"/>
  <rect x="-105" y="-74" width="210" height="150" fill="#fff6d9" rx="3"/>
  <path stroke="#80a6a4" stroke-width="2" d="M-88-34H89m-177 20H89M-88 6H89M-88 26H89M-88 46H89"/>
  <path stroke="#405878" stroke-width="4" stroke-linecap="round" stroke-dasharray="32 8 16 9 10 7" d="M-84-42H39M-84-22H67M-84-2h99"/>
  <path stroke="#da765c" stroke-width="4" d="M-84 19H49"/>
  <path stroke="#698488" stroke-width="3" fill="none" d="M68-72v22a9 9 0 0 0 18 0v-28a6 6 0 1 0-12 0v26"/>`;
const phone = (accent, body) => `
  <rect x="-57" y="-107" width="139" height="251" rx="21" fill="#23223f" opacity=".3"/>
  <rect x="-67" y="-120" width="134" height="242" rx="21" fill="#31354f"/>
  <rect x="-60" y="-113" width="120" height="225" rx="15" fill="#f5f3df"/>
  <path stroke="#31354f" stroke-linecap="round" stroke-width="8" d="M-15-108h30"/>
  <circle cx="-41" cy="-83" r="10" fill="${accent}"/>
  <path stroke="#738b98" stroke-width="5" d="M-24-85h54M-24-77H7"/>
  ${body}`;
const bubbles = `<path fill="#bfd9cc" d="M-51-59h89v31h-70l-14 8v-8h-5Zm0 84h95v28h-76l-14 9v-9h-5Z"/>
  <path fill="#ec916e" d="M-21-11h70V12h-5v8l-14-8h-51Z"/>
  <path stroke="#485871" stroke-width="4" stroke-linecap="round" stroke-dasharray="1 10" d="M-38-43H7M-37 39H-2"/>`;
const incoming = phone('#e27752',bubbles);
const sketch = phone('#6dbbad',at(poster,0,-28,.42)+'<path stroke="#9aacaa" stroke-width="5" d="M-50 20h55m-55 14h96m-96 14h56"/>');
const mixer = `
  <rect x="-117" y="-76" width="242" height="175" rx="12" fill="#243041"/>
  <rect x="-120" y="-84" width="242" height="175" rx="12" fill="#36465c"/>
  <path stroke="#162d41" stroke-width="9" stroke-linecap="round" d="M-94-12v78m36-78v78m36-78v78m36-78v78m36-78v78m36-78v78"/>
  <path stroke="#e4f0de" stroke-width="14" d="M-107 14h26m10 29h26m10-24h26M1 6h26m10 38h26m10-14h26"/>
  <path stroke="#f69669" stroke-width="14" d="M-107-40h26M1-40h26"/>
  <path stroke="#83d6bd" stroke-width="14" d="M-71-40h26m10 0h26m46 0h26m10 0h26"/>
  <path stroke="#ffd781" stroke-width="5" stroke-dasharray="4 5" d="M-105-62H97"/>`;
const mic = `
  <ellipse cx="0" cy="70" rx="56" ry="12" fill="#21334d"/>
  <path d="M0 64V27m-42-48v9a42 42 0 0 0 84 0v-9" stroke="#30405b" stroke-width="10" fill="none"/>
  <rect x="-30" y="-87" width="60" height="104" rx="30" fill="#26334e"/>
  <rect x="-29" y="-86" width="48" height="99" rx="24" fill="#405973"/>
  <path stroke="#9fc4bf" stroke-width="5" d="M-23-62H8m-36 11H8m-36 11H8m-36 11H8m-34 11H8"/>
  <circle cx="-6" cy="-4" r="5" fill="#ff9263"/>`;
const booth = `
  <path fill="#334760" d="M0 0H640V200H0Z"/><path fill="#849e9b" d="M0 0h640v104H0Z"/>
  <path fill="#ffdeaa" d="M42 0h155v87H42Zm165 0h238v87H207Zm249 0h144v87H456Z"/>
  <path fill="#bd8a74" d="M42 87V72l47-30 25 11 18-14 65 17v31ZM207 87V55l49-16 101 7 88-29v70ZM456 87V17l65 32 79-10v48Z"/>
  <path fill="#243f54" d="M0 91h640v13H0ZM84 0h6v93h-6zm433 0h6v93h-6Z"/>
  <path fill="#d29d74" d="M0 144l640-28v84H0Z"/>
  <path fill="#ffd497" d="m131 139 179-8-98 69H0Z"/>`;
const bunting = `
  <path stroke="#516575" fill="none" stroke-width="2" d="M-8 8q319 98 662-12"/>
  <path fill="#ef8259" d="m47 23 34 9-27 29zm186 27 36 3-23 34zm214-8 33-6-8 37Z"/>
  <path fill="#fff1b3" d="m122 41 34 6-23 29zm224 13 34-3-12 33zm197-30 31-8-4 37Z"/>`;
const school = `
  <path fill="#90d2d3" d="M0 0h640v200H0Z"/>
  <path fill="#fff9d9" d="M22 63q30-7 44-6 12-17 34-5 20-7 32 4l48 6zm364-15 57-5q28-33 57-5l44 7Z"/>
  <path fill="#fcd89e" d="M0 88h554v112H0Z"/>
  <path stroke="#648695" stroke-width="30" stroke-dasharray="27 6" d="M0 116h536M0 168h536"/>
  <path fill="#fff8db" d="M0 81h563v11H0Zm0 57h560v8H0Z"/>
  <path fill="#458878" d="M0 200V67q68-35 85 21 45 8 43 53 49 5 44 59Zm445 0q-6-23 32-31-1-22 43-40-3-65 43-53 19-44 77-40v164Z"/>`;
const horn = `
  <path fill="#465973" d="M-10 0h19v180h-19Z"/>
  <path fill="#deac78" d="m3-20 72-34v104L3 23h-47v-43Z"/>
  <path fill="#fff2ce" d="M-44 2v-22H3l72-34v36L2 2Z"/>
  <ellipse cx="76" cy="-2" rx="25" ry="52" fill="#fef7d6"/>
  <ellipse cx="76" cy="-2" rx="19" ry="44" fill="#465973"/>
  <ellipse cx="70" cy="-2" rx="10" ry="21" fill="#223550"/>
  <path stroke="#f9bb55" stroke-width="6" stroke-linecap="round" d="M110-29l24-12M113 1h31m-34 26 24 13"/>`;

// A week later, the old screenshot, the link and the corrected post
// are three different things. Keep their shapes distinct on small screens.
const screenshot = phone('#e8805f', `
  <rect x="-49" y="-61" width="98" height="134" rx="5" fill="#364463"/>
  <rect x="-42" y="-54" width="84" height="120" rx="3" fill="#f7ead0"/>
  ${at(poster,0,-20,.29)}
  <path stroke="#db7956" stroke-linecap="round" stroke-width="5" d="M-32 17H26M-32 29H6"/>
  <path stroke="#71899b" stroke-width="4" d="M-32 48H17"/>`);
const corrected = phone('#418377', `
  ${at(poster,0,-31,.4)}
  <path stroke="#468279" stroke-width="5" d="M-48 18h38m13 0h38M-48 32h73"/>
  <circle cy="70" r="20" fill="#488d7f"/>
  <path stroke="#f8f8d6" fill="none" stroke-width="5" d="M-11 69l8 9 15-18"/>`);
const newFollower = phone('#597a96', `
  <rect x="-48" y="-54" width="96" height="66" rx="8" fill="#b7dddb"/>
  <g transform="translate(0 -21) rotate(-34)" stroke-width="6" stroke="#395a7e" fill="none" opacity=".3">
    <rect x="-35" y="-10" width="30" height="20" rx="10"/>
    <rect x="5" y="-10" width="30" height="20" rx="10"/>
    <path d="M-16 0h32"/>
  </g>
  <path stroke="#9db5b6" stroke-width="5" d="M-46 32h84m-84 14h62"/>`) + `
  <g transform="translate(87 11) rotate(10)">
    <rect x="-50" y="-35" width="112" height="84" rx="24" fill="#293657" opacity=".3"/>
    <path fill="#407e79" stroke="#fff6d9" stroke-width="5" d="M-29-42H33q24 0 24 24v32q0 24-24 24H-9l-27 20 3-20q-23 0-23-24v-32q0-24 27-24Z"/>
    <circle cx="-13" cy="-16" r="14" fill="#fff6d9"/>
    <path fill="#fff6d9" d="M-39 21q0-21 26-21t26 21Z"/>
    <path stroke="#fff6d9" stroke-width="7" stroke-linecap="round" d="M27-16V8M15-4h24"/>
    <circle cx="49" cy="-37" r="13" fill="#e44d4e" stroke="#fff6d9" stroke-width="4"/>
  </g>`;
const pin = `
  <circle cy="4" r="7" fill="#243654" opacity=".5"/><circle r="7" fill="#ef7252"/>
  <circle cx="-2" cy="-2" r="2" fill="#ffefba"/>`;
const classroom = `
  <path fill="#f3cf9f" d="M0 0h640v200H0Z"/>
  <path fill="#37676b" stroke="#915f48" stroke-width="11" d="M-3-10h646v190H-3Z"/>
  <path fill="#549184" d="M115 0h235L175 175H0V115Zm264 0h155L359 175H204Z"/>
  <path fill="#244756" opacity=".4" d="M0 185h640v7H0Z"/>
  <path stroke="#fffad9" stroke-width="7" stroke-linecap="round" d="M94 169h21m-50 0h19"/>
  <path fill="#d57d50" d="M496 158h76v14h-76Z"/><path fill="#334762" d="M496 170h76v6h-76Z"/>`;
// Nao hears her name in the classroom. Only Ritsu's route uses the outdoor horn.
const wallSpeaker = `
  <path fill="#ffe2ad" d="M0 0h640v200H0Z"/>
  <path fill="#d09d76" d="M0 0h640v10H0ZM0 96h419v104H0Z"/>
  <path fill="#426e78" d="M430 0h210v200H430Z"/>
  <path fill="#9dd7d5" d="M444 0h81v200h-81ZM537 0h103v200H537Z"/>
  <path fill="#fff9d3" d="M453 83q6-13 23-8 14-24 45-1v9ZM537 85V68q18-1 24 6 21-4 35 11Z"/>
  <path fill="#77ac87" d="M444 131q22-36 43-11 16-18 38-14v94h-81ZM537 106q19-8 35 17 21-12 31 7 11-33 37-29v99H537Z"/>
  <path fill="#efeac8" opacity=".43" d="M467 0h54l-77 117V35Zm107 0h24l-61 91V54Z"/>
  <path fill="#426e78" d="M433 42h207v9H433Zm0 128h207v10H433Z"/>
  <path fill="#eea871" d="M0 92h416v108H0Z"/>
  <path fill="#315e60" d="M0 100h406v100H0Z"/>
  <path fill="#478573" d="M0 108h398v92H0Z"/>
  <path fill="#a2ce9b" opacity=".4" d="M270 108h98l-84 92h-94Zm111 0h17v7l-79 85h-17Z"/>
  <path stroke="#ffefca" stroke-width="4" stroke-linecap="round" fill="none" d="M50 149l2-26 16 14q11-3 23 1l13-15 3 28q4 26-26 28-34 1-31-30ZM67 153v3m23-3v3m-16 9q5 6 10 0m-27-3-19-4m19 10-20 4m63-9 18-6m-17 12 16 3"/>
  <path fill="#8d634d" opacity=".36" d="M108 31h199v67H98Z"/>
  <rect x="125" y="17" width="190" height="73" rx="6" fill="#4d4141"/>
  <rect x="128" y="16" width="184" height="68" rx="5" fill="#9f5d43"/>
  <rect x="133" y="20" width="174" height="59" rx="3" fill="#ffcd8d"/>
  <rect x="141" y="26" width="158" height="47" rx="4" fill="#484451"/>
  <path stroke="#edb980" stroke-width="4" d="M141 35h158M141 45h158M141 55h158M141 65h158"/>
  <path stroke="#f7ac51" stroke-width="6" stroke-linecap="round" fill="none" d="M327 37q13 14 0 27m16-36q22 22 0 45M113 37q-13 14 0 27M97 28q-22 22 0 45"/>
  <path stroke="#355763" stroke-width="2" fill="none" d="M-20 104q237 94 440-7"/>
  <path fill="#ff916e" d="M11 115l44 12-31 31ZM254 147l44-6-13 36Z"/>
  <path fill="#fff0a3" d="M133 146l40 4-22 34ZM352 124l38-15-5 40Z"/>`;

const catCard = `
  <rect x="-116" y="-64" width="254" height="166" fill="#2d374f" opacity=".3" rx="8"/>
  <rect x="-125" y="-81" width="250" height="164" fill="#fff1ca" rx="8"/>
  <rect x="-114" y="-69" width="228" height="141" rx="7" fill="#98d5bc"/>
  <path fill="#fff5c4" d="m-77-32 6 14 14 5-14 5-6 13-5-13-13-5 13-5Zm149 25 5 11 12 4-12 4-5 12-4-12-13-4 13-4Z"/>
  ${at(cat,0,5,1.03)}`;
// The correction needs to reach the people who received the first post.
const audience = (color, x, y) => at(`
  <circle cy="5" r="28" fill="#263c56" opacity=".42"/>
  <circle r="28" fill="#fff4d2"/>
  <circle cy="-7" r="9" fill="${color}"/>
  <path fill="${color}" d="M-16 14a16 13 0 0 1 32 0q-16 14-32 0Z"/>`, x, y);
const reach = `
  <path fill="none" stroke="#ffdfa0" stroke-width="4" stroke-dasharray="7 6"
    d="M347 104Q396 31 471 42M349 104H546M348 104q54 66 133 54M283 104Q233 29 153 41M284 104H85M284 104q-60 63-125 54"/>
  ${audience('#518c93',150,41)}${audience('#e58559',85,105)}${audience('#9083b2',159,158)}
  ${audience('#e58559',471,42)}${audience('#9083b2',546,102)}${audience('#518c93',481,158)}`;
const talk = `
  <path fill="#253755" opacity=".28" d="M-91-40h185v77H-39l-32 22 3-22h-23Z"/>
  <path fill="#fff5d6" d="M-79-45H72q16 0 16 16v42q0 16-16 16H-45L-76 51l4-22h-7q-16 0-16-16v-42q0-16 16-16Z"/>
  <path stroke="#4a8484" stroke-width="8" stroke-linecap="round" d="M-69-20h118M-69 1H6"/>`;
const lens = `
  <path stroke="#243456" stroke-width="26" stroke-linecap="round" d="M43 37l71 57"/>
  <path stroke="#f07f49" stroke-width="16" stroke-linecap="round" d="M63 53l51 41"/>
  <circle r="61" fill="#f3f7d7" fill-opacity=".22" stroke="#253e57" stroke-width="11"/>
  <path fill="none" stroke="#fff8cf" stroke-width="6" stroke-linecap="round" d="M-47-11a47 47 0 0 1 30-35"/>`;
const application = `
  <rect x="-110" y="-79" width="220" height="163" rx="6" fill="#293d59"/>
  <rect x="-100" y="-69" width="200" height="143" fill="#fff1d6"/>
  <rect x="-39" y="-85" width="78" height="25" rx="5" fill="#8da5ad"/>
  <path stroke="#6e959a" stroke-width="3" fill="none" d="M-84-42H84V55H-84ZM-84 6H84M-31-42v97"/>
  <path stroke="#394f67" stroke-linecap="round" stroke-width="6" stroke-dasharray="17 9 33 9" d="M-11-18H60M-11 30H53"/>
  <path stroke="#d36c53" fill="none" stroke-width="6" d="M-72-18l11 10 16-22m-27 60 11 10 16-22"/>`;

export const post = {
  opening: booth + at(mic,122,100) + at(poster,348,110,.94,-7) + at(mixer,603,129,.88,8),
  choice: desk() + at(poster,89,69,.91,-12) + at(sketch,339,101,.8,7) + at(pencil('#f7804a'),516,110,1,30),
  branches: [
    desk('#4c626c','#a0bfb2') + at(letter,515,138,.95,-4) + at(incoming,222,103,.94,-15)
      + '<path stroke="#fff2af" stroke-width="8" stroke-linecap="round" d="M307 48l25-24m-12 50 43-3m-38 28 23 8"/>',
    booth + at(mixer,97,137,1,-8) + at(incoming,368,111,.73,15) + at(pencil('#39877e'),525,141,1,50),
  ],
  outcomes: [
    desk('#a8696b','#f6b88c') + at(incoming,113,109,1.15,-18) + at(letter,395,96,1.25,4) + at(pencil('#4a6d79'),555,115,1,20),
    desk() + at(incoming,472,105,.83,14) + at(letter,196,122,1.17,-12) + at(pencil('#ee714f'),292,76,1,-25),
    booth + at(poster,127,77,.68,-3) + at(sketch,462,112,.8,-8) + at(mic,270,100,.93),
    booth + at(mic,441,103,1.13) + at(letter,188,147,1,-8) + at(pencil('#6cb8a4'),542,133,.98,25),
    desk('#497d79','#a7cfad') + at(letter,175,98,1.1,-12) + at(letter,396,102,.93,8) + at(pencil('#fa9958'),530,92,.91,21) + at(pencil('#537298'),564,104,.92,18),
  ],
  perspectives: [
    desk('#444b65','#778697') + at(poster,156,134,1,-14) + at(incoming,453,115,.89,13),
    desk('#96757c','#e9b897') + at(sketch,128,101,.82,-10) + at(cat,412,123,1.5,10) + at(pencil('#e97452'),581,111,1,-22),
    desk() + at(poster,361,100,.98,6) + at(pencil('#477ba6'),100,90,1,-18) + at(pencil('#ee8255'),121,98,1,-20),
    wallSpeaker,
    school + bunting + '<path fill="#415f69" d="M0 161h212v39H0Zm490 0h150v39H490Z"/>' + at(poster,477,124,.69,-4) + at(horn,66,78,.65),
  ],
  later: [
    desk('#666080','#a0a1bd') + at(corrected,140,140,.81,-18) + at(screenshot,383,103,.97,9)
      + '<path stroke="#ffed94" stroke-width="8" stroke-linecap="round" d="M482 65l27-14m-24 43 38 3m-44 27 26 16"/>',
    desk('#9d7560','#efc18a') + at(letter,446,112,1.08,7) + at(newFollower,192,109,.88,-10)
      + at(pencil('#3f7277'),546,98,.96,28) + at(pencil('#e15e50'),587,103,.89,36),
    classroom + at(letter,46,70,.68,-4) + at(pin,54,29) + at(poster,310,90,.92)
      + at(pin,204,23) + at(pin,416,23) + at(letter,592,83,.69,5) + at(pin,590,38),
    desk('#517574','#a4bfa4') + at(corrected,221,114,.82,-8) + at(incoming,402,102,.82,9)
      + at(pencil('#e65d48'),556,118,.93,18),
    booth + at(mic,122,104,.98) + at(catCard,332,104,.96,-8) + at(mixer,623,133,.99,8),
  ],
  game: booth + at(mixer,310,106,1.05) + at(mic,119,89,.9) + at(letter,554,148,.73,9),
  result: school + bunting + at(letter,328,103,1.15,-6) + at(cat,377,124,.84,-6)
    + '<path stroke="#fff8d5" stroke-width="7" stroke-linecap="round" d="M175 68l-22-17m14 41-35-3m352-16 26-22m-23 48 39-6"/>',
  answer: [
    desk('#283851','#516889') + reach + at(corrected,316,99,.77),
    school + at(talk,205,75,.98,-5) + at(cat,413,108,1.27,5) + at(pencil('#ed8754'),529,143,.72,36),
    desk('#5c807c','#b5d6b5') + at(poster,102,112,.84,-9) + at(incoming,373,110,.85,4)
      + at(lens,391,87,1.04) + at(pencil('#f7ac46'),569,94,.96,15),
    booth + at(mixer,99,158,.85,-6) + at(mic,275,108,.95)
      + '<path fill="none" stroke="#ffdf76" stroke-width="6" stroke-linecap="round" d="M317 46q12 15 0 31m14-45q24 28 0 59"/>'
      + at(talk,480,97,1.05)
      + '<path stroke="#d14945" stroke-width="12" stroke-linecap="round" d="M418 155 542 35"/>',
    desk('#985c58','#e9b280') + at(letter,165,103,1,-7) + at(cat,227,138,.53,-7)
      + at(application,431,103,.98,6) + at(pencil('#446a89'),589,112,.99,12),
  ],
};
