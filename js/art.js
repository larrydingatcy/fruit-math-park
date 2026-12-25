// Hand-drawn style SVG illustrations for fruits, animals and decorations.
// All art is inline SVG so it renders identically on iPad, phones and desktops
// (no emoji font dependency) and loads instantly.

const face = (cx1, cx2, cy, r = 2.6) =>
  `<circle cx="${cx1}" cy="${cy}" r="${r}" fill="#3b2a2f"/><circle cx="${cx2}" cy="${cy}" r="${r}" fill="#3b2a2f"/>
   <circle cx="${cx1 + 0.9}" cy="${cy - 0.9}" r="${r * 0.35}" fill="#fff"/><circle cx="${cx2 + 0.9}" cy="${cy - 0.9}" r="${r * 0.35}" fill="#fff"/>`;
const blush = (cx1, cx2, cy) =>
  `<ellipse cx="${cx1}" cy="${cy}" rx="4.2" ry="2.6" fill="#ff8fa3" opacity=".55"/><ellipse cx="${cx2}" cy="${cy}" rx="4.2" ry="2.6" fill="#ff8fa3" opacity=".55"/>`;
const smile = (cx, cy, w = 5) =>
  `<path d="M${cx - w} ${cy} Q${cx} ${cy + w * 0.9} ${cx + w} ${cy}" stroke="#3b2a2f" stroke-width="1.8" fill="none" stroke-linecap="round"/>`;

const ART = {
  strawberry: `
    <path d="M32 14 C20 14 12 24 14 36 C16 48 26 58 32 60 C38 58 48 48 50 36 C52 24 44 14 32 14Z" fill="#f0445a"/>
    <path d="M32 14 C24 14 18 20 16 28 C22 24 28 24 32 26 C36 24 42 24 48 28 C46 20 40 14 32 14Z" fill="#ff6b7d" opacity=".6"/>
    <path d="M32 6 L35 14 L44 10 L39 17 L50 18 L40 21 L32 19 L24 21 L14 18 L25 17 L20 10 L29 14Z" fill="#4caf50"/>
    <g fill="#ffe08a"><ellipse cx="24" cy="32" rx="1.5" ry="2.2"/><ellipse cx="32" cy="30" rx="1.5" ry="2.2"/><ellipse cx="40" cy="32" rx="1.5" ry="2.2"/><ellipse cx="27" cy="41" rx="1.5" ry="2.2"/><ellipse cx="37" cy="41" rx="1.5" ry="2.2"/><ellipse cx="32" cy="49" rx="1.5" ry="2.2"/></g>
    ${face(26, 38, 36, 2.2)}${blush(21, 43, 40)}${smile(32, 41, 3.5)}`,
  apple: `
    <path d="M32 18 C26 12 14 14 12 28 C10 42 20 58 28 58 C30 58 31 57 32 56 C33 57 34 58 36 58 C44 58 54 42 52 28 C50 14 38 12 32 18Z" fill="#ef4b4b"/>
    <ellipse cx="23" cy="28" rx="4" ry="7" fill="#ff8a8a" opacity=".7" transform="rotate(20 23 28)"/>
    <path d="M32 18 C32 12 34 8 36 5" stroke="#7a4a2a" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M36 10 C42 4 50 6 50 6 C50 6 47 14 40 14Z" fill="#5cb85c"/>
    ${face(26, 38, 36, 2.4)}${blush(21, 43, 41)}${smile(32, 42, 4)}`,
  banana: `
    <path d="M12 18 C14 40 28 54 50 52 C56 51 58 46 54 44 C38 46 24 36 22 18 C21 13 13 13 12 18Z" fill="#ffd23f"/>
    <path d="M16 22 C18 38 30 49 48 48" stroke="#f2b705" stroke-width="2.5" fill="none" stroke-linecap="round"/>
    <path d="M11 17 L14 12 L18 16Z" fill="#7a5a2a"/><path d="M52 46 L58 47 L54 52Z" fill="#7a5a2a"/>
    ${face(30, 40, 40, 2)}${smile(35, 44, 3)}`,
  orange: `
    <circle cx="32" cy="36" r="22" fill="#ff9f2e"/>
    <circle cx="24" cy="28" r="5" fill="#ffc06b" opacity=".7"/>
    <path d="M32 14 C32 10 34 7 36 5" stroke="#7a4a2a" stroke-width="2.5" fill="none"/>
    <ellipse cx="40" cy="11" rx="7" ry="3.5" fill="#5cb85c" transform="rotate(-20 40 11)"/>
    ${face(26, 38, 36, 2.4)}${blush(20, 44, 41)}${smile(32, 42, 4)}`,
  grape: `
    <g fill="#8e5bd1" stroke="#7444b8" stroke-width="1">
      <circle cx="22" cy="24" r="7"/><circle cx="32" cy="22" r="7"/><circle cx="42" cy="24" r="7"/>
      <circle cx="26" cy="34" r="7"/><circle cx="38" cy="34" r="7"/>
      <circle cx="32" cy="44" r="7"/><circle cx="32" cy="54" r="6"/>
    </g>
    <path d="M32 16 C32 10 34 7 36 5" stroke="#7a4a2a" stroke-width="2.5" fill="none"/>
    <path d="M36 9 C44 4 50 9 48 12 C44 15 38 13 36 9Z" fill="#5cb85c"/>
    ${face(28, 36, 34, 2)}${smile(32, 38, 3)}`,
  watermelon: `
    <path d="M6 22 A28 28 0 0 0 58 22 Z" fill="#3fae5a"/>
    <path d="M10 22 A24 24 0 0 0 54 22 Z" fill="#eaf7d8"/>
    <path d="M13 22 A21 21 0 0 0 51 22 Z" fill="#ff5d73"/>
    <g fill="#3b2a2f"><ellipse cx="24" cy="30" rx="1.6" ry="2.4"/><ellipse cx="40" cy="30" rx="1.6" ry="2.4"/><ellipse cx="32" cy="38" rx="1.6" ry="2.4"/></g>
    ${face(25, 39, 28, 2)}${smile(32, 32, 3.5)}`,
  carrot: `
    <path d="M22 20 L42 20 L34 60 Q32 63 30 60 Z" fill="#ff8c2b"/>
    <path d="M26 30 L38 30 M27 38 L37 38 M29 46 L35 46" stroke="#e56f12" stroke-width="1.6" stroke-linecap="round"/>
    <path d="M32 20 C30 12 24 8 20 6 C24 12 26 16 27 20Z M32 20 C32 10 34 6 36 3 C37 9 36 15 35 20Z M32 20 C36 12 42 9 46 8 C42 13 39 17 37 20Z" fill="#4caf50"/>
    ${face(28, 36, 30, 2)}${smile(32, 34, 3)}`,
  cookie: `
    <circle cx="32" cy="34" r="23" fill="#d99a55"/>
    <circle cx="32" cy="34" r="23" fill="none" stroke="#b97a3a" stroke-width="2"/>
    <g fill="#6b3f1d"><circle cx="22" cy="24" r="3"/><circle cx="41" cy="23" r="2.6"/><circle cx="44" cy="40" r="3"/><circle cx="21" cy="43" r="2.6"/><circle cx="33" cy="48" r="2.4"/></g>
    ${face(26, 38, 33, 2.3)}${blush(20, 44, 37)}${smile(32, 38, 3.5)}`,
  acorn: `
    <path d="M16 28 C16 46 24 58 32 60 C40 58 48 46 48 28Z" fill="#c98a4b"/>
    <path d="M12 26 C12 14 52 14 52 26 C52 30 12 30 12 26Z" fill="#8a5a32"/>
    <path d="M18 20 L46 24 M18 25 L46 19" stroke="#6e4526" stroke-width="1.2"/>
    <path d="M32 15 C32 10 34 7 36 5" stroke="#6e4526" stroke-width="3" stroke-linecap="round"/>
    ${face(26, 38, 40, 2.2)}${blush(21, 43, 44)}${smile(32, 44, 3.5)}`,
  bamboo: `
    <rect x="24" y="6" width="16" height="54" rx="5" fill="#7cc35a"/>
    <rect x="22" y="20" width="20" height="4" rx="2" fill="#4f9a38"/>
    <rect x="22" y="40" width="20" height="4" rx="2" fill="#4f9a38"/>
    <path d="M40 18 C48 12 56 14 58 16 C52 20 46 21 40 21Z" fill="#5cb85c"/>
    ${face(29, 35, 31, 1.9)}${smile(32, 34, 2.5)}`,
  mushroom: `
    <path d="M8 34 C8 14 56 14 56 34 C56 38 8 38 8 34Z" fill="#ef5350"/>
    <g fill="#fff"><circle cx="20" cy="27" r="4"/><circle cx="34" cy="22" r="4.5"/><circle cx="46" cy="29" r="3.5"/></g>
    <path d="M22 36 L22 52 Q22 58 32 58 Q42 58 42 52 L42 36Z" fill="#fff1d6"/>
    ${face(28, 36, 46, 2)}${smile(32, 49, 3)}`,
  flower: `
    <g fill="#ff8fbf"><circle cx="32" cy="16" r="9"/><circle cx="47" cy="27" r="9"/><circle cx="41" cy="45" r="9"/><circle cx="23" cy="45" r="9"/><circle cx="17" cy="27" r="9"/></g>
    <circle cx="32" cy="32" r="8" fill="#ffd23f"/>
    ${face(29, 35, 31, 1.7)}${smile(32, 34, 2.5)}`,
  balloon: `
    <ellipse cx="32" cy="26" rx="18" ry="21" fill="#6cc4f0"/>
    <ellipse cx="25" cy="18" rx="4" ry="6" fill="#bfe6fb" opacity=".8" transform="rotate(20 25 18)"/>
    <path d="M29 47 L35 47 L32 51Z" fill="#4aa3d6"/>
    <path d="M32 51 Q28 56 33 60 Q36 62 32 64" stroke="#8a7a8a" stroke-width="1.5" fill="none"/>
    ${face(26, 38, 25, 2.2)}${smile(32, 30, 3.5)}`,
  fish: `
    <path d="M50 32 L62 20 L62 44Z" fill="#ff9f43"/>
    <ellipse cx="30" cy="32" rx="22" ry="14" fill="#ffb35c"/>
    <path d="M26 19 Q32 12 38 19Z" fill="#ff8c2b"/>
    ${face(18, 26, 30, 2.2)}${smile(22, 35, 3)}`,
  cherry: `
    <path d="M22 40 C24 24 34 14 44 8" stroke="#5a8f3c" stroke-width="2.5" fill="none"/>
    <path d="M42 40 C42 26 42 16 44 8" stroke="#5a8f3c" stroke-width="2.5" fill="none"/>
    <path d="M44 8 C50 4 58 8 56 12 C52 14 46 12 44 8Z" fill="#5cb85c"/>
    <circle cx="21" cy="44" r="13" fill="#e0324f"/><circle cx="43" cy="44" r="13" fill="#e0324f"/>
    <circle cx="17" cy="39" r="3" fill="#ff8a9c" opacity=".8"/>
    ${face(18, 25, 44, 1.8)}${face(40, 47, 44, 1.8)}`,
  cake: `
    <rect x="10" y="30" width="44" height="26" rx="5" fill="#ffe0b2"/>
    <path d="M10 34 C10 28 54 28 54 34 L54 40 C50 44 46 36 42 40 C38 44 34 36 30 40 C26 44 22 36 18 40 C14 44 10 38 10 36Z" fill="#ff8fbf"/>
    <rect x="30" y="12" width="4" height="14" rx="2" fill="#6cc4f0"/>
    <ellipse cx="32" cy="9" rx="3" ry="4.5" fill="#ffb703"/>
    ${face(25, 39, 46, 2.2)}${smile(32, 49, 3.5)}`,
  star: `
    <path d="M32 5 L39.5 22.5 L58.5 24.5 L44.3 37.2 L48.4 56 L32 46.3 L15.6 56 L19.7 37.2 L5.5 24.5 L24.5 22.5Z" fill="#ffd23f" stroke="#f2b705" stroke-width="2" stroke-linejoin="round"/>
    ${face(26, 38, 31, 2.3)}${blush(21, 43, 35)}${smile(32, 35, 3.5)}`,
  rainbow: `
    <path d="M6 50 A26 26 0 0 1 58 50" stroke="#ff6b6b" stroke-width="6" fill="none"/>
    <path d="M12 50 A20 20 0 0 1 52 50" stroke="#ffd23f" stroke-width="6" fill="none"/>
    <path d="M18 50 A14 14 0 0 1 46 50" stroke="#6cc4f0" stroke-width="6" fill="none"/>
    <ellipse cx="12" cy="52" rx="9" ry="6" fill="#fff"/><ellipse cx="52" cy="52" rx="9" ry="6" fill="#fff"/>`,
  owl: `<ellipse cx="32" cy="36" rx="21" ry="23" fill="#9b6b43"/>
    <path d="M13 20 L16 8 L25 17Z M51 20 L48 8 L39 17Z" fill="#7d5230"/>
    <ellipse cx="32" cy="44" rx="13" ry="12" fill="#e8c9a0"/>
    <circle cx="23" cy="31" r="9.5" fill="#fff"/>
    <circle cx="41" cy="31" r="9.5" fill="#fff"/>
    <circle cx="23" cy="31" r="9.5" fill="none" stroke="#5b8def" stroke-width="2.2"/><circle cx="41" cy="31" r="9.5" fill="none" stroke="#5b8def" stroke-width="2.2"/>
    <path d="M32.5 31 h-1" stroke="#5b8def" stroke-width="2.2"/>
    ${face(23, 41, 31, 3)}
    <path d="M29 38 L35 38 L32 43Z" fill="#ffb703"/>`,
  robot: `<rect x="30" y="5" width="4" height="8" rx="2" fill="#8aa0b8"/><circle cx="32" cy="5" r="3.5" fill="#ff6b6b"/>
    <rect x="12" y="12" width="40" height="34" rx="10" fill="#b8c9dc" stroke="#8aa0b8" stroke-width="2"/>
    <rect x="17" y="18" width="30" height="21" rx="7" fill="#eaf6ff"/>
    ${face(26, 38, 27, 3)}
    ${smile(32, 32, 4)}
    <rect x="20" y="47" width="24" height="12" rx="4" fill="#9fb4ca"/>
    <circle cx="27" cy="53" r="2" fill="#ffd23f"/><circle cx="37" cy="53" r="2" fill="#7bd389"/>
    <rect x="6" y="24" width="6" height="12" rx="3" fill="#8aa0b8"/><rect x="52" y="24" width="6" height="12" rx="3" fill="#8aa0b8"/>`,
  butterfly: `<ellipse cx="20" cy="24" rx="13" ry="11" fill="#c39bf0" transform="rotate(-25 20 24)"/>
    <ellipse cx="44" cy="24" rx="13" ry="11" fill="#c39bf0" transform="rotate(25 44 24)"/>
    <ellipse cx="22" cy="42" rx="10" ry="9" fill="#f3a6d8" transform="rotate(20 22 42)"/>
    <ellipse cx="42" cy="42" rx="10" ry="9" fill="#f3a6d8" transform="rotate(-20 42 42)"/>
    <circle cx="20" cy="23" r="4" fill="#fff" opacity=".6"/><circle cx="44" cy="23" r="4" fill="#fff" opacity=".6"/>
    <ellipse cx="32" cy="34" rx="3" ry="14" fill="#5b4636"/>
    <path d="M31 21 Q26 12 22 12 M33 21 Q38 12 42 12" stroke="#5b4636" stroke-width="1.6" fill="none" stroke-linecap="round"/>`,

  coin: `
    <circle cx="32" cy="32" r="26" fill="#f2b705"/>
    <circle cx="32" cy="32" r="21" fill="#ffd23f"/>
    <circle cx="32" cy="32" r="21" fill="none" stroke="#ffe58a" stroke-width="2"/>
    <path d="M32 18 L36 27 L46 28 L38.5 34.5 L41 44 L32 39 L23 44 L25.5 34.5 L18 28 L28 27Z" fill="#f2a900"/>`,

  // ---------- animals ----------
  bunny: `
    <ellipse cx="23" cy="16" rx="6" ry="15" fill="#fff" stroke="#e8d6dc" stroke-width="1.5"/>
    <ellipse cx="41" cy="16" rx="6" ry="15" fill="#fff" stroke="#e8d6dc" stroke-width="1.5"/>
    <ellipse cx="23" cy="17" rx="3" ry="10" fill="#ffc1d0"/><ellipse cx="41" cy="17" rx="3" ry="10" fill="#ffc1d0"/>
    <circle cx="32" cy="38" r="21" fill="#fff" stroke="#e8d6dc" stroke-width="1.5"/>
    ${face(25, 39, 36, 2.6)}${blush(19, 45, 42)}
    <path d="M30 41 L34 41 L32 43.5Z" fill="#ff8fa3"/>${smile(32, 45, 3.5)}`,
  kitten: `
    <path d="M14 30 L12 10 L28 20Z" fill="#f6a94b"/><path d="M50 30 L52 10 L36 20Z" fill="#f6a94b"/>
    <path d="M16 26 L15 15 L24 21Z" fill="#ffc1d0"/><path d="M48 26 L49 15 L40 21Z" fill="#ffc1d0"/>
    <circle cx="32" cy="37" r="21" fill="#f8b45c"/>
    <path d="M28 18 L30 24 M32 17 L32 23 M36 18 L34 24" stroke="#d98a2b" stroke-width="2" stroke-linecap="round"/>
    ${face(25, 39, 35, 2.6)}${blush(19, 45, 41)}
    <path d="M30 40 L34 40 L32 42.5Z" fill="#e0677d"/>${smile(32, 44, 3.5)}
    <path d="M8 38 L18 40 M8 44 L18 43 M56 38 L46 40 M56 44 L46 43" stroke="#c98a4b" stroke-width="1.3" stroke-linecap="round"/>`,
  bear: `
    <circle cx="16" cy="20" r="8" fill="#a9714b"/><circle cx="48" cy="20" r="8" fill="#a9714b"/>
    <circle cx="16" cy="20" r="4" fill="#d9a77c"/><circle cx="48" cy="20" r="4" fill="#d9a77c"/>
    <circle cx="32" cy="37" r="22" fill="#b97d55"/>
    <ellipse cx="32" cy="44" rx="10" ry="7.5" fill="#f1d3b3"/>
    ${face(24, 40, 33, 2.6)}${blush(17, 47, 40)}
    <ellipse cx="32" cy="41.5" rx="3.2" ry="2.3" fill="#4a2f22"/>${smile(32, 46, 3.5)}`,
  duck: `
    <circle cx="32" cy="34" r="21" fill="#ffd84d"/>
    <path d="M28 10 Q32 2 36 10" stroke="#f2c21a" stroke-width="3" fill="none" stroke-linecap="round"/>
    ${face(25, 39, 31, 2.6)}${blush(18, 46, 37)}
    <ellipse cx="32" cy="40" rx="9" ry="5" fill="#ff9f2e"/>
    <path d="M24 40 Q32 43 40 40" stroke="#e07f10" stroke-width="1.4" fill="none"/>`,
  squirrel: `
    <path d="M46 52 C62 50 62 22 48 14 C54 26 50 36 42 40Z" fill="#d98a4b"/>
    <path d="M48 46 C56 42 56 28 50 22" stroke="#f1b27a" stroke-width="3" fill="none"/>
    <circle cx="18" cy="18" r="6" fill="#c97a3b"/><circle cx="38" cy="16" r="6" fill="#c97a3b"/>
    <circle cx="28" cy="36" r="20" fill="#d98a4b"/>
    <ellipse cx="28" cy="43" rx="9" ry="7" fill="#f6d7b5"/>
    ${face(21, 35, 33, 2.5)}${blush(15, 41, 39)}
    <ellipse cx="28" cy="40.5" rx="2.6" ry="2" fill="#4a2f22"/>${smile(28, 45, 3)}`,
  bird: `
    <ellipse cx="32" cy="36" rx="20" ry="18" fill="#6cc4f0"/>
    <path d="M14 38 Q6 30 16 26 Q20 34 24 38Z" fill="#4aa3d6"/>
    <path d="M30 8 Q34 2 36 9" stroke="#4aa3d6" stroke-width="2.5" fill="none"/>
    <ellipse cx="34" cy="44" rx="10" ry="7" fill="#dff3fd"/>
    ${face(26, 38, 32, 2.5)}${blush(20, 44, 37)}
    <path d="M29 37 L35 37 L32 42Z" fill="#ffb703"/>`,
  panda: `
    <circle cx="15" cy="19" r="8" fill="#2f2a2e"/><circle cx="49" cy="19" r="8" fill="#2f2a2e"/>
    <circle cx="32" cy="37" r="22" fill="#fff" stroke="#ddd" stroke-width="1.5"/>
    <ellipse cx="23" cy="35" rx="6.5" ry="8" fill="#2f2a2e" transform="rotate(-15 23 35)"/>
    <ellipse cx="41" cy="35" rx="6.5" ry="8" fill="#2f2a2e" transform="rotate(15 41 35)"/>
    <circle cx="23.5" cy="35" r="2.6" fill="#fff"/><circle cx="40.5" cy="35" r="2.6" fill="#fff"/>
    <circle cx="24" cy="35" r="1.5" fill="#111"/><circle cx="40" cy="35" r="1.5" fill="#111"/>
    ${blush(15, 49, 44)}
    <ellipse cx="32" cy="43" rx="3" ry="2.2" fill="#2f2a2e"/>${smile(32, 47, 3.5)}`,
  monkey: `
    <circle cx="12" cy="36" r="8" fill="#b07a4f"/><circle cx="52" cy="36" r="8" fill="#b07a4f"/>
    <circle cx="12" cy="36" r="4" fill="#e8c39e"/><circle cx="52" cy="36" r="4" fill="#e8c39e"/>
    <circle cx="32" cy="36" r="21" fill="#b07a4f"/>
    <path d="M32 20 C20 20 16 30 18 38 C20 30 26 28 32 30 C38 28 44 30 46 38 C48 30 44 20 32 20Z" fill="#f1d3b3"/>
    <ellipse cx="32" cy="44" rx="12" ry="9" fill="#f1d3b3"/>
    ${face(26, 38, 34, 2.5)}${blush(18, 46, 42)}
    <ellipse cx="32" cy="42" rx="2.5" ry="1.8" fill="#6b4226"/>${smile(32, 46, 4)}`,
  hedgehog: `
    <path d="M8 44 L12 26 L18 34 L22 16 L28 30 L34 12 L38 30 L46 18 L46 34 L56 28 L54 44Z" fill="#8a6242"/>
    <ellipse cx="34" cy="42" rx="22" ry="15" fill="#c9a27a"/>
    <path d="M50 40 L60 44 L50 48Z" fill="#e8b4a0"/>
    ${face(38, 48, 39, 2.3)}${blush(34, 53, 44)}${smile(43, 44, 3)}`,
  frog: `
    <circle cx="20" cy="20" r="9" fill="#6cc46c"/><circle cx="44" cy="20" r="9" fill="#6cc46c"/>
    <circle cx="20" cy="19" r="5.5" fill="#fff"/><circle cx="44" cy="19" r="5.5" fill="#fff"/>
    <circle cx="20" cy="19" r="2.8" fill="#2b2b2b"/><circle cx="44" cy="19" r="2.8" fill="#2b2b2b"/>
    <ellipse cx="32" cy="40" rx="23" ry="17" fill="#6cc46c"/>
    <ellipse cx="32" cy="46" rx="14" ry="8" fill="#c8efb0"/>
    ${blush(15, 49, 40)}
    <path d="M22 42 Q32 52 42 42" stroke="#2f6b2f" stroke-width="2" fill="none" stroke-linecap="round"/>`,
  penguin: `
    <ellipse cx="32" cy="36" rx="20" ry="24" fill="#34404f"/>
    <ellipse cx="32" cy="41" rx="13" ry="17" fill="#fff"/>
    <circle cx="15" cy="14" r="0"/>
    ${face(26, 38, 28, 2.5)}${blush(20, 44, 34)}
    <path d="M28 33 L36 33 L32 38Z" fill="#ffb703"/>`,
  puppy: `
    <ellipse cx="14" cy="34" rx="7" ry="15" fill="#a9714b" transform="rotate(15 14 34)"/>
    <ellipse cx="50" cy="34" rx="7" ry="15" fill="#a9714b" transform="rotate(-15 50 34)"/>
    <circle cx="32" cy="36" r="21" fill="#e0b080"/>
    <path d="M32 15 C26 15 24 22 26 26 L38 26 C40 22 38 15 32 15Z" fill="#fff" opacity=".0"/>
    <ellipse cx="32" cy="30" rx="6" ry="8" fill="#fff6ea" opacity=".0"/>
    ${face(25, 39, 33, 2.6)}${blush(18, 46, 39)}
    <ellipse cx="32" cy="42" rx="8" ry="6" fill="#fff3e0"/>
    <ellipse cx="32" cy="40" rx="3.2" ry="2.3" fill="#3b2a2f"/>${smile(32, 45, 3.5)}`,
  bee: `
    <ellipse cx="22" cy="20" rx="9" ry="6" fill="#dff3fd" stroke="#b9d8ea" transform="rotate(-25 22 20)"/>
    <ellipse cx="42" cy="20" rx="9" ry="6" fill="#dff3fd" stroke="#b9d8ea" transform="rotate(25 42 20)"/>
    <ellipse cx="32" cy="38" rx="20" ry="17" fill="#ffd23f"/>
    <path d="M20 28 Q24 38 20 48 M44 28 Q40 38 44 48" stroke="#3b2a2f" stroke-width="4" fill="none"/>
    <path d="M50 44 L58 48 L50 50Z" fill="#3b2a2f"/>
    ${face(27, 37, 36, 2.3)}${smile(32, 41, 3)}`,
};

export const ART_KINDS = Object.keys(ART);

export function art(kind, cls = "") {
  const body = ART[kind] || ART.star;
  return `<svg class="art ${cls}" viewBox="0 0 64 64" aria-hidden="true" focusable="false">${body}</svg>`;
}

/** Mascot bunny with moods: happy | cheer | think | wow */
export function mascot(mood = "happy") {
  let mouth = smile(32, 45, 3.5);
  let extra = "";
  if (mood === "cheer") {
    mouth = `<path d="M26 44 Q32 53 38 44 Z" fill="#e0677d" stroke="#3b2a2f" stroke-width="1.4"/>`;
    extra = `<path d="M8 30 L4 22 M56 30 L60 22" stroke="#ffb703" stroke-width="3" stroke-linecap="round"/>
      <path d="M50 8 l2 4 4 2-4 2-2 4-2-4-4-2 4-2z" fill="#ffd23f"/>`;
  } else if (mood === "think") {
    mouth = `<path d="M28 46 Q32 44 36 46" stroke="#3b2a2f" stroke-width="1.8" fill="none" stroke-linecap="round"/>`;
    extra = `<circle cx="56" cy="14" r="3" fill="#fff" stroke="#d8c3cc"/><circle cx="60" cy="7" r="4.5" fill="#fff" stroke="#d8c3cc"/>`;
  } else if (mood === "wow") {
    mouth = `<ellipse cx="32" cy="46" rx="3.5" ry="4.5" fill="#e0677d"/>`;
  }
  return `<svg class="art mascot-svg" viewBox="0 0 64 64" aria-hidden="true">
    <ellipse cx="23" cy="14" rx="6" ry="15" fill="#fff" stroke="#e8d6dc" stroke-width="1.5"/>
    <ellipse cx="41" cy="14" rx="6" ry="15" fill="#fff" stroke="#e8d6dc" stroke-width="1.5"/>
    <ellipse cx="23" cy="15" rx="3" ry="10" fill="#ffc1d0"/><ellipse cx="41" cy="15" rx="3" ry="10" fill="#ffc1d0"/>
    <circle cx="32" cy="37" r="21" fill="#fff" stroke="#e8d6dc" stroke-width="1.5"/>
    ${face(25, 39, 35, 2.6)}${blush(19, 45, 41)}
    <path d="M30 40 L34 40 L32 42.5Z" fill="#ff8fa3"/>${mouth}${extra}
  </svg>`;
}

// UI icons
export const ICONS = {
  speaker: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z" fill="currentColor"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`,
  home: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11.5 12 4l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z" fill="currentColor"/></svg>`,
  lock: `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10" width="14" height="10" rx="2.5" fill="currentColor"/><path d="M8 10V7.5a4 4 0 0 1 8 0V10" stroke="currentColor" stroke-width="2.2" fill="none"/></svg>`,
  check: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#fff" opacity=".35"/><path d="M7 12.5l3.2 3.2L17 8.8" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  oops: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10" fill="#fff" opacity=".35"/><path d="M8 8l8 8M16 8l-8 8" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>`,
  next: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5l8 7-8 7" stroke="currentColor" stroke-width="3.2" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  search: `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" fill="#fff" stroke="currentColor" stroke-width="2.6"/><path d="M15.5 15.5 21 21" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>`,
  close: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="3" stroke-linecap="round"/></svg>`,
};
