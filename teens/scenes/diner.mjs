const mahoTable = `
  <defs>
    <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#98c5d0"/><stop offset="1" stop-color="#ffe6c8"/></linearGradient>
    <linearGradient id="seat" x2="0" y2="1"><stop stop-color="#587285"/><stop offset="1" stop-color="#303554"/></linearGradient>
    <linearGradient id="wood" x2=".9" y2=".4"><stop stop-color="#ffe3b3"/><stop offset="1" stop-color="#d48c78"/></linearGradient>
    <linearGradient id="glass" x2="1" y2=".15"><stop stop-color="#88b8cb"/><stop offset=".17" stop-color="#e0f3e9"/><stop offset=".6" stop-color="#95cad0"/><stop offset="1" stop-color="#59889f"/></linearGradient>
    <g id="cup">
      <path fill="#ece6cf" opacity=".75" d="M-40 0h80L33 95h-66Z"/>
      <path fill="url(#glass)" d="M-38 20h76l-5 75q-4 9-33 9t-33-9Z"/>
      <ellipse cy="20" rx="38" ry="9" fill="#eafff3"/>
      <path fill="#6b9bb2" d="m-33 20 18-9 13 17-5 15-22 2Zm38-8 20-3 10 11-17 23-13-7Z"/>
      <path fill="#bfebea" d="m-33 20 7-12 20 3 4 17-21 3Zm34-6L19 2l16 9-3 10-21 3Zm-6 26 16-10 14 14-6 12-17 1Z"/>
      <path fill="#fffde8" d="m-33 20 7-12 20 3-17 7Zm34-6L19 2l16 9-17 2-7 11Zm-6 26 16-10 14 14-14-8Z"/>
      <path fill="none" stroke="#fff7d9" stroke-width="2" d="M-40 0l7 95q4 9 33 9t33-9l7-95M-31 7l5 71"/>
      <ellipse rx="40" ry="9" fill="none" stroke="#fffde9" stroke-width="2.4"/>
      <path d="M-32 85q19 14 65 1l-1 10q-20 10-49 4l-11-6 17 1Z" fill="#557893"/>
      <path d="m-19 43 1 40m23-9v14m28-49-3 39M-20 96q14 5 32 1" stroke="#fff" opacity=".8" stroke-width="3"/>
      <g fill="#5c8ea3" stroke="#e7f9ef" stroke-width="1.3"><circle cx="-8" cy="52" r="2"/><circle cx="19" cy="62" r="3"/><circle cx="14" cy="73" r="1.7"/><circle cx="-6" cy="80" r="3"/></g>
    </g>
  </defs>
  <path fill="url(#sky)" d="M0 0h640v200H0z"/>
  <path fill="#9bb3bd" d="M0 12h85v22h55V14h26V5h43v17h82V9h42v28h40v60H0Z"/>
  <path fill="#ffedce" d="M0 33h96v38H0zm124-6h79v42h-79zm115 7h77v32h-77z"/>
  <path fill="#7995aa" d="M0 46h95v19H0zm128-10h31v28h-31zm54 0h17v28h-17zm62 9h63v20h-63z"/>
  <path fill="#e09c80" d="M0 29h103l-8 13H0zm232 4h90v8h-90z"/>
  <path d="M0 65h370v46H0z" fill="#9791a2"/>
  <path stroke="#fff3d1" stroke-width="3" d="M0 78h101m29 0h91m52 0h71"/>
  <path stroke="#4a536e" stroke-width="6" d="M121 0v72m140-72v68"/>
  <path fill="#70a29e" d="M44 67V48q8-9 13-6-6-24 9-26 8-26 30-15 23 3 16 24 14 11 2 27l-9 14Zm209-5q-8-17 9-20-3-25 15-24 6-22 28-18 29 9 20 29l26 35Z"/>
  <path fill="#bad1aa" d="M62 31Q47 18 70 8q0-13 21-8l10 14-18-2-5 14Zm206 0q7-29 29-24l9 10-19 1Z"/>
  <path d="M-10 0h82L3 97H0zm119 0h15L52 96H37zM242 0h49l-66 94h-51Z" fill="#fff8dc" opacity=".3"/>
  <path d="M0 87h373v16H0zM127 0h14v99h-14zM316 0h39v91h-39z" fill="#3b405f"/>
  <path fill="#feceb0" d="M126 0h3v87h-3zm187 0h4v87h-4z"/>
  <path fill="url(#seat)" d="M345 103V22q0-14 14-14h281v192H345Z"/>
  <path fill="none" stroke="#80a4ab" stroke-width="3" d="M348 84V30q0-14 15-14h277"/>
  <path fill="#303752" d="M401 27h5v78h-5zm109 0h5v108h-5zm109 0h5v134h-5z"/>
  <path fill="url(#wood)" d="M0 103 404 82l302 102v16H0Z"/>
  <path fill="#ffefbd" d="M0 103 311 87l241 113H262Z" opacity=".66"/>
  <path fill="#be796d" d="M0 103 126 96l249 104h-32ZM0 140l201 60H0Z" opacity=".47"/>
  <path fill="#724c61" opacity=".42" d="m315 102 47-5 150 55-43 13ZM154 163l65-3 97 40H216Z"/>
  <use href="#cup" transform="translate(338 33) scale(.73)"/>
  <ellipse cx="188" cy="166" rx="47" ry="11" fill="none" stroke="#fff4da" stroke-width="2"/>
  <use href="#cup" transform="translate(188 63)"/>
`;

export const diner = mahoTable + `
  <path fill="#724c61" opacity=".6" d="m380 139 121-16 138 70-175 7Z"/>
  <path fill="#292e4a" d="m369 136 125-13 69 45v7q0 5-9 6l-126 13-64-50v-5Z"/>
  <path fill="#4c5777" stroke="#637d93" stroke-width="2" d="m374 135 114-13q6-1 12 2l61 44q2 3-5 4l-119 14q-8 1-13-2l-58-43q-5-5 8-6Z"/>
  <path fill="#758ca0" d="m389 135 57-6 39 49-47 6Z" opacity=".6"/>
  <ellipse cx="394" cy="143" rx="11" ry="6" fill="#252a45" stroke="#b0ccd0" stroke-width="2"/>
  <ellipse cx="392" cy="142" rx="4" ry="2" fill="#708aab"/>
  <ellipse cx="414" cy="141" rx="4" ry="2.3" fill="#ffecbb"/>
`;

const chipDefs = `
    <linearGradient id="plate" x2=".8" y2=".62"><stop stop-color="#fffdf0"/><stop offset=".65" stop-color="#fef0d7"/><stop offset="1" stop-color="#bbc4c7"/></linearGradient>
    <g id="chip">
      <path fill="#d17a37" d="M-66-3 61-6l6 6-5 7-125 3-6-5Z"/>
      <path fill="#ffc45a" d="M-66-5 61-6l-3 8-121 2Z"/>
      <path fill="#ffe89a" d="m-66-5 127-1-5 3-105 1-14 6Z"/>
      <path fill="#e89b44" d="m-63 4 8-1-7 7-7-5 3-10Zm39-3 7-1-2 3-5 1Z"/>
    </g>
`;

const ketchupDish = `<path d="M351 70q33-17 84 1l36 33q2 11-39 12l-45-11Z" fill="#ae7b6e" opacity=".6"/>
  <path fill="#b1c4c9" d="M339 54h97l-9 37c-4 14-69 14-77 1Z"/>
  <path fill="#fff2d7" d="m339 54 57 14-10 33q-30 0-36-9Z"/>
  <ellipse cx="387" cy="54" rx="49" ry="19" fill="#fffae8"/>
  <ellipse cx="387" cy="54" rx="42" ry="14" fill="#a03d46"/>
  <path fill="#de5547" d="M347 58q6-11 29-10 14 1 24-3l-2 4q24-1 29 9-36 19-80 0Z"/>
  <path d="M361 56q9-6 23-4m4 9 18-3" stroke="#ffb073" fill="none" stroke-width="3" stroke-linecap="round"/>`;

const sharedPlate = (dip = ketchupDish) => `
  <ellipse cx="295" cy="158" rx="258" ry="75" fill="#664562" opacity=".46"/>
  <ellipse cx="248" cy="127" rx="262" ry="82" fill="#73869f"/>
  <ellipse cx="248" cy="111" rx="264" ry="88" fill="url(#plate)" stroke="#fff6df" stroke-width="4"/>
  <ellipse cx="250" cy="107" rx="235" ry="72" fill="none" stroke="#59929d" stroke-width="3"/>
  <ellipse cx="247" cy="100" rx="208" ry="64" fill="#d9c8b4"/>
  <ellipse cx="243" cy="107" rx="208" ry="60" fill="#fff0cf"/>
  <ellipse cx="245" cy="117" rx="157" ry="40" fill="#ce986e"/>
  <use href="#chip" transform="translate(156 99) rotate(-5)"/>
  <use href="#chip" transform="translate(176 78) rotate(-11)"/>
  <use href="#chip" transform="translate(166 110) rotate(1)"/>
  <use href="#chip" transform="translate(234 121) rotate(-2)"/>
  <use href="#chip" transform="translate(274 127) rotate(8)"/>
  <use href="#chip" transform="translate(180 123) rotate(9)"/>
  <use href="#chip" transform="translate(250 138) rotate(-7)"/>
  <use href="#chip" transform="translate(321 124) rotate(-12)"/>
  <use href="#chip" transform="translate(247 66) rotate(4)"/>
  <use href="#chip" transform="translate(176 97) rotate(-20)"/>
  <use href="#chip" transform="translate(268 91) rotate(-8)"/>
  <use href="#chip" transform="translate(232 103) rotate(12)"/>
  <use href="#chip" transform="translate(195 70) rotate(30)"/>
  <use href="#chip" transform="translate(299 94) rotate(34)"/>
  <use href="#chip" transform="translate(233 76) rotate(-24)"/>
  <use href="#chip" transform="translate(256 64) rotate(12)"/>
  <use href="#chip" transform="translate(307 89) rotate(-17)"/>
  <use href="#chip" transform="translate(216 95) rotate(33)"/>
  <use href="#chip" transform="translate(181 111) rotate(-24)"/>
  <use href="#chip" transform="translate(256 96) rotate(-7)"/>
  <use href="#chip" transform="translate(112 127) rotate(12) scale(.81 1)"/>
  <use href="#chip" transform="translate(359 127) rotate(11) scale(.75 1)"/>
  ${dip}
  <g fill="#e49d59"><path d="m93 103 6-3 5 7-8 1zm182 51 5-3 2 5-5 2zm69-6 8-1-3 4h-3z"/><circle cx="155" cy="150" r="2"/><circle cx="287" cy="155" r="1.7"/></g>
`;

export const fries = `
  <defs>
    <linearGradient id="table" x2="1" y2=".4"><stop stop-color="#f5c99d"/><stop offset="1" stop-color="#cc8d79"/></linearGradient>
${chipDefs}
  </defs>
  <path fill="url(#table)" d="M0 0h640v200H0z"/>
  <path fill="#ffebb5" d="M0 0h263l377 167v33H400ZM327 0h72l241 105v30Z" opacity=".75"/>
  <path fill="#875870" d="M620 0h20v84L457 0ZM0 98l311 102H0Z" opacity=".38"/>
  <g fill="none" stroke="#fff8d4" stroke-width="2" opacity=".76">
    <ellipse cx="539" cy="46" rx="60" ry="18"/><ellipse cx="541" cy="47" rx="66" ry="20"/><ellipse cx="453" cy="17" rx="5" ry="2"/><ellipse cx="574" cy="77" rx="6" ry="2.5"/>
  </g>
${sharedPlate()}
  <path fill="#2e3553" d="m546 200 94-76v76Z"/>
  <path fill="#4c5777" stroke="#647e94" stroke-width="3" d="m530 200 110-87v87Z"/>
  <path fill="#697f99" d="m563 200 77-61v35l-32 26Z"/>
`;

const rikuTable = `
  <defs>
    <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#98c5d0"/><stop offset="1" stop-color="#ffe6c8"/></linearGradient>
    <linearGradient id="seat" x2="0" y2="1"><stop stop-color="#587285"/><stop offset="1" stop-color="#303554"/></linearGradient>
    <linearGradient id="wood" x2=".9" y2=".4"><stop stop-color="#ffe3b3"/><stop offset="1" stop-color="#d48c78"/></linearGradient>
    <linearGradient id="glass" x2="1" y2=".15"><stop stop-color="#88b8cb"/><stop offset=".17" stop-color="#e0f3e9"/><stop offset=".6" stop-color="#95cad0"/><stop offset="1" stop-color="#59889f"/></linearGradient>
    <g id="cup">
      <path fill="#ece6cf" opacity=".75" d="M-40 0h80L33 95h-66Z"/>
      <path fill="url(#glass)" d="M-38 20h76l-5 75q-4 9-33 9t-33-9Z"/>
      <ellipse cy="20" rx="38" ry="9" fill="#eafff3"/>
      <path fill="#6b9bb2" d="m-33 20 18-9 13 17-5 15-22 2Zm38-8 20-3 10 11-17 23-13-7Z"/>
      <path fill="#bfebea" d="m-33 20 7-12 20 3 4 17-21 3Zm34-6L19 2l16 9-3 10-21 3Zm-6 26 16-10 14 14-6 12-17 1Z"/>
      <path fill="#fffde8" d="m-33 20 7-12 20 3-17 7Zm34-6L19 2l16 9-17 2-7 11Zm-6 26 16-10 14 14-14-8Z"/>
      <path fill="none" stroke="#fff7d9" stroke-width="2" d="M-40 0l7 95q4 9 33 9t33-9l7-95M-31 7l5 71"/>
      <ellipse rx="40" ry="9" fill="none" stroke="#fffde9" stroke-width="2.4"/>
      <path d="M-32 85q19 14 65 1l-1 10q-20 10-49 4l-11-6 17 1Z" fill="#557893"/>
      <path d="m-19 43 1 40m23-9v14m28-49-3 39M-20 96q14 5 32 1" stroke="#fff" opacity=".8" stroke-width="3"/>
      <g fill="#5c8ea3" stroke="#e7f9ef" stroke-width="1.3"><circle cx="-8" cy="52" r="2"/><circle cx="19" cy="62" r="3"/><circle cx="14" cy="73" r="1.7"/><circle cx="-6" cy="80" r="3"/></g>
    </g>
  </defs>
  <g transform="translate(640 0) scale(-1 1)">
  <path fill="url(#sky)" d="M0 0h640v200H0z"/>
  <path fill="#9bb3bd" d="M0 12h85v22h55V14h26V5h43v17h82V9h42v28h40v60H0Z"/>
  <path fill="#ffedce" d="M0 33h96v38H0zm124-6h79v42h-79zm115 7h77v32h-77z"/>
  <path fill="#7995aa" d="M0 46h95v19H0zm128-10h31v28h-31zm54 0h17v28h-17zm62 9h63v20h-63z"/>
  <path fill="#e09c80" d="M0 29h103l-8 13H0zm232 4h90v8h-90z"/>
  <path d="M0 65h370v46H0z" fill="#9791a2"/>
  <path stroke="#fff3d1" stroke-width="3" d="M0 78h101m29 0h91m52 0h71"/>
  <path stroke="#4a536e" stroke-width="6" d="M121 0v72m140-72v68"/>
  <path fill="#70a29e" d="M44 67V48q8-9 13-6-6-24 9-26 8-26 30-15 23 3 16 24 14 11 2 27l-9 14Zm209-5q-8-17 9-20-3-25 15-24 6-22 28-18 29 9 20 29l26 35Z"/>
  <path fill="#bad1aa" d="M62 31Q47 18 70 8q0-13 21-8l10 14-18-2-5 14Zm206 0q7-29 29-24l9 10-19 1Z"/>
  <path d="M-10 0h82L3 97H0zm119 0h15L52 96H37zM242 0h49l-66 94h-51Z" fill="#fff8dc" opacity=".3"/>
  <path d="M0 87h373v16H0zM127 0h14v99h-14zM316 0h39v91h-39z" fill="#3b405f"/>
  <path fill="#feceb0" d="M126 0h3v87h-3zm187 0h4v87h-4z"/>
  <path fill="url(#seat)" d="M345 103V22q0-14 14-14h281v192H345Z"/>
  <path fill="none" stroke="#80a4ab" stroke-width="3" d="M348 84V30q0-14 15-14h277"/>
  <path fill="#303752" d="M401 27h5v78h-5zm109 0h5v108h-5zm109 0h5v134h-5z"/>
  <path fill="url(#wood)" d="M0 103 404 82l302 102v16H0Z"/>
  <path fill="#ffefbd" d="M0 103 311 87l241 113H262Z" opacity=".66"/>
  <path fill="#be796d" d="M0 103 126 96l249 104h-32ZM0 140l201 60H0Z" opacity=".47"/>
  </g>
`;

export const dinerRiku = rikuTable + `
  <path fill="#64475d" d="m92 141 233-13 175 72H195Z" opacity=".57"/>
  <path fill="#313652" d="m55 16 153 26 149-39-17 141-124 45-139-37Z"/>
  <path fill="#b5bfbd" d="m61 13 147 26 143-38-18 139-118 44-133-36Z"/>
  <path fill="#fcdfae" d="m69 12 137 27 5 137-125-32Z"/>
  <path fill="#fdf0ce" d="m210 40 138-40-20 136-113 41Z"/>
  <path fill="#fff8da" d="m76 19 124 23 4 111-115-29Z"/>
  <path fill="#df846a" d="m83 27 109 21v16L85 43zm143 14 112-33-2 16-111 33Z"/>
  <g transform="translate(144 92) skewY(12) scale(.8 .68)">
    <ellipse cy="5" rx="60" ry="37" fill="#b9c9cb"/>
    <ellipse rx="62" ry="35" fill="white"/>
    <ellipse rx="50" ry="28" fill="#9a4f45"/>
    <path d="M-27-22q9-13 25 1 10-6 18 6L30-7l12 1 5 14-25 15-22 3L-17 7Z" fill="#ffc46e"/>
    <path fill="#8eb697" d="M-46-5q-12-19 5-19 15-15 20 1 12 16-25 18Z"/>
    <path fill="#ec795c" d="M-4-9q23 1 26 24L5 8Z"/>
  </g>
  <path fill="#6b9894" d="m224 69 51-16-3 43-49 18zm55-17 55-17-5 43-54 17Z"/>
  <g transform="skewY(-17)">
    <ellipse cx="249" cy="160" rx="20" ry="12" fill="#ffecc6"/>
    <ellipse cx="249" cy="158" rx="14" ry="8" fill="#bc725a"/>
    <ellipse cx="302" cy="160" rx="21" ry="12" fill="#ffecc6"/>
    <ellipse cx="302" cy="158" rx="15" ry="8" fill="#f4ac52"/>
  </g>
  <path fill="#d8b998" d="m223 126 102-35-1 4-101 35zm0 9 72-24-2 4-70 24zm-130-4 67 15v4l-66-15Z"/>
  <path d="m204 39 8 140 4-1-6-140Z" fill="#978895"/>
  <path fill="#fff9d9" opacity=".28" d="m72 14 41 9 77 146-85-21Z"/>
  <path fill="#77546b" d="m384 110 39-3 129 74-43 4Z" opacity=".54"/>
  <use href="#cup" transform="translate(408 51) scale(.65)"/>
  <use href="#cup" transform="translate(542 107) scale(1.18)"/>
  <path d="M362 194q39-26 108 6H352Z" fill="#f5e8ce"/>
  <path d="M385 198q18-8 55 2" stroke="#709aa0" stroke-width="3" fill="none"/>
`;

export const dinerExit = `
  <defs>
    <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#81aabd"/><stop offset=".65" stop-color="#ffd4ac"/><stop offset="1" stop-color="#ffebb6"/></linearGradient>
    <linearGradient id="road" x2=".24" y2="1"><stop stop-color="#797890"/><stop offset="1" stop-color="#a38b94"/></linearGradient>
    <g id="tree">
      <path fill="#535770" d="M-4 1h8L2-26l9-16-11 11-9-11 7 18Z"/>
      <path fill="#52818a" d="M-3-30q-21 6-20-14-11-10 3-19 0-20 14-18 13-12 24 6 16 1 9 18 12 15-8 22l-6 8Z"/>
      <path fill="#80ad9b" d="M-22-48q-9-9 2-15 1-21 14-18 12-12 24 6l-7 8-15-4v11l-12 1Z"/>
      <path fill="#cbd699" d="m-17-65 5-12 10-5 9 4-11 4Z"/>
    </g>
  </defs>
  <path fill="url(#sky)" d="M0 0h640v137H0z"/>
  <path fill="#fff6d9" d="m122 39 96-10 3 4 57-3-63 9Zm192 25 33-7 23 1 20-4 71-2-40 8Zm182-39 42-13 62 3-22 6Z"/>
  <path fill="#ae9ea4" d="M100 75h89V43h44v9h25v28h23V64h44V52h26v42h67V73h31v-8h25V54h39v78H100Z"/>
  <path fill="#ffe1bd" d="M168 62h90v65h-90zm100 24h52v43h-52zm164-6h49v47h-49zm54-29h74v74h-74z"/>
  <path fill="#857b91" d="M188 77h57v8h-57zm83 18h44v5h-44zm222-31h58v9h-58zm0 18h58v9h-58z"/>
  <path fill="#616885" d="M145 100h110v31H145zm125 8h48v22h-48zm166-7h37v26h-37zm48 1h76v23h-76z"/>
  <path fill="#df917b" d="M150 92h109l6 11H139zm329 3h94v9h-94z"/>
  <path fill="#4a536e" d="M573 30h67v101h-67zM0 124h640v18H0z"/>
  <path fill="#ffdbb2" d="M0 126h640v6H0zM573 30l67-23v88l-67 5Z"/>
  <path fill="#5c6b82" d="m580 37 65-19v12l-65 17zm0 22 65-15v12l-65 12zm0 23 65-11v12l-65 8Z"/>
  <path fill="url(#road)" d="M0 133h640v67H0zM323 126l31-17h48l29 17Z"/>
  <path fill="#ffe1b2" d="m333 133 25-20-30 20Zm73-19 17 19h7Z"/>
  <use href="#tree" transform="translate(247 126) scale(.74)"/>
  <use href="#tree" transform="translate(317 126) scale(.56)"/>
  <use href="#tree" transform="translate(440 126) scale(.7)"/>
  <use href="#tree" transform="translate(569 126) scale(1.05)"/>
  <path fill="#e0c7b2" d="M100 183h540v17H100z"/>
  <path fill="#ffe7c2" d="M285 137h142l5 4H276zm-15 7h165l6 5H259zm-17 9h194l10 8H238zm-24 13h235l15 12H207Z"/>
  <g fill="none" stroke="#4d4e6b">
    <path stroke-width="4" d="M265 46h55m-29-25v104M455 36h54m-24-20v109"/>
    <path stroke-width="1.4" d="M107 7q96 37 184 23 94 27 194-4l165-61M91 23q135 39 200 15 99 23 194-4l173-58M291 41Q426 112 650 0"/>
  </g>
  <path fill="#343956" d="M492 0h14v188h-14zM391 14h108v8H391Z"/>
  <path fill="#8297a5" d="M491 0h4v188h-4z"/>
  <rect x="354" y="10" width="101" height="39" rx="12" fill="#454d68"/>
  <g fill="#252b48"><circle cx="372" cy="31" r="12"/><circle cx="405" cy="31" r="12"/><circle cx="437" cy="31" r="12"/></g>
  <circle cx="437" cy="31" r="16" fill="#ff775a" opacity=".25"/>
  <circle cx="437" cy="31" r="10" fill="#ff694f"/>
  <circle cx="435" cy="29" r="6" fill="#ffc175"/>
  <path fill="#474861" d="M0 0h155v200H0zM0 113h110v72H0z"/>
  <path fill="#79889a" d="M0 0h120v200H0z"/>
  <path fill="#484e69" d="M0 48h121v4H0zm0 68h120v46H0z"/>
  <path d="m0 2 62-2L0 148zm78-2h27L19 200H0Z" fill="#fff5cd" opacity=".19"/>
  <path d="M135 0h7v200h-7z" fill="#efbc9a"/>
  <path fill="#373b5a" d="m150 175 252 25H145zM480 184h33l110 16h-77z"/>
  <path fill="#8d8796" d="M577 200h63v-29l-59 12z"/>
  <path d="M640 158h-64q-18 0-18 18v25M617 159v41" stroke="#363c59" stroke-width="8" fill="none"/>
`;

// Across the table the dip is near Riku's left hand. Keep the plate and its shadow upright.
const nearDip = `<g transform="translate(-270 66)">${ketchupDish}</g>`;
const pushedPlate = rikuTable + `
  <defs>${chipDefs}</defs>
  <path fill="#71566c" opacity=".42" d="m98 164 93-6 98 42H136zm165-54 40-5 190 55-46 7Z"/>
  <use href="#cup" transform="translate(296 38) scale(.69)"/>
  <g transform="translate(271 63) scale(.57 .54)">${sharedPlate(nearDip)}</g>
  <use href="#cup" transform="translate(155 71) scale(.94)"/>
  <g stroke="#ffedca" fill="none" opacity=".67">
    <ellipse cx="162" cy="174" rx="52" ry="10" stroke-width="2"/>
    <ellipse cx="402" cy="181" rx="97" ry="21" stroke-width="3"/>
    <ellipse cx="406" cy="185" rx="96" ry="22"/>
  </g>`;

// Maho only sees the cloth cover. The printed pages face Riku.
const menuCover = mahoTable + `
  <path fill="#614061" opacity=".49" d="M318 102 524 91 640 137v63H478Z"/>
  <path fill="#3a304e" d="M345 3 465 22 583 4 565 115 456 102 316 125Z"/>
  <path fill="#853c4d" d="M344-4 465 16 583-2 566 109 456 96 319 118Z"/>
  <path fill="#b25555" d="M344-4 460 15 452 95 319 118Z"/>
  <path d="M352 8 450 23 442 87 332 105Zm123 14 97-12-14 88-92-10Z" stroke="#f9ba75" stroke-width="2.5" fill="none"/>
  <path fill="#ffc982" d="M522 60q-1-14-15-20-7 9 8 20-18-7-22 3 18 10 29-3Z"/>
  <path fill="#ffd99e" d="M387 35q-20 9-19 35l41-5q-2-23-22-30Z"/>
  <path stroke="#ffd99e" stroke-linecap="round" stroke-width="4" d="m363 76 51-6M389 37l1-6"/>
  <g transform="translate(253 119) rotate(-14) skewX(-8)">
    <rect x="-14" y="-9" width="121" height="204" rx="19" fill="#603847" opacity=".35"/>
    <rect x="-24" y="-17" width="117" height="202" rx="18" fill="#272843" stroke="#4c5777" stroke-width="4"/>
    <rect x="-17" y="-10" width="103" height="191" rx="13" fill="#c3e3dc"/>
    <path stroke="#272843" stroke-width="7" d="M21-7h26" stroke-linecap="round"/>
    <rect x="-10" y="13" width="89" height="29" rx="7" fill="#fbf6dd"/>
    <rect x="-10" y="48" width="89" height="29" rx="7" fill="#fbf6dd"/>
    <circle cx="4" cy="27" r="8" fill="#5b83a6"/><circle cx="4" cy="62" r="8" fill="#b76f87"/>
    <path stroke="#5d7687" stroke-width="4" d="M20 24h43m-43 8h28M20 59h49m-49 8h36"/>
  </g>`;

// Long afternoon shadows meet on the pavement on their way home.
const walkHome = `
  <defs>
    <linearGradient id="paving" x2=".7" y2="1">
      <stop stop-color="#fae4b0"/><stop offset=".57" stop-color="#f8c087"/><stop offset="1" stop-color="#c17b74"/>
    </linearGradient>
  </defs>
  <path fill="url(#paving)" d="M0 0h640v200H0Z"/>
  <path fill="#a67071" d="M0 0h339L71 200H0Z" opacity=".3"/>
  <path stroke="#ba8275" stroke-width="2" fill="none" opacity=".6" d="M0 34h640M0 109h640M160 0 15 200M260 0l-52 200M357 0l52 200M462 0l164 200"/>
  <path fill="#65516b" opacity=".38" d="M0 151 142 0h32L0 189Zm36 49L194 0h14L59 200Zm20-62 30-39 50 2-24 31ZM481 0h75l84 64v70Z"/>
  <path fill="#53506c" opacity=".85" d="M119 200l62-104q9-23 39-22l6-13q-26-27 4-47Q266-1 268 31q1 18-23 31l-2 17 16 11 30 53 43 23 35-36 37-65q8-9 22-10l2-13q-16-12-12-27 7-30 36-28 30 5 14 39l-17 16v15l30 13 20 130H365l27-94-13 34-37 38q-10 10-20 2l-52-26-22-32-15 78Z"/>
  <path fill="#5d6177" d="M0 0h119L0 124Zm563 0h77v54Z"/>
  <path stroke="#d5c5a8" stroke-width="6" d="M-5 124 115 0M640 52 564-4"/>
  <g fill="#6d977c"><path d="M0 0h57Q78 20 44 30 56 45 13 55L0 77Zm640 200h-55q-10-31 15-30 0-30 40-29Z"/></g>
  <path fill="#cad690" d="M0 23Q8 3 36 6 20 22 0 23Zm600 158q14-20 35-17-12 13-35 17Z"/>`;

// The ripples on Maho's side of the table are what Riku notices.
const unsteadyGlass = rikuTable + `
  <path fill="#724e69" opacity=".45" d="m176 134 105-3 137 69H219zm275 22 70-6 104 50H506Z"/>
  <use href="#cup" transform="translate(237 16) scale(1.17)"/>
  <use href="#cup" transform="translate(485 71) scale(.85)"/>
  <g fill="none" stroke="#fff8d4" stroke-linecap="round" stroke-width="3">
    <ellipse cx="236" cy="139" rx="56" ry="11"/>
    <path d="M175 47q-6 18 1 31m-12-37q-10 25-1 42m136-27q7 15 1 28m11-34q8 18 0 37"/>
    <ellipse cx="156" cy="147" rx="7" ry="3"/><ellipse cx="320" cy="131" rx="5" ry="2"/>
  </g>
  <path fill="#322e48" d="m316 164 85-14 86 40-17 10h-96Z"/>
  <path fill="#657b97" d="m314 159 89-14 86 40-92 15Z"/>
  <ellipse cx="344" cy="163" rx="10" ry="5" fill="#222440" stroke="#ccd7d2" stroke-width="2"/>`;

// Back outside, the entrance has already closed behind him.
const closedDoors = `
  <defs>
    <linearGradient id="lobby" x2="0" y2="1">
      <stop stop-color="#486883"/><stop offset=".64" stop-color="#89b3b9"/><stop offset="1" stop-color="#f8c687"/>
    </linearGradient>
  </defs>
  <path fill="#884e53" d="M0 0h640v200H0Z"/>
  <path stroke="#cc8271" fill="none" stroke-width="3" d="M0 16h640M0 49h640M0 82h640M0 115h640M0 148h640M42 0v16m0 33v33m0 33v33M95 16v33m0 33v33m0 33v33M591 0v16m0 33v33m0 33v33M551 16v33m0 33v33m0 33v33"/>
  <path fill="#293252" d="M120 0h402v173H120Z"/>
  <path fill="url(#lobby)" d="M136 0h370v148H136Z"/>
  <path fill="#ffda9b" d="M136 51h370v8H136zm0 31h160v47H136zm235 0h135v47H371Z"/>
  <path fill="#99756d" d="M136 98h151v31H136zm245-5h125v36H381Z"/>
  <path fill="#ffe3b4" d="M194 0h4v18q22 0 26 23h-55q5-23 25-23Zm240 0h4v18q22 0 26 23h-55q5-23 25-23Z"/>
  <path fill="#fff0bf" opacity=".3" d="M166 0h57l-83 148h-4V61Zm154 0h18l-83 148h-18Zm91 0h75l-91 148h-72Z"/>
  <path stroke="#293252" stroke-width="8" d="M191 0v150M321 0v150M451 0v150"/>
  <path fill="#35415a" d="M136 64h370v9H136Z"/>
  <path fill="#ffeeca" d="M277 87h-22v-6l-17 9 17 9v-6h22Zm88 0h22v-6l17 9-17 9v-6h-22Z"/>
  <path fill="#ffd0a1" d="M0 160h640v40H0Z"/>
  <path fill="#9e7776" d="M134 164h373l45 36H84Z"/>
  <path fill="#785965" d="M143 168h358l30 27H105Z"/>
  <path fill="#413755" opacity=".54" d="M0 160h112l80 40H0zm419 40 73-34h42l-25 34Z"/>
  <path fill="#547b77" d="M0 142V44q29-6 35 18 27-18 43 9 34 2 21 50l-25 22Z"/>
  <path fill="#84ae8f" d="M0 86V44q29-6 35 18 27-18 43 9l-18 7-24-4-19 12Z"/>
  <path fill="#4a475f" d="M0 121h97l-9 60H0Z"/>
  <path fill="#697288" d="M0 120h101v11H0Z"/>
  <path fill="#fff8d6" d="M534 42h64v65h-64Z"/>
  <path fill="#b25453" d="M540 49h52v9h-52Z"/>
  <path fill="#577c8f" d="M542 67h36v4h-36Zm0 9h48v4h-48Zm0 9h48v4h-48Z"/>`;

export const mahoReplies = [fries, menuCover, walkHome, dinerExit];
export const rikuReplies = [pushedPlate, dinerRiku, unsteadyGlass, closedDoors];
