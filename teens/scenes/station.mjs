export const station = `
  <defs>
    <linearGradient id="sky" x2="0" y2="1">
      <stop stop-color="#7184ae"/><stop offset=".59" stop-color="#f6ad94"/><stop offset="1" stop-color="#ffe8ae"/>
    </linearGradient>
    <linearGradient id="tile" x2="0" y2="1">
      <stop stop-color="#d69589"/><stop offset=".56" stop-color="#77728b"/><stop offset="1" stop-color="#434866"/>
    </linearGradient>
    <linearGradient id="aluminum" x2="0" y2="1">
      <stop stop-color="#8794a5"/><stop offset=".26" stop-color="#435675"/><stop offset="1" stop-color="#272f4c"/>
    </linearGradient>
    <g id="gate">
      <path fill="#252942" d="M-21 94q0-6 6-6h30q6 0 6 6v72h-42z"/>
      <path fill="url(#aluminum)" d="M-21 104h42v54h-42z"/>
      <path fill="#adb2b9" d="M-21 107h42v2h-42z"/>
      <path fill="#1d2540" d="M-15 111h30v19h-30z"/>
      <path fill="#6cead2" d="m0 113 9 9H3v5h-6v-5h-6z"/>
      <rect x="-13" y="93" width="26" height="5" rx="2.5" fill="#eaaa6f"/>
      <path fill="#202940" d="M-10 95h20v2h-20z"/>
      <ellipse cy="86" rx="12" ry="4.8" fill="#202941"/>
      <ellipse cy="86" rx="8" ry="2.8" fill="#85e9de"/>
      <path stroke="#ffdaa8" opacity=".8" d="M20 95v53"/>
    </g>
  </defs>
  <path fill="url(#sky)" d="M0 0h640v110H0z"/>
  <path fill="#ffdcc4" d="m143 52 32-5 21 2 33-6 63 1-68 4-33 5Zm207-4 34-5 11 2 44-6 41 1-60 5-52 4Zm136 14 32-6 35 2 23-4 37 1-59 6Z"/>
  <circle cx="391" cy="70" r="17" fill="#fff7c5"/>
  <path fill="#b18891" d="m0 61 71-7 55 22 20-4 62 9 34-6 39 9 34 2 54 11 49-6 38-15 42 1 22-6 42 5 78-9v48H0Z"/>
  <path fill="#77718a" d="M0 74h79v-9h15v14h41v5h39v-9h26v7h21v9h27v-3h12v-5h28v7h39v4h102v-6h17V76h22v9h31v-6h13v-3h22v-9h25v10h81v42H0Z"/>
  <path fill="#555472" d="M0 92h640v24H0zM137 59h3v49h-3zm-11 7h25v2h-25zM525 51h3v56h-3zm-15 7h33v3h-33z"/>
  <path fill="none" stroke="#605773" stroke-width="1.5" d="M0 40q85 23 139 27 182 25 387-7l114-19M0 51q91 21 139 22 187 21 387-8l114-10"/>
  <path fill="url(#tile)" d="M0 108h640v92H0z"/>
  <path fill="#ffd499" opacity=".7" d="M373 108h37l70 92H333z"/>
  <path fill="#363d59" opacity=".67" d="M0 108h97l-97 34zm646 31-69-31h63zM0 112h640v2H0z"/>
  <path stroke="#4d506d" fill="none" d="M0 122h640M0 142h640M0 177h640M-26 200l245-92M142 200l108-92m52 92 7-92m155 92-95-92m257 92-207-92"/>
  <path fill="#323951" d="M0 0h640v21H0zM0 20h101L0 75zm640 0H538l102 54zM0 0h63v134H0zm640 0h-53v131h53zM79 15h15v101H79zm465 0h14v101h-14zM289 17h8v91h-8zm185 0h8v91h-8z"/>
  <path fill="#646884" d="M62 1h8v126l-8 7zm525 0h-7v123l7 7zM0 32l68-19h427l145 28V0H0z"/>
  <path fill="#252b45" d="M0 0h640v6H0zm0 30 183-30h30L0 38zm640-2L474 0h-33l199 36zM0 30h640v6H0zm104-20h5v15h-5zm359 0h5v15h-5z"/>
  <path fill="#ffeabf" d="M208 12h81v5h-87zm170 0h81l6 5h-87z"/>
  <path fill="#28304c" d="M130 15h6v25h-6z"/>
  <g transform="translate(133 51)">
    <circle r="27" fill="#252d48"/><circle r="22" fill="#fff1cf"/>
    <circle r="18.5" stroke="#4b495d" stroke-width="3" stroke-dasharray="1.5 8.187" fill="none"/>
    <path stroke="#34334b" stroke-width="2.7" stroke-linecap="round" fill="none" d="M3 12 0 0l-3.5 16"/>
    <circle r="2.5" fill="#cc6f63"/>
  </g>
  <path fill="#e3aa72" d="M0 174h640v10H0z"/>
  <path stroke="#9e705a" stroke-width="3" stroke-dasharray="4 5" d="M0 179h640"/>
  <path fill="#3e405f" opacity=".7" d="M78 166h42l-49 34H0zm113 0h42l-28 34h-72zm113 0h42l-7 34h-57zm113 0h42l15 34h-49zm113 0h42l58 34h-69z"/>
  <path fill="#253047" d="M0 84h100v53H0zm560 0h80v52h-80z"/>
  <path fill="#e0ad91" d="M0 84h99v5H0zm560 0h80v5h-80z"/>
  <path fill="#737b94" d="M78 94 178 77h26v45l-84 44H78zm113 0 47-17h26v45l-31 44h-42zm113 0 7-17h26l9 17v72h-42zm113 0-28-17h26l44 17v72h-42zm113 0-76-17h26l92 17v72h-42z"/>
  <path fill="#363d60" d="m417 96-28-16v42l28 44zm113 0-76-16v42l76 44z"/>
  <path fill="#f6c79f" d="M78 93 178 77h26l-84 16zm113 0 47-16h26l-31 16zm113 0 7-16h26l9 16zm113 0-28-16h26l44 16zm113 0-76-16h26l92 16z"/>
  <path fill="#252a47" d="m120 94 84-15v12l-84 15zm113 0 31-15v12l-31 15zm184 0-28-15v12l28 15zm113 0-76-15v12l76 15z"/>
  <path fill="#ffd499" d="m120 106 84-15v2l-84 16zm113 0 31-15v2l-31 16zm184 0-28-15v2l28 16zm113 0-76-15v2l76 16z"/>
  <use href="#gate" x="99"/><use href="#gate" x="212"/><use href="#gate" x="325"/><use href="#gate" x="438"/><use href="#gate" x="551"/>
`;

export const stationRiku = `
  <defs>
    <linearGradient id="sky" x2="0" y2="1">
      <stop stop-color="#7c87b2"/><stop offset=".52" stop-color="#fcb191"/><stop offset="1" stop-color="#ffeebd"/>
    </linearGradient>
    <linearGradient id="floor" x2="0" y2="1">
      <stop stop-color="#f6b092"/><stop offset=".42" stop-color="#a78585"/><stop offset="1" stop-color="#605a77"/>
    </linearGradient>
    <linearGradient id="steel" x2="1" y2=".3">
      <stop stop-color="#5d6e90"/><stop offset=".7" stop-color="#8c8090"/><stop offset="1" stop-color="#e0a191"/>
    </linearGradient>
    <linearGradient id="trim" x2="1" y2=".2">
      <stop stop-color="#757894"/><stop offset="1" stop-color="#ffdb9f"/>
    </linearGradient>
  </defs>
  <path fill="url(#sky)" d="M0 0h640v97H0z"/>
  <path fill="#ffe1cc" opacity=".78" d="M66 36 197 25l27 2 74-3 24 2-134 8Zm211 14 61-7 23 1 98-8-52 9-72 3ZM454 29l62-6 38 1 86-4v5Z"/>
  <circle fill="#fff8cb" cx="375" cy="68" r="23"/>
  <path fill="#c38d8e" d="m0 71 120-23 58 20 28-5 122 15 47 3 60-9 25 1 41-14 29 3 110-18v53H0Z"/>
  <path fill="#796f8c" d="M0 60h188v4h64v12h13v-8h24v8h38v5h79v-5h34V65h24v-7h23v8h54v-7h99v49H0z"/>
  <path fill="#505271" d="M0 77h640v23H0zm243-41h4v45h-4zm-16 10h35v3h-35zm293-33h6v60h-6zm-21 19h54v3h-54z"/>
  <path fill="none" stroke="#53506c" stroke-width="1.6" d="M0 3q98 39 245 44t277-14l118-19M0 19q95 36 245 37 139 6 277-16l118-18"/>
  <path fill="#303650" d="M0 0h640v14H0zM0 0l111 12L0 70zm51 0h18v97H51zm144 0h10v96h-10zm294 0h14v98h-14zm101 0h50v107h-50z"/>
  <path fill="#605f76" d="M0 0h640v5H0zm503 12h4v80h-4zm81-1h6v74h-6z"/>
  <path fill="#fcbb8f" d="M205 14h2v77h-2zm281 0h3v78h-3z"/>
  <path fill="url(#floor)" d="M0 98h640v102H0z"/>
  <path fill="#ffe7a4" opacity=".81" d="M361 98h28l59 102H324Z"/>
  <path fill="none" stroke="#664f67" stroke-width="1.5" opacity=".68" d="M0 111h640M0 134h640M0 174h640M380 99l45 101m-140 0 70-101m-56 0L103 200m336-103 153 103"/>
  <path fill="#ffdda7" d="M0 99h640v2H0zm0 36h640v2H0z"/>
  <path fill="#2e3351" d="M0 71h188l32 42v30H0zm640 3H533l-27 74h134z"/>
  <path fill="#ffb879" d="M0 72h184v5H0zm640 4H533v5h107z"/>
  <path fill="#262c47" d="M467 76h83l90 18v106H457v-98q0-26 10-26Z"/>
  <path fill="#495472" d="M467 94h73l100 22v84H467Z"/>
  <path fill="url(#trim)" d="m469 72 66 1 105 18v9l-114-18h-66Z"/>
  <path fill="#20283e" d="m484 98 40 2v37h-40z"/>
  <path fill="#69d9cf" d="m503 103 14 14h-9v12h-10v-12h-9z"/>
  <path fill="#404868" d="m516 74 62 2 62 14v9l-158-21z"/>
  <ellipse cx="552" cy="78" rx="21" ry="5" fill="#202842"/>
  <ellipse cx="552" cy="78" rx="15" ry="3" fill="#72cdce"/>
  <path fill="#f7b57e" d="M457 92h4v108h-4zm8-9h59v3h-59z"/>
  <path fill="url(#steel)" d="M0 137 262 73h66v110l-59 17H0Z"/>
  <path fill="#252c47" d="M0 122 255 68h66q7 0 7 8v19L124 184H0Z"/>
  <path fill="url(#trim)" d="m0 121 254-55h67l6 5-191 77-136 6Z"/>
  <path fill="#ffcc95" d="m127 178 201-88v6l-190 95Z"/>
  <path fill="#283149" d="m218 167 89-34v-8l-89 33z"/>
  <path fill="#ffda9d" d="M327 75h3v109h-3z"/>
  <path fill="#ffe4b3" d="m309 73 57-3-36 6-7 34-3-31-43 6z"/>
  <path fill="#222842" d="M-30 149Q-34 126-4 119L167 84l101 3q8 2 2 7l-124 60q-9 4-9 16v30H0z"/>
  <path fill="#435071" d="M0 121 171 84l91 3-131 58H0Z"/>
  <path fill="#25334e" d="m13 120 154-31 75 1-112 49H0v-12Z"/>
  <ellipse cx="119" cy="113" rx="57" ry="17" fill="#3c697c" transform="rotate(-7 119 113)"/>
  <ellipse cx="119" cy="113" rx="47" ry="12" fill="#1b344e" stroke="#9bf6ea" stroke-width="4" transform="rotate(-7 119 113)"/>
  <ellipse cx="119" cy="113" rx="30" ry="6" fill="#43829a" transform="rotate(-7 119 113)"/>
  <rect x="7" y="157" width="115" height="20" rx="8" fill="#efaa6e"/>
  <path fill="#272e4b" d="M18 164h93v6H18z"/>
  <path fill="#74839e" d="M0 190h133v10H0Z"/>
`;

export const goodbye = `
  <defs>
    <linearGradient id="sky" x2="0" y2="1">
      <stop stop-color="#7a87af"/><stop offset=".54" stop-color="#f6ae97"/><stop offset="1" stop-color="#ffedbc"/>
    </linearGradient>
    <linearGradient id="floor" x2="0" y2="1">
      <stop stop-color="#f1ac90"/><stop offset="1" stop-color="#786283"/>
    </linearGradient>
    <linearGradient id="seat" x2="0" y2="1">
      <stop stop-color="#589091"/><stop offset="1" stop-color="#3d526d"/>
    </linearGradient>
    <g id="chair">
      <path fill="#222942" d="M9 130h9v30H9zm56 0h9v30h-9zM1 127h81v12H1z"/>
      <path fill="url(#seat)" d="M11 87q-1-6 6-6h56q6 0 5 6l-4 31 8 8q2 6-4 6H5q-7 0-4-6l12-8Z"/>
      <path fill="#8aaca7" d="M13 118h61l8 8H1Z"/>
      <path fill="#fdd098" d="M11 87q-1-6 6-6h56q6 0 5 6-2-4-7-4H18q-5 0-7 4Zm2 31 14-1-15 4-9 5H1Z"/>
      <path stroke="#3c5368" stroke-linecap="round" stroke-width="2.4" d="M38 111V93m6 18V93m6 18V93"/>
      <path fill="#32445f" d="M1 126h81q2 6-4 6H5q-7 0-4-6z"/>
    </g>
  </defs>
  <path fill="url(#sky)" d="M0 0h640v129H0z"/>
  <path fill="#ffdfc4" d="M5 47q91-10 104-8l55-4 48 3-51 3-42 1-61 8Zm196 20 66-6 18 2 54-2-60 7Zm133-24 45-11 59 3-46 4Zm137 5 108-11 61 4v3l-79-2Z"/>
  <path fill="#be8c93" d="M0 64 21 53l46 15 19-9 54 22 33-8 53 16 35 1 19 7 26-4 30 7 49-11 28-19 41 13 57-12 17 7 79-27 33 13v63H0Z"/>
  <path fill="#84798f" d="M0 65 90 84l39-3 45 11 29 3 50 15 32 2 78-9 80-12 38 1 32-11 37 2 90-17v56H0Z"/>
  <path fill="#5f5e7c" d="M0 80h25v-6h19v-9h30v24h30V76h18v12h17v9h43V84h29v16h38v-5h18v14h26v-7h19v7h32V92h27v9h33V84h17v-6h25v11h36V70h42v12h45V63h20v-5h34v14h17v57H0Z"/>
  <path fill="#f4b58f" d="M43 79h8v7h-8zm13 0h7v7h-7zm133 10h16v3h-16zm299-13h11v5h-11zm21 0h7v5h-7zm65-8h9v6h-9z"/>
  <path fill="#444961" d="M0 95h59v7H0zm120-49h5v71h-5zm-10 5h25v4h-25zm176 29h3v43h-3zm-6 3h16v3h-16zm162-49h5v70h-5zm-13 6h31v3h-31z"/>
  <path fill="none" stroke="#464863" stroke-width="1.6" d="M0 29q66 22 122 23 68 24 165 32 106-9 158-43 105 30 195-13M0 47q62 18 122 16 85 26 165 28 102-11 158-39 90 17 195-5"/>
  <path fill="#3a3e5b" d="M0 112h640v11H0Zm0-14h90l23 12H0zm144 5h75l15 12h-90Z"/>
  <path fill="url(#floor)" d="M0 122h640v78H0Z"/>
  <path fill="#ffd9a3" d="M43 122h168l212 78H202zm232 0h65l209 78h-70z"/>
  <path fill="none" stroke="#685772" stroke-width="1.3" opacity=".6" d="M0 133h640M0 153h640M0 187h640M55 122l-81 78m187-78-22 78m139-78 20 78m94-78 85 78m23-78 106 78"/>
  <path fill="#34374f" opacity=".75" d="M0 122h50l147 78H0Zm194 0h34l167 78h-71zm162 0h19l212 78h-51zM418 160h165l57 20v20H513z"/>
  <path fill="#333951" d="M0 0h640v11H0zm0 0h42v142H0zm185 0h28v136h-28zm162 0h13v125h-13zm241 0h52v148h-52zM42 4h102L42 45zm546 0H478l110 42z"/>
  <path fill="#575572" d="M42 0h7v130l-7 12zm171 0h8v125l-8 11zM0 18h640v7H0zm579 7h9v123l-9-15z"/>
  <path fill="#252c45" d="M0 0h640v8H0zm255 10h86v3h-86zM176 28h45v7h-45zm0 86h45v22h-45zM14 104h36v38H14zM579 116h61v32h-61z"/>
  <path fill="#ffddac" d="M181 35h4v79h-4zm164-10h2v94h-2zm231 9h3v82h-3z"/>
  <path fill="#323958" d="M221 67h366v4H221zm0 40h366v3H221zm62-81h5v97h-5zm186 0h5v98h-5z"/>
  <path fill="#ffc589" d="M221 67h125v1H221zm139 0h110v1H360z"/>
  <path fill="#212840" d="M328 132h259v10H328z"/>
  <use href="#chair" x="329"/><use href="#chair" x="416"/><use href="#chair" x="503"/>
  <path fill="#c49379" d="M0 173h303l50 9H0Z"/>
  <path stroke="#805f66" stroke-dasharray="5 6" stroke-width="3" d="M0 178h326"/>
  <path fill="#252b44" d="M0 196h640v4H0Z"/>
`;
