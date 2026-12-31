import { diner, dinerRiku, mahoReplies, rikuReplies } from './diner.mjs?v=3';
import { mahoFarewells, rikuFarewells } from './station.mjs?v=3';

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
    <linearGradient id="calDawn" x2="0" y2="1">
      <stop stop-color="#b889a1"/><stop offset="1" stop-color="#ffce85"/>
    </linearGradient>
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
  <ellipse fill="#98cbe3" opacity=".24" cx="316" cy="182" rx="144" ry="25"/>
  <ellipse fill="#25283e" cx="330" cy="183" rx="103" ry="11"/>`;

// Riku is down to one event. Its sunrise echoes the card in Maho's envelope.
export const calendar = desk + `
  <g transform="translate(320 119) rotate(8)">
    <rect x="-88" y="-112" width="176" height="300" rx="24" fill="#191c35" stroke="#8899b7" stroke-width="4"/>
    <rect x="-79" y="-103" width="158" height="280" rx="17" fill="#374571"/>
    <path stroke="#191c35" stroke-width="8" stroke-linecap="round" d="M-14-99h28"/>
    <g transform="translate(-50 -72)">
      <rect x="-15" y="-13" width="30" height="27" rx="4" fill="#d4f2ed"/>
      <path fill="#f08075" d="M-15-13h30v9h-30Z"/>
      <path stroke="#ddefff" stroke-width="4" stroke-linecap="round" d="M-8-16v6m16-6v6"/>
      <path fill="#d25460" d="M0 10Q-13 0-5-2Q-2-3 0 0Q3-4 6-2Q13 1 0 10Z"/>
    </g>
    <path d="M-21-78h52m-52 12h34" stroke="#bbd4eb" stroke-width="5" stroke-linecap="round"/>
    <rect x="-68" y="-46" width="136" height="100" rx="10" fill="#f6f2dd"/>
    <path fill="url(#calDawn)" d="M-62-34q0-6 6-6H56q6 0 6 6V8H-62Z"/>
    <circle cx="14" cy="-14" r="14" fill="#fff8bf"/>
    <path fill="#735d80" d="M-62-22l24 6 16 11 24 3 31-5 29-12V9H-62Z"/>
    <path fill="#5192a3" d="M-62-7H62v22H-62Z"/>
    <path stroke="#ffe5ab" stroke-width="3" d="M-2-5h32M4 1h21m-16 6h12"/>
    <path stroke="#4d5974" stroke-width="5" stroke-linecap="round" d="M-54 28h52m-52 12h30"/>
    <g transform="translate(43 33)" fill="none" stroke="#c94555" stroke-width="4" stroke-linejoin="round" stroke-linecap="round">
      <path d="M-11-7h22m-14-5h6M-8-2l1 13H7L8-2M0-1v6"/>
    </g>
    <path stroke="#7387b1" stroke-width="2" d="M-64 69H64M-64 89H64"/>
  </g>`;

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
export const rikuEnd = (first, second) => triptych(calendar, ...rikuMemories(first, second));
