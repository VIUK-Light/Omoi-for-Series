import { diner, dinerRiku, mahoReplies, rikuReplies } from './diner.mjs?v=2';
import { mahoFarewells, rikuFarewells } from './station.mjs?v=2';

export const train = `
  <defs>
    <linearGradient id="trSky" x2="0" y2="1">
      <stop stop-color="#777fad"/><stop offset=".37" stop-color="#e09799"/><stop offset=".65" stop-color="#ffbf8c"/><stop offset="1" stop-color="#fee6b4"/>
    </linearGradient>
    <linearGradient id="trWall">
      <stop stop-color="#282d4c"/><stop offset=".55" stop-color="#555370"/><stop offset="1" stop-color="#323553"/>
    </linearGradient>
    <linearGradient id="trSeat" x2="0" y2="1">
      <stop stop-color="#745476"/><stop offset="1" stop-color="#392f57"/>
    </linearGradient>
    <g id="trGrip">
      <path d="M-4-8h8v38h-8z" fill="#393855"/><path d="M2 0h2v26H2z" fill="#dba295"/>
      <path d="M-5 27h10l8 19q1 5-4 5H-9q-5 0-4-5Z" fill="none" stroke="#35324e" stroke-width="6" stroke-linejoin="round"/>
      <path d="M-4 27h8l8 18M-10 48H9" fill="none" stroke="#f7b69a" stroke-width="1.6" stroke-linecap="round"/>
      <rect x="-6" y="21" width="12" height="8" rx="2" fill="#544963"/>
    </g>
    <g id="trPole" fill="#755572"><path d="M0 0h5v107H0zM-17 7h38v3h-38zM-14 19h32v2h-32zM-13 2h3v6h-3zm25 0h3v6h-3z"/></g>
  </defs>
  <path fill="url(#trSky)" d="M0 0h640v200H0z"/>
  <circle cx="396" cy="94" r="28" fill="#ffda91" opacity=".5"/>
  <circle cx="396" cy="94" r="23" fill="#fff3be"/>
  <path fill="#ffdeb2" d="M122 65l64-9 24 1 18-4 38-1 61 4-56 1-23 3-36 1-8 3zm171 16 48-6 41 2-17 2zm121 7 48-7 17 3 45-3 87-1-36 4-60 1-11 3zm-144-18 25-3 20 1-14 2z"/>
  <path fill="#ad7083" d="M0 87l86 21 60-11 43-17 42 6 15 5 10-1 31 13 26-2 46 12 76-5 39-5 17-5 31 4 61-25 57 10v71H0z"/>
  <path fill="#775873" d="M0 109h82v10h67v-9h17V95h21v17h26V97h17v12h14v-6h18v11h29V86h17v28h7v-13h24v15h25v-7h18v9h32v-6h9V98h14v14h27v-7h26v7h84V97h55v14h21v52H0z"/>
  <path fill="#ffdca2" d="M295 92h10v2h-10zm0 6h10v2h-10zm0 7h4v3h-4zm26-1h6v3h-6zm-149 1h11v2h-11zm51-4h4v3h-4zm203 1h4v2h-4zm7 0h2v2h-2zm-65 11h7v2h-7z"/>
  <path fill="#524668" d="M0 120h190l17-9 22 9h26v-9h12v12h57l20-9 21 10h39v-4h24v7h19v-15h20v9h86v-2h87v90H0z"/>
  <use href="#trPole" x="253" y="49"/><use href="#trPole" x="519" y="46"/>
  <path fill="none" stroke="#785672" stroke-width="1.5" d="M0 65q89 33 241-8 140 27 266-3 54 12 133 10M0 51q156 36 267 6 120 19 266-3 42 8 107 9M0 76q108 22 254-6 156 25 266-2 70 15 120 11"/>
  <path fill="#ffeac7" opacity=".18" d="M155 38h39l90 105h-40zm44 0h10l90 105h-10zm212 0h96l88 105h-96z"/>
  <path fill="url(#trWall)" fill-rule="evenodd" d="M0 0h640v200H0zM-6 46h79q13 0 13 13v147H-6zM159 43q0-10 11-10h354q11 0 11 10v85q0 10-11 10H170q-11 0-11-10zm421 0q0-10 11-10h55v105h-55q-11 0-11-10z"/>
  <path stroke="#252941" stroke-width="7" fill="none" d="M-6 43h80q15 0 15 15v145m67-159q0-14 13-14h356q13 0 13 14v84q0 13-13 13H169q-13 0-13-13zm421 0q0-14 13-14h60m-73 112q0 13 13 13h60"/>
  <path d="M161 139h370m51 0h58M92 59v141M128 0v200" fill="none" stroke="#e4a398" stroke-width="2"/>
  <path d="M122 0v200" stroke="#1a2038" stroke-width="5"/>
  <path d="M141 167q0-13 12-13h487v46H141z" fill="url(#trSeat)"/>
  <path d="M144 161q2-6 11-6h485" stroke="#e3948c" stroke-width="3" fill="none"/>
  <path stroke="#372d50" stroke-width="2" d="M226 155v45m81-45v45m81-45v45m81-45v45m81-45v45m81-45v45"/>
  <path stroke="#252942" stroke-width="10" fill="none" d="M143 0v200M559 0v146q0 10 12 20l16 14v20"/>
  <path stroke="#dc9e92" stroke-width="2" fill="none" d="M148 0v200M555 0v146q0 10 12 20l16 14v20"/>
  <path fill="#202640" d="M0 0h640v18H0z"/><path fill="#d59a91" d="M0 18h640v2H0z"/>
  <g transform="translate(0 12)">
    <use href="#trGrip" x="42"/><use href="#trGrip" x="195"/><use href="#trGrip" x="287"/><use href="#trGrip" x="379"/><use href="#trGrip" x="471"/><use href="#trGrip" x="610"/>
  </g>
`;

export const nurse = `
  <defs>
    <linearGradient id="nrSky" x2="0" y2="1"><stop stop-color="#89c5ce"/><stop offset="1" stop-color="#fff2bc"/></linearGradient>
    <linearGradient id="nrCurtain"><stop stop-color="#89bdbe"/><stop offset="1" stop-color="#e9f4d7"/></linearGradient>
    <linearGradient id="nrDesk" x2="1" y2=".2"><stop stop-color="#af797b"/><stop offset=".7" stop-color="#ffcc9e"/><stop offset="1" stop-color="#edad8c"/></linearGradient>
  </defs>
  <path fill="#8bb2b3" d="M0 0h640v200H0z"/>
  <path fill="url(#nrSky)" d="M140 0h427v123H140z"/>
  <path fill="#fff6db" d="M206 29q11-10 35-10 24-26 64 0 25-8 39 5 20-4 30 5zm224-23h43l30 4h-75z"/>
  <path fill="#a3c698" d="M139 85q34-35 66-7 12-41 52-15 27-32 52 7 45-31 85-4 5-11 19-12 20-31 50-14 31-23 65 14l42-4v75H139z"/>
  <path fill="#6da899" d="M139 96q42-36 83-6 31-17 58 6 24-45 62-9 28-21 66-4 48-28 75 0 40-57 85-25v67H139z"/>
  <path fill="#fff8d9" d="M140 94h425v14H140zM273 0h11v94h-11zm146 0h11v96h-11z"/>
  <path fill="#527c89" d="M272 0h4v94h-4zm145 0h4v94h-4zM140 96h425v6H140zM140 109h425v9H140z"/>
  <path fill="#cbe4cc" d="M195 118h356v39H195z"/>
  <path fill="url(#nrCurtain)" d="M115 0h110q-14 85 47 126-49-5-48 12l-99-1zm361 0h164v138H498q11-45-22-138Z"/>
  <path fill="#f8f7d8" opacity=".76" d="M189 0h28q-7 81 55 126l-26-2q-37-27-57-124zm311 0h23q25 47 28 131l-24-4q-4-68-27-127zm51 0h15q28 80 43 133h-32z"/>
  <path fill="#77a6ab" d="M173 0q13 82 52 137l-19 4q-21-58-33-141zM537 0q17 52 23 142h16z"/>
  <path fill="#557c8b" d="M0 0h133v144H0z"/><path fill="#a4cfd0" d="M5 7h115v80H5z"/>
  <path fill="#6a969f" d="M5 43h115v5H5zm55-36h4v80h-4zM5 95h115v41H5z"/>
  <path fill="#ebf3dc" d="M13 20h15v23H13zm19 0h13v23H32zm37-4h21v27H69zm26 8h14v19H95zM11 60h41v10H11zm0 12h41v10H11zm61-8h35v18H72zM44 104h31v4H44z"/>
  <path fill="#de8782" d="M77 20h5v14h-5zm-4 4h13v5H73z"/>
  <path fill="#527486" d="M0 112h185q15 0 15 15v39H0z"/>
  <path fill="#f8ecd6" d="M0 108q15-20 65-13l31 14h66q25 0 28 15v25H0z"/>
  <path fill="#a6cbc5" d="M0 114h171q-12 8-12 29l-90 11H0z"/>
  <path fill="#669dac" d="M34 81q-12 0-12 12v61h6V94q0-7 6-7h82q6 0 6 7v61h6V93q0-12-12-12Z"/>
  <path fill="url(#nrDesk)" d="M0 153 640 119v81H0z"/>
  <path fill="#ffe7ad" d="m228 141 81-4-94 63H100zm100-5 156-8-88 72H231z"/>
  <path fill="#926c76" opacity=".6" d="m231 177 123-18 68-4-94 33h-140zm236-32-93 33 79-6 48-24z"/>
  <path fill="#323c57" d="m245 169 100-24 77 7v6l-98 26-79-9z"/>
  <path fill="#57687c" d="m245 169 99-26 78 8-98 27z"/>
  <path fill="#fff9e6" d="m260 168 84-22 64 6-85 23z"/>
  <path fill="#f5c574" d="m334 149 11-3 62 6-11 3z"/>
  <path fill="#fff1cf" d="m441 100 7 42q22 9 50-1l4-42z"/>
  <ellipse cx="471.5" cy="100" rx="30.5" ry="6" fill="#659598"/>
  <path stroke="#c37068" stroke-width="6" d="m461 100-12-40"/><path stroke="#365b77" stroke-width="6" d="m475 102 9-52"/><path stroke="#e4ae6c" stroke-width="6" d="m482 101 19-38"/>
  <path fill="#d08678" d="M468 114h7v21h-7zm-7 7h21v7h-21z"/>
  <path fill="#fff3cd" d="m498 174 142-19v45H517z"/><path fill="#fce2b6" d="m542 190 98-15v6z"/>
`;

export const letter = `
  <defs>
    <linearGradient id="ltrWood" x2=".65" y2="1"><stop stop-color="#42304b"/><stop offset=".57" stop-color="#995f60"/><stop offset="1" stop-color="#eaa174"/></linearGradient>
    <linearGradient id="ltrPaper" x2="0" y2="1"><stop stop-color="#fff7d0"/><stop offset="1" stop-color="#edb77a"/></linearGradient>
  </defs>
  <path fill="#382b40" d="M0 0h640v200H0z"/>
  <path fill="url(#ltrWood)" d="M0 24 598 0l42 8v192H0z"/>
  <path fill="#ffc17c" opacity=".32" d="M225 0h188L210 200H15zm218 0h86L341 200h-89z"/>
  <path stroke="#492a41" opacity=".38" fill="none" stroke-width="2" d="m10 82 613-20m-599 59 601-22M0 160l635-17M0 195l622-12M32 91q84-9 141-4t113-3m179 44q110-14 140-6"/>
  <g transform="translate(415 45) rotate(12)">
    <path fill="#37354c" d="M0 7h145v114H0z"/>
    <path fill="#d88a76" d="M4 4h137v110H4z"/>
    <path fill="#733f53" d="M10 0h141v107H10z"/>
    <path fill="none" stroke="#dca573" stroke-width="2" d="M17 7h127v93H17z"/>
    <path fill="#493247" d="M29 0h6v107h-6z"/>
  </g>
  <g transform="translate(65 51) rotate(9)">
    <path fill="#edcc9a" d="M0 0h135v111H0z"/>
    <path fill="#594969" d="M7 7h121v82H7z"/>
    <path fill="#db9383" d="M7 84V65l27-19 28 21 28-12 38 14v16z"/>
    <circle fill="#fbd29b" cx="43" cy="32" r="12"/>
  </g>
  <g transform="translate(312 106) rotate(-8)">
    <path fill="#533045" opacity=".45" d="M-119 68v-99l97-62 129 74V76Z" transform="translate(-8 3)"/>
    <path fill="#eda96e" d="m-112-26 97-65q10-7 20 0l107 65V69h-224Z"/>
    <path fill="#c87a61" d="m-112-26 102-54 122 54V69h-224Z"/>
    <path fill="#fff6ce" d="M-100-58h198V56h-198z"/>
    <path fill="#efb47a" d="M-94-52H91v86H-94z"/>
    <path fill="#fff1be" d="M-92-50H89v74H-92z"/>
    <path fill="#99bbaf" d="M-87-45H84v49H-87z"/>
    <circle cx="32" cy="-27" r="13" fill="#fff5ba"/>
    <path fill="#53768c" d="m-87-28 33 7 19 12 46-1 73-16V6H-87z"/>
    <path fill="#69a5ab" d="M-87-13H84v26H-87z"/>
    <path stroke="#ffe8ab" stroke-width="2" d="M15-10h32M24-6h17M17-2h21M26 2h19"/>
    <path fill="url(#ltrPaper)" d="M-112-26 3 31l109-57V69h-224Z"/>
    <path fill="#d09666" d="M-112 69-9 14q8-4 16 0l105 55Z"/>
    <path fill="#ffdf9e" d="M-112 69-9 17q8-4 16 0l105 52Z"/>
  </g>
  <path fill="#493043" d="m0 0 68 0-48 200H0zm640 0h-64l42 200h22z"/>
  <path fill="#c67e64" d="M0 0h45L1 164zm640 0h-46l46 165zM0 184l640-17v33H0z"/>
  <path fill="#f2ac6f" d="m0 184 640-17v6L0 190z"/>
  <path fill="#704052" d="m0 194 640-17v23H0z"/>
  <path fill="#f8d091" d="m21 200 7-11 71-2-12 13z" opacity=".4"/>
  <g fill="#ffdf94"><circle cx="123" cy="32" r="2"/><circle cx="162" cy="19" r="1"/><circle cx="142" cy="112" r="1.5"/><circle cx="465" cy="40" r="1.5"/><circle cx="508" cy="124" r="2"/></g>
`;

const desk = `
  <defs>
    <linearGradient id="calSky" x2="0" y2="1"><stop stop-color="#20233e"/><stop offset=".76" stop-color="#525589"/><stop offset="1" stop-color="#9c779e"/></linearGradient>
    <linearGradient id="calDesk"><stop stop-color="#242843"/><stop offset=".62" stop-color="#545a7f"/><stop offset="1" stop-color="#332e51"/></linearGradient>
    <linearGradient id="calPage" x2="1" y2=".3"><stop stop-color="#737eaa"/><stop offset="1" stop-color="#c5dfe2"/></linearGradient>
    <g id="calRing">
      <circle cy="6" r="3" fill="#3e395d"/>
      <path d="M-2 6v-9q0-6 4-6t4 8" stroke="#272940" stroke-width="4" fill="none"/>
      <path d="M0-7q5-4 6 5" stroke="#f7bc9b" stroke-width="1.5" fill="none"/>
    </g>
    <path id="calRow" d="M0 0h18v11H0zm24 0h18v11H24zm24 0h18v11H48zm24 0h18v11H72zm24 0h18v11H96zm24 0h18v11h-18zm24 0h18v11h-18z"/>
  </defs>
  <path fill="url(#calSky)" d="M0 0h640v140H0z"/>
  <path fill="#ffe3ac" d="M501 12a15 15 0 1 0 18 21q-20 2-18-21Z"/>
  <path fill="#8d87bb" opacity=".45" d="m338 38 43-6 11 1 28-2 26 4-47 2zm115 13 111-8 47 3-59 4z"/>
  <path fill="#343655" d="M0 88h288V60h43v19h16V50h26v24h46v10h38V68h29v10h57V60h34v32h63v50H0z"/>
  <path fill="#242744" d="M0 115h322V96h88V76h35v30h40l22-12 24 12h52V75h37v11h20v60H0z"/>
  <path stroke="#fbc599" stroke-width="3" d="M352 60h5m6 0h5m-16 10h5m108 6h7m78-9h7m8 0h6m-22 8h6M422 83h6m6 0h5m-9 8h4m-17 6h6m-31 6h8m192-15h7m6 0h6m-19 7h7"/>
  <path fill="#1d213c" d="M0 0h106v129H0zm322 0h12v122h-12zm268 0h11v131h-11zM0 118h640v16H0z"/>
  <path fill="#696a92" d="M0 118h640v4H0zM333 0h2v118h-2zM600 0h2v118h-2z"/>
  <path fill="url(#calDesk)" d="M0 134h640v66H0z"/>
  <path fill="#9297bb" opacity=".18" d="M445 134h130l-72 66H339zM333 134h62l-88 66h-73z"/>
  <path fill="#24233e" d="m65 191 74-46 238-6-86 46z"/>
  <g transform="translate(158 30) rotate(-4)">
    <path fill="#352f4c" d="M0 0h193l32 137-35 9H-20Z"/>
    <path fill="#56658a" d="M192 0h4l31 139-40 6v-4l34-7Z"/>
    <g transform="skewX(-10)">
      <path fill="#313755" d="M0 0h193v146H0z"/>
      <path fill="url(#calPage)" d="M0 0h193v134H0z"/>
      <path fill="#7187a5" d="M0 0h193v18H0z"/>
      <path fill="#444766" d="M15 24h162v2H15z"/>
      <g fill="#55648d" opacity=".58">
        <use href="#calRow" x="15" y="35"/><use href="#calRow" x="15" y="54"/>
        <use href="#calRow" x="15" y="73"/><use href="#calRow" x="15" y="92"/>
        <use href="#calRow" x="15" y="111"/>
      </g>
      <g stroke="#bb4e62" stroke-width="3.5" fill="none"><ellipse cx="120" cy="78" rx="14" ry="11" transform="rotate(-14 120 78)"/><path d="M111 87q21 4 23-11"/></g>
      <use href="#calRing" x="16"/><use href="#calRing" x="36"/><use href="#calRing" x="56"/><use href="#calRing" x="76"/><use href="#calRing" x="96"/><use href="#calRing" x="116"/><use href="#calRing" x="136"/><use href="#calRing" x="156"/><use href="#calRing" x="176"/>
    </g>
  </g>
  <path fill="#534e72" d="M0 0h84L53 154H0z"/>
  <path fill="#373654" d="M0 0h55L21 169H0z"/>
`;

const phone = `
  <path fill="#24273e" d="m357 183 102-37 96 8v7l-92 36-106-7z"/>
  <path fill="#55729c" d="m357 183 102-37 96 8-92 36z"/>
  <path fill="#8ebed4" d="m372 181 88-32 80 6-80 32z"/>
  <path fill="#b5d8e3" d="m380 180 71-26 16 1-68 26zm37 2 69-26 30 2-68 26z"/>
`;

export const calendar = desk + phone;
const midnight = `
  <g transform="translate(54 0)">${desk}</g>
  <g transform="translate(8 41) scale(.79)">${phone}</g>`;

// The side panels recall what each of them saw. Keep the letter/calendar
// in the present and crop around the detail that went with each reply.
function triptych(present, [left, leftX], [right, rightX]) {
  // Both memories may define the same local gradient or symbol (e.g. sky).
  const firstPanel = left.replace(/(id="|href="#|url\(#)/g, '$1echo-');
  return `
    <defs>
      <clipPath id="echoLeft"><path d="M0 0h192l-44 200H0Z"/></clipPath>
      <clipPath id="echoRight"><path d="M492 0h148v200H448Z"/></clipPath>
      <linearGradient id="echoTint" x2="0" y2="1">
        <stop stop-color="#fff1c7" stop-opacity=".24"/>
        <stop offset=".55" stop-color="#bb8598" stop-opacity=".08"/>
        <stop offset="1" stop-color="#33294c" stop-opacity=".48"/>
      </linearGradient>
    </defs>
    ${present}
    <g clip-path="url(#echoLeft)">
      <g transform="translate(${85 - leftX} 0)">${firstPanel}</g>
    </g>
    <g clip-path="url(#echoRight)">
      <g transform="translate(${555 - rightX} 0)">${right}</g>
    </g>
    <path fill="url(#echoTint)" d="M0 0h192l-44 200H0ZM492 0h148v200H448Z"/>
    <path stroke="#392943" stroke-width="10" opacity=".44" d="M195 0 151 200M489 0 445 200"/>
    <path stroke="#ffe7bd" stroke-width="3" d="M192 0 148 200M492 0 448 200"/>`;
}

export function mahoMemories(first, second) {
  // When they split at the diner, neither of them went to the station.
  if (first === 3) return [[diner, 460], [mahoReplies[3], 405]];
  return [
    [mahoReplies[first], [295, 383, 330][first]],
    [mahoFarewells[second], [460, 510, 505, 395][second]]];
}

export function rikuMemories(first, second) {
  if (first === 3) return [[rikuReplies[3], 321], [dinerRiku, 465]];
  return [
    [rikuFarewells[second], [120, 172, 155, 220][second]],
    [rikuReplies[first], [421, 195, 235][first]]];
}

export const mahoEnd = (first, second) => triptych(letter, ...mahoMemories(first, second));
export const rikuEnd = (first, second) => triptych(midnight, ...rikuMemories(first, second));
