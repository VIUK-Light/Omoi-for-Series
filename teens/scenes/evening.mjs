// Each scene occupies the same 640 × 200 frame. Only one is mounted at a time.
const sky = (top, middle, horizon) => `
  <defs>
    <linearGradient id="sky" x2="0" y2="1">
      <stop stop-color="${top}"/><stop offset=".64" stop-color="${middle}"/><stop offset="1" stop-color="${horizon}"/>
    </linearGradient>
  </defs>
  <path fill="url(#sky)" d="M0 0h640v200H0z"/>`;

const stars = `<path stroke-linecap="round" stroke="#fff4d5" stroke-width="2.7" d="M294 18h.1M75 74h.1M388 79h.1M98 18h.1M571 87h.1M175 106h.1M344 50h.1M532 14h.1"/>
  <path fill="#ffeec0" d="m121 38 1 7 5 1-5 1-1 7-1-7-5-1 5-1Zm405 13 1 5 4 1-4 1-1 5-1-5-4-1 4-1Z"/>`;
const rooftops = `
  <path fill="#554d78" d="M0 122h38v8h25v-8h44v26h18v-28h7v-9h21v9h14v13h25v12h48v-20h43v22h21v10h38v-38h10v-8h18v8h17v18h40v-8h52v17h19v-41h38v16h36v18h21v-19h47v90H0Z"/>
  <path fill="#373859" d="M0 149h31v-18h55v42h47v-13h56v-21h18v-8h15v8h22v31h56v-10h38v-29h61v21h89v-15h46v31h16v-19h43v-23h47v74H0Z"/>
  <path stroke="#f7bc91" stroke-width="5" stroke-dasharray="8 5 7 18 8 6" d="M38 143h40m-40 10h26m132-4h40m-25 11h25m110-18h27m-27 10h45m19 11h56m31-16h31m71-10h32"/>
  <path fill="#222949" d="m0 176 74-17 58 24h50v-14h43v14h45l58-18 65 11h70v-16h29v18h46l47-17 55 8v31H0Z"/>`;
const wires = `
  <g fill="#1c233e">
    <path d="M80 23h10l4 177H76Zm-30 9h67v5H50Zm7 22h44v5H57Zm418 42h6l3 104h-12Zm-17 8h44v4h-44Z"/>
    <path fill="none" stroke="#1c233e" stroke-width="2" d="M-5 56Q38 53 55 33q195 109 405 72 102-17 190-55M-3 43q68 3 114-11 180 102 387 73 81-13 150-44M-8 79q43 0 70-24 172 96 424 76 93-9 171-33"/>
  </g>`;
const windowFrame = `<path fill="#191f40" d="M0 0h24v200H0zm467 0h15v189h-15zm20 0h4v189h-4zM0 184h640v16H0zM610 0h30v200h-30Z"/>
  <path fill="#565988" d="M482 0h3v185h-3zM24 0h3v185h-3zM0 184h640v3H0Z"/>`;

// The same moon is visible from both rooms.
export const midnight = `
  ${sky('#162148','#695785','#ffa978')}${stars}
  <circle cx="405" cy="65" r="54" fill="#ffdec2" opacity=".08"/>
  <circle cx="405" cy="65" r="28" fill="#ffebbf"/>
  <path fill="#cf98ad" d="m310 81 58-4 11 1 36-3 23 4 39 1-63 3-70 1zm-189 13 56-6 19 4 36 1-67 4z"/>
  ${rooftops}${windowFrame}
  <path fill="#2c3159" d="M0 0h161Q102 67 67 113q28 25 44 87H0Z"/>
  <path fill="#474671" d="M80 0h44Q99 56 58 104Q83 32 80 0m-5 136q10 28 12 64H56Z"/>
  <path fill="#c38183" d="m0 103 76 3-1 12-75 8Z"/>
  <path fill="#232341" d="M0 144q107-13 226 22t216 6q114-25 198-14v42H0Z"/>
  <path fill="#56517a" d="M0 153q112-13 207 17l-93-8 49 12-96-13-67 4zm423 31q101-29 171-21l-81 7-28 12Z"/>`;

export const city = `
  ${sky('#343369','#b46488','#ffbd84')}${stars}
  <path fill="#efa591" opacity=".7" d="m19 101 89-11 51 4 77-3-67 9zm288-24 54-7 57-1 45-4-34 8 17 3-70-1zm100 29 83-10 78 1 72-9v7l-103 7-4 3Z"/>
  ${rooftops}${wires}
  <path fill="#171d38" d="M0 179h78v21H0zm547-68h93v89h-93z"/>
  <path stroke="#f9c698" stroke-width="8" stroke-dasharray="13 6 12 9 13 23" d="M556 126h84m-48 17h46m-82 18h70m-39 16h32"/>
  <path d="M551 112V92h82v20m-66 0V92m20 20V92m23 20V92" fill="none" stroke="#171d38" stroke-width="3"/>`;

export const clear = `
  ${sky('#408ab3','#97d9e1','#ffe6af')}
  <path fill="#fff6d9" d="M0 111q23-16 47-9 9-37 52-26 11-45 63-41 36 3 41 40 37-11 49 19 30-5 54 16L0 117Zm375-29q12-9 40-9 8-22 42-17 0-27 32-26 30 1 32 30 27-7 45 7l74-3v14Z"/>
  <path fill="#e5e4df" d="M0 111q71-18 81-14l54-4q14-17 56-18l-24 15 30 4 37 6 85 10-319 10zm379-29 116-18 92 11-43 6Z"/>
  <path fill="#688eaf" d="m0 148 92-32 26 5 38-14 111 37 66-7 65-25 25 8 31-9 61-11 53 13 72-14v101H0Z"/>
  <g opacity=".76">${rooftops}</g>
  ${wires}
  <path stroke="#304362" fill="none" stroke-width="3" d="m261 48 9 3 7-7m14 20 6 2 4-5m-64-28 6 2 5-6"/>`;

export const forecast = `
  ${sky('#173254','#4c7092','#ffb497')}${stars}
  <circle cx="244" cy="52" r="27" fill="#ffebc2"/>
  ${rooftops}${windowFrame}
  <path fill="#1a2543" d="M0 157h640v43H0zM32 0h43l49 165H52Zm80 0H88l46 167h15z"/>
  <path fill="#9187a3" d="M125 158h371l-88 6H133z"/>
  <g transform="translate(315 46)">
    <path fill="#d8be99" d="M0 110v-9l50-30h71l48 34v5Z"/>
    <path fill="#7386a5" d="M0 101V2l90 8 12 93Z"/>
    <path fill="#202c4b" d="M0 0l96 4 9 102L8 103Z"/>
    <path fill="#53537c" d="M18 106h155v8H18Z"/>
    <path fill="#b3edf1" d="m98 8 3 2 11 91h-5z"/>
    <path fill="#88c6d6" d="m108 101 58 1-24-10h-36Z"/>
  </g>
  <path fill="#273454" d="M522 115h50l-3 46h-44Z"/>
  <path fill="none" stroke="#273454" stroke-width="7" d="M566 124q33-6 16 20l-13 4"/>
  <path fill="#ffbd93" d="M522 114h50v3h-50Z"/>
  <path fill="#4b5378" d="M0 170h307l62 30H0Z"/>`;

// Phone screens deliberately contain only light and abstract shapes.
const phone = `
  <rect x="-62" y="-115" width="132" height="243" rx="20" fill="#111632" opacity=".48"/>
  <rect x="-64" y="-120" width="128" height="240" rx="19" fill="#7c88b4"/>
  <rect x="-64" y="-119" width="126" height="236" rx="19" fill="#171b36"/>
  <rect x="-57" y="-112" width="112" height="222" rx="14" fill="url(#lit)"/>
  <path stroke="#1a1b39" stroke-linecap="round" stroke-width="7" d="M-16-104h30"/>
  <path stroke="#fff" stroke-linecap="round" stroke-width="3" opacity=".8" d="M-19 103h36"/>`;
const light = `<defs>
    <linearGradient id="lit" x2=".2" y2="1"><stop stop-color="#598eb6"/><stop offset="1" stop-color="#9af8e9"/></linearGradient>
    <radialGradient id="pool"><stop stop-color="#92e8ff" stop-opacity=".7"/><stop offset="1" stop-color="#91e7ff" stop-opacity="0"/></radialGradient>
  </defs>`;
const pillow = `
  <path fill="#262d55" d="M0 0h640v200H0Z"/>
  <path fill="#494e83" d="M0 138Q42 67 20 14l12-20h608v193q-102-24-187-1t-166-9Q194 136 0 183Z"/>
  <path fill="#373d72" d="M26 16q67 94 191 107Q79 121 15 141q88-52 11-125M321 0q141 19 240 11l79 24-69 43 69-53-81-6Z"/>
  <path fill="#626699" d="M111 6q113 21 205 2 84 16 185 15L318 38ZM586 123q-48 38-146 52l200-13Z"/>
  <path fill="none" stroke="#8283a7" stroke-width="2" d="M-8 159q159-43 305 7t197 6q52-15 158 1"/>`;

export const messages = `
  ${pillow}${light}
  <ellipse cx="359" cy="102" rx="210" ry="150" fill="url(#pool)"/>
  <g transform="translate(355 104) rotate(58) scale(.83)">
    ${phone}
    <path stroke-linecap="round" stroke-width="21" stroke="#e2fcf5" d="M-38-48h49M-38 26h20"/>
    <path stroke-linecap="round" stroke-width="21" stroke="#37729b" d="M1-9h33M-1 64h35"/>
    <path stroke-linecap="round" stroke-width="4" stroke="#6a9eaa" stroke-dasharray="1 7" d="M-36 26h22"/>
  </g>
  <path d="M4 6q139 2 133 72t-53 14Q58 51 121 50t47 106q-12 27 29 49" stroke="#c6bdd7" stroke-width="4" fill="none"/>
  <path fill="#ebd8e1" d="M2 6q0 18 19 12l8-8 21 3 2-7-23-3Q18-13 2 6Z"/>`;

export const alert = `
  ${sky('#232745','#454471','#775a76')}${light}
  <path fill="#262440" d="M0 0h640v50L0 99Z"/>
  <path fill="#524268" d="M0 95 640 47v5L0 105Zm0 37 640-54v3L0 135Z"/>
  <path fill="#171a38" d="M0 0h146l30 200H0z"/>
  <path fill="#3e4466" d="M0 12h120l5 22L0 49Zm0 48 126-17 21 157H0Z"/>
  <ellipse cx="369" cy="115" rx="228" ry="107" fill="url(#pool)"/>
  <g transform="translate(370 118) scale(1 .63) rotate(-104)">
    ${phone}
    <rect x="-50" y="-68" width="98" height="34" rx="8" fill="#dbfcf6"/>
    <circle cx="-34" cy="-51" r="10" fill="#40b69c"/>
    <path stroke="#81adbb" stroke-width="4" stroke-linecap="round" d="M-15-56h50M-15-46h29"/>
  </g>
  <path fill="#242239" d="M519 0h95v25a48 24 0 1 1-95 0Z"/>
  <path fill="#444568" d="M519 0h78l-4 34q-24 16-62 5Z"/>
  <path fill="#72adc2" d="M520 4h6l6 30-7-6z"/>`;

export const alarm = `
  ${sky('#202641','#534367','#cc8976')}
  <path fill="#282742" d="M0 133 640 97v103H0Z"/>
  <path fill="#151a31" d="M0 163 640 129v6L0 173Z"/>
  <path fill="#161a31" d="M611-3V18Q557 53 559 123L407 143q-21-49 25-99l22-46Z"/>
  <path fill="#39456b" d="M615-8q-50 50-53 131l-136 12q-26-34 19-99l28-44Z"/>
  <path d="M536 0q-49 7-54 57l-32 77M430 126q1-63 42-71l91-8" stroke="#7686a3" fill="none" stroke-width="4"/>
  <path fill="#232e56" d="m525 54 17-3 4 24-12 1Z"/>
  <ellipse cx="244" cy="169" rx="161" ry="12" fill="#141833"/>
  <path stroke="#17203e" stroke-width="11" d="m190 143-14 26m106-25 17 23M186 42l-12-18m111 14 13-20"/>
  <circle cx="235" cy="92" r="72" fill="#17203e"/>
  <circle cx="244" cy="92" r="70" fill="#b26b79"/>
  <circle cx="248" cy="90" r="61" fill="#ffdaaa"/>
  <circle cx="248" cy="90" r="51" fill="none" stroke="#b57b75" stroke-width="7" stroke-dasharray="2 24.7035"/>
  <path d="M248 90l35 20" stroke="#c55455" stroke-width="3"/>
  <path d="M248 90l-26-19M248 90l33-30" stroke="#3c3450" stroke-width="7" stroke-linecap="round"/>
  <circle cx="248" cy="90" r="6" fill="#c55455"/>
  <path fill="#232642" d="M150 44Q152-12 211 8Zm122-35Q334-14 331 40Z"/>
  <path fill="#e9a194" d="M150 40Q152-7 210 6Zm122-35Q334-19 331 36Z"/>`;

export const notes = `
  ${sky('#b26e66','#e5a073','#ffdcaa')}
  <path fill="#8c5663" d="m127 0-99 200h42L170 0Zm445 0L460 200h166L640 0Z" opacity=".48"/>
  <g transform="rotate(-7 320 105)">
    <path fill="#705568" d="M164 6h321v199H164Z"/>
    <path fill="#bc6a56" d="M160-2h312v202H160Z"/>
    <path fill="#fff2c6" d="M165 3q81-10 151 8 81-18 151-8v183q-81-8-151 8-92-17-151-8Z"/>
    <path fill="#f0c99c" d="M316 11v182l12-125 4-60Z"/>
    <path fill="none" stroke="#ccaa93" stroke-width="1.5" d="M176 34h124m-124 19h124m-124 19h124m-124 19h124m-124 19h124m-124 19h124m-124 19h124m-124 19h124M339 34h113m-113 19h113m-113 19h113m-113 19h113m-113 19h113m-113 19h113m-113 19h113m-113 19h113"/>
    <g fill="none" stroke="#474465" stroke-width="4.3" stroke-linecap="round" stroke-linejoin="round">
      <path d="M186 26l8-7 5 10 8-8q2 8 10 2l6 4m9-6 6 6 9-8 2 8 12-4m8 4h2"/>
      <path d="M186 46l9-7 5 7 8-4m8 2q6-8 10 1l8-5 6 6 7-2m8 2h2"/>
      <path d="M186 62l8 3 6-7 6 8 9-5 4 5m9-4 7-5 5 8 9-4 6 4 8-7q2 9 13 4m8 2h2"/>
    </g>
    <path d="M370 60l69 124" stroke="#dab690" stroke-width="14"/>
    <path stroke="#316c7c" stroke-width="11" d="M367 62l64 116"/>
    <path fill="#393757" d="m361 65-3-22 14 17Z"/>
  </g>
  <path fill="#6e5566" opacity=".5" d="m42 12 122 27-11 141-139-30Z"/>
  <g transform="translate(91 81) rotate(13) scale(.63)">
    <rect x="-60" y="-116" width="120" height="232" rx="19" fill="#222540"/>
    <rect x="-54" y="-109" width="108" height="215" rx="16" fill="#495071"/>
    <path fill="#687291" d="M-54 1 54-90v39L-54 37Zm0 46L54-44v7L-54 54Z"/>
  </g>
  <path fill="#353955" opacity=".6" d="M640 0 520 200h120Z"/>`;

export const quiet = `
  ${sky('#161a33','#343455','#515a88')}
  ${rooftops}
  <g fill="#9fc2de" opacity=".65" transform="skewX(-11)">
    ${Array.from({length: 38}, (_, i) => `<rect x="${(73*i)%676}" y="${(37*i)%180}" width="${1+i%3}" height="${6+(13*i)%29}" rx="1.5"/>`).join('')}
  </g>
  ${windowFrame}
  <path fill="#161a35" d="M0 151h640v49H0Z"/>
  <ellipse cx="278" cy="167" rx="141" ry="9" fill="#438392" opacity=".64"/>
  <path fill="#0c1428" d="m189 136 192-7 25 29-198 15-19-25Z"/>
  <path fill="#76d5d5" d="m189 136 191-9 25 23-197 14Z"/>
  <path fill="#b1eee1" d="m210 138 158-7 16 16-165 11Z"/>
  <path fill="#2b2c4e" d="M0 0h145L86 120l40 80H0zm640 0h-87l16 110-42 90h113Z"/>`;

// After the early breakup the customary goodnight never arrives.
const place = (x, y, drawing, scale = 1, angle = 0) =>
  `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">${drawing}</g>`;
const clockFace = `
  <circle cy="5" r="66" fill="#191e3c"/>
  <circle r="64" fill="#8d88a6"/><circle r="56" fill="#ffdeb2"/>
  ${Array.from({length:12}, (_, i) =>
    `<path d="M0-51v7" stroke="#604a65" stroke-width="4" transform="rotate(${i*30})"/>`).join('')}
  <path d="M0 0v-39M0 0l-5-31" stroke-linecap="round" stroke-width="6" stroke="#403b58"/>
  <circle r="6" fill="#c55b61"/>`;
const asleep = `
  <rect x="-66" y="-107" width="122" height="231" rx="19" fill="#17162f" opacity=".4"/>
  <rect x="-59" y="-114" width="120" height="228" rx="18" fill="#17182e" stroke="#7983a5" stroke-width="3"/>
  <rect x="-52" y="-104" width="104" height="204" rx="13" fill="#30345c"/>
  <path fill="#474d76" d="M-52-39 17-104h17L-52-22Zm0 30L52-103v32L-52 23Z"/>
  <path stroke="#191b35" stroke-width="7" stroke-linecap="round" d="M-13-101h26"/>`;
export const noGoodnight = midnight + `
  <path fill="#33395d" d="M0 138 640 117v83H0Z"/>
  <path fill="#66618b" d="M126 134l358-12-74 78H33Z"/>
  ${place(217,88,clockFace,.92)}${place(444,149,asleep,.67,83)}`;
export const erased = `
  ${pillow}${light}<ellipse fill="url(#pool)" cx="340" cy="111" rx="233" ry="154"/>
  ${place(325,131,phone + `
    <rect x="-50" y="-66" width="100" height="42" rx="9" fill="#e5fcf2"/>
    <path stroke="#548398" stroke-width="5" stroke-linecap="round" d="M-41-46h34m7 0h10"/>
    <path stroke="#1c759a" stroke-width="2" d="M16-57v23"/>
    <path fill="#6c83ab" d="M-57-9H55V92H-57Z"/>
    <path stroke="#e4ecf2" stroke-width="12" stroke-dasharray="13 4" d="M-49 5h99M-49 23h99M-41 41h83M-20 60h44"/>
    <path fill="#f3ae95" d="M32 35h18v12H32l-6-6Z"/>`,1.19,-15)}`;

// The same week has five different recollections. Only abstract messages appear.
const draft = `
  ${sky('#151b3a','#3b406d','#81597b')}${stars}${rooftops}${windowFrame}${light}
  <ellipse cx="320" cy="146" rx="221" ry="150" fill="url(#pool)"/>
  ${place(322,115,phone + `
    <rect x="-29" y="-79" width="75" height="31" rx="8" fill="#386994"/>
    <path stroke="#e6ffed" stroke-linecap="round" stroke-width="3.5" fill="none" d="M19-34l5 5 9-11m-4 6 5 5 9-11"/>
    <rect x="-48" y="31" width="96" height="34" rx="10" fill="#edfff4"/>
    <path stroke="#4d8291" stroke-width="4" d="M-39 48H7m7 0h6"/>
    <path stroke="#227899" stroke-width="2" d="M27 40v16"/>`,.99,9)}`;
const glass = color => `
  <ellipse cy="39" rx="59" ry="12" fill="#31304c" opacity=".33"/>
  <path stroke="#464567" stroke-width="6" fill="none" d="M2 4l13-64 27-12"/>
  <path fill="#edf9e6" fill-opacity=".52" stroke="#fff7d3" stroke-width="3" d="M-37-36h74l-8 68q-29 11-58 0Z"/>
  <path fill="${color}" d="M-30-13h60l-5 42q-25 9-50 0Z"/>
  <path fill="#fff5cf" opacity=".74" d="m-22-17 17-5 4 16-16 6Zm33 6 12 5-6 16-14-7Z"/>
  <path stroke="#fff6d4" stroke-width="4" d="M-26-26l5 45"/>`;
const excuse = `
  ${sky('#7bbcc3','#ffdfa5','#ecb49e')}${rooftops}
  <path fill="#5c5065" d="M0 103h640v12H0ZM104 0h13v110h-13ZM499 0h13v110h-13Z"/>
  <path fill="#b57263" d="M0 123 640 97v103H0Z"/>
  <path fill="#f3b67d" d="M183 116l288-12-157 96H33Z"/>
  ${place(207,120,glass('#bb5639'),1.26)}${place(402,99,glass('#d48635'),.93)}`;
const searchBar = `
  ${pillow}${light}
  <ellipse fill="url(#pool)" cx="259" cy="81" rx="209" ry="142"/>
  ${place(282,101,phone + `
    <rect x="-51" y="-82" width="101" height="24" rx="12" fill="#ebfff8"/>
    <circle cx="-37" cy="-71" r="6" stroke="#356689" fill="none" stroke-width="3"/>
    <path stroke="#356689" stroke-width="3" d="m-33-66 6 6M-20-70H9m5 0h7M33-75l10 10m0-10-10 10"/>`,.95,-20)}
  <circle cx="399" cy="97" r="54" stroke="#fff3c9" stroke-width="14" fill="#383f72" fill-opacity=".63"/>
  <path stroke-linecap="round" stroke="#fff3c9" stroke-width="21" d="m440 135 46 44"/>`;
const kettle = `
  <path d="M-53-8q-4-79 52-79 52 0 50 79" fill="none" stroke="#583f53" stroke-width="14"/>
  <path fill="#b44744" d="M-54-29h104l14 55q5 29-13 30H-48q-23-2-19-31l-36-49-15-4v-9h30l27 20Z"/>
  <path fill="#ee7752" d="M-54-29h76l11 58q3 16-7 16h-79q-9 0-8-17Z"/>
  <path stroke="#7b3441" stroke-linecap="round" stroke-width="10" d="M-57-29H52m-60-13h15"/>
  <path stroke="#ffbf77" stroke-linecap="round" stroke-width="8" d="M-41-13l-6 30"/>
  <path stroke="#fffae1" fill="none" opacity=".75" stroke-width="5" d="M-105-48q9-10-2-22t1-25"/>`;
const kitchen = `
  ${sky('#79b8c7','#ffe2ba','#eeaf96')}
  <path fill="#fce2b6" d="M0 0h155v120H0Zm437 0h203v115H437Z"/>
  <path stroke="#836673" stroke-width="9" d="M149 0v108M438 0v108M286 0v96M0 92h640"/>
  <path fill="#bf7765" d="M0 104h640v96H0Z"/>
  <path fill="#ffca84" d="M155 104h280l-70 96H52Z"/>
  ${place(273,101,kettle,.95)}${light}${place(469,145,phone + '<rect x="-46" y="-24" width="69" height="34" rx="9" fill="#f0fff7"/>',.65,84)}`;
export const afterWeek = [notes, draft, excuse, searchBar, kitchen];
