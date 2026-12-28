import { mahoMemories, rikuMemories } from './memories.mjs?v=2';

// A pair of illustrated cards on the desk. Namespace each drawing's local
// references because the two cards can share symbols and gradients.
function card([drawing, focus], x, y, tilt, name) {
  const scene = drawing.replace(/(id="|href="#|url\(#)/g, '$1' + name + '-');
  return `
    <g transform="translate(${x} ${y}) rotate(${tilt})">
      <rect x="-108" y="-67" width="201" height="152" rx="5" fill="#241c35" opacity=".4"/>
      <rect x="-100" y="-74" width="200" height="151" rx="4" fill="#fff6dc"/>
      <svg x="-91" y="-65" width="182" height="122" viewBox="${focus - 147} 0 294 200" overflow="hidden">${scene}</svg>
      <path stroke="#e5b989" stroke-width="3" d="M-90 66h44"/>
    </g>`;
}

const memo = `
  <g transform="translate(530 104) rotate(8)">
    <path fill="#522e44" opacity=".3" d="M-86-67H74V81H-86Z"/>
    <path fill="#fff2ba" d="M-80-76H80V52L56 76H-80Z"/>
    <path fill="#e9b467" d="M56 76V52H80Z"/>
    <path stroke="#e1b579" stroke-width="2" d="M-64-16H64M-64 4H64M-64 24H64M-64 44H64"/>
    <path fill="none" stroke="#514063" stroke-width="4" stroke-linecap="round" d="M-61-29q6-10 8-2t12-3q7 15 13 0l8 4m9 0 9-6q3 16 12 0l6 5m10 0 11-2"/>
    <path stroke="#bb7054" stroke-width="6" stroke-dasharray="5 12" d="M-62-66H66"/>
  </g>
  <g transform="translate(588 66) rotate(32)">
    <rect x="-7" y="-41" width="14" height="131" rx="4" fill="#3e4360"/>
    <path fill="#548990" d="M-6-30h12V84H-6Z"/><path fill="#93d6ca" d="M-5-29h4V80h-4Z"/>
    <path fill="#ffc47a" d="M-7 86H7L0 103Z"/><path fill="#393552" d="M-3 96h6l-3 8Z"/>
  </g>`;

function desk([left, right], night) {
  return `
    <path fill="${night ? '#383854' : '#b5725c'}" d="M0 0h640v200H0Z"/>
    <path fill="${night ? '#7173a1' : '#ffca85'}" d="M122 0h183L181 200H0ZM332 0h318v200H210Z"/>
    <path stroke="#33223e" opacity=".21" stroke-width="4" d="M0 68h640M0 158h640"/>
    ${card(left, 121, 101, -8, 'left')}
    ${card(right, 326, 100, 5, 'right')}
    ${memo}`;
}

export const mahoAnswer = (first, second) => desk(mahoMemories(first, second), false);
export const rikuAnswer = (first, second) => desk(rikuMemories(first, second), true);
