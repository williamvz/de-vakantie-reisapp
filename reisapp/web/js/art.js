// Alle tekeningen: dieren, voorwerpen en levende landschappen. Alles is SVG, dus scherp en offline.
const eye = (x, y, r = 7) => `<g class="oog"><circle cx="${x}" cy="${y}" r="${r}" fill="#14202b"/><circle cx="${x + r * .3}" cy="${y - r * .35}" r="${r * .35}" fill="#fff"/></g>`;
const smile = (x, y, w = 12) => `<path d="M${x - w} ${y}q${w} ${w * .9} ${w * 2} 0" fill="none" stroke="#14202b" stroke-width="4" stroke-linecap="round"/>`;
const P = (d, fill, more = '') => `<path d="${d}" fill="${fill}" ${more}/>`;
const C = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const E = (x, y, a, b, fill, more = '') => `<ellipse cx="${x}" cy="${y}" rx="${a}" ry="${b}" fill="${fill}" ${more}/>`;
const R = (x, y, w, h, fill, r = 0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
const L = (d, c, w = 6) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const mirror = s => s + `<g transform="matrix(-1 0 0 1 200 0)">${s}</g>`;

export const DIEREN = {
  trol: { naam: 'trol', klank: 'brom', svg:
    mirror(P('M52 96Q10 78 18 116Q28 134 56 124Z', '#6f9a63') + P('M48 100Q26 94 28 114Q36 122 52 116Z', '#d99a86') + E(72, 186, 22, 11, '#4c3a2c')) +
    P('M50 190Q36 130 62 96H138Q164 130 150 190Z', '#a5452f') + P('M50 190Q46 168 50 150H150Q154 168 150 190Z', '#7c3323') + R(91, 146, 18, 14, '#f3c45a', 3) +
    P('M44 104Q40 44 100 42Q160 44 156 104Q150 142 100 142Q50 142 44 104Z', '#7fae71') +
    P('M40 88Q30 34 66 36Q62 12 88 26Q98 2 114 24Q142 10 138 38Q170 38 160 88Q146 60 118 62Q92 54 76 66Q54 62 40 88Z', '#3b2b20') +
    E(100, 104, 20, 16, '#e0a088') + eye(76, 88, 8) + eye(124, 88, 8) + L('M74 124q26 16 52 0', '#26402a', 5) + P('M84 127l6 10 6-7z', '#fffbe9') },
  vos: { naam: 'vos', klank: 'jip', svg:
    P('M140 182Q198 176 190 112Q182 98 168 118Q172 154 132 160Z', '#e2702c') + P('M190 112Q182 92 166 116Q176 128 188 128Z', '#fff4e2') +
    P('M58 190Q50 130 100 118Q150 130 142 190Z', '#e2702c') + P('M80 190Q76 150 100 142Q124 150 120 190Z', '#fff4e2') +
    mirror(P('M48 72L46 18L88 50Z', '#e2702c') + P('M55 56L54 32L74 48Z', '#3a2520') + E(76, 188, 15, 8, '#3a2520')) +
    P('M40 76Q56 38 100 40Q144 38 160 76Q148 112 100 136Q52 112 40 76Z', '#ee8038') +
    mirror(P('M40 78Q62 78 82 100Q92 114 100 134Q56 114 40 78Z', '#fff4e2')) + eye(74, 80) + eye(126, 80) + E(100, 126, 11, 8, '#14202b') },
  papegaaiduiker: { naam: 'papegaaiduiker', klank: 'piep', svg:
    mirror(P('M62 186h34l-10-20h-12z', '#ef7a2b') + P('M50 104Q26 130 40 160Q58 150 62 120Z', '#17242f')) +
    P('M46 128Q46 44 100 42Q154 44 154 128Q152 176 100 178Q48 176 46 128Z', '#1f2f3c') + P('M62 134Q62 100 100 100Q138 100 138 134Q136 172 100 174Q64 172 62 134Z', '#fffaf0') +
    mirror(E(74, 80, 25, 23, '#fffaf0') + P('M62 70l14-8 10 12z', '#ef7a2b')) + eye(74, 80) + eye(126, 80) +
    P('M78 90Q100 62 122 90Q112 122 100 126Q88 122 78 90Z', '#ef7a2b') + P('M78 90Q100 66 122 90Q100 84 78 90Z', '#38586d') + L('M84 104q16 8 32 0', '#f8d15e', 5) },
  eland: { naam: 'eland', klank: 'loei', svg:
    mirror(P('M76 48Q50 54 30 36Q10 32 8 6Q20 14 24 22Q26 6 36 4Q36 16 42 24Q48 8 58 8Q54 26 64 34Q76 38 84 42Z', '#d6a86a') + P('M62 66Q36 60 34 76Q50 88 68 80Z', '#6b4630') + R(66, 158, 18, 32, '#5a3a28', 6)) +
    P('M50 176Q42 118 100 112Q158 118 150 176Z', '#80543a') + P('M66 56Q100 34 134 56Q136 92 138 118Q134 150 100 150Q66 150 62 118Q64 92 66 56Z', '#8f6143') +
    P('M58 116Q100 92 142 116Q146 154 100 156Q54 154 58 116Z', '#b98a66') + E(84, 122, 6, 8, '#3a2520') + E(116, 122, 6, 8, '#3a2520') + eye(80, 80) + eye(120, 80) + smile(100, 138) },
  ijsbeer: { naam: 'ijsbeer', klank: 'brom', svg:
    mirror(C(58, 54, 17, '#eef5f7') + C(58, 54, 9, '#c3d6de') + E(68, 184, 24, 12, '#dfeaee')) +
    P('M42 186Q34 118 100 112Q166 118 158 186Z', '#eef5f7') + P('M66 186Q64 146 100 142Q136 146 134 186Z', '#fff') +
    P('M42 88Q44 40 100 40Q156 40 158 88Q154 134 100 134Q46 134 42 88Z', '#f8fcfd') + E(100, 108, 27, 20, '#e1ecf0') + E(100, 97, 12, 8, '#14202b') + eye(74, 80) + eye(126, 80) + smile(100, 114, 10) },
  zeehond: { naam: 'zeehond', klank: 'ork', svg:
    P('M30 186Q40 126 100 122Q160 126 172 178Q196 160 194 184Q184 194 160 190Z', '#8094a3') + mirror(P('M56 150Q22 160 24 186Q50 188 66 168Z', '#6b7f8f')) +
    P('M48 94Q50 42 100 42Q150 42 152 94Q150 140 100 142Q50 140 48 94Z', '#93a7b5') + mirror(E(86, 112, 18, 14, '#dbe5ea') + L('M74 110l-30-6M74 116l-30 4', '#5d707e', 3)) +
    eye(74, 84, 11) + eye(126, 84, 11) + E(100, 100, 10, 7, '#14202b') + smile(100, 118, 9) + C(66, 58, 4, '#6b7f8f') + C(82, 52, 3, '#6b7f8f') + C(130, 56, 4, '#6b7f8f') },
  konijn: { naam: 'konijn', klank: 'jip', svg:
    mirror(P('M70 62Q46 0 74 4Q98 12 94 62Z', '#5fa66b') + P('M76 54Q62 14 76 16Q88 22 88 54Z', '#f4b6a6') + E(70, 184, 22, 10, '#4e9159')) +
    P('M56 186Q48 128 100 122Q152 128 144 186Z', '#5fa66b') + E(100, 164, 26, 24, '#e6f4df') + P('M48 92Q50 52 100 52Q150 52 152 92Q148 134 100 136Q52 134 48 92Z', '#6db67a') +
    eye(76, 86) + eye(124, 86) + P('M92 100h16l-8 9z', '#e5735f') + smile(100, 112, 9) + R(93, 117, 14, 11, '#fff', 2) },
  geit: { naam: 'geit', klank: 'mee', svg:
    mirror(P('M80 50Q66 6 40 12Q58 24 62 60Z', '#b99a72') + P('M62 74Q30 66 26 84Q44 98 66 90Z', '#e9dfcf') + R(64, 160, 18, 30, '#d8ccb8', 6)) +
    P('M46 178Q40 122 100 116Q160 122 154 178Z', '#f3ebdd') + P('M62 66Q100 32 138 66Q138 104 122 132Q100 150 78 132Q62 104 62 66Z', '#fdf8ee') + P('M88 138Q100 176 112 138Z', '#d8ccb8') +
    mirror(E(80, 82, 8, 9, '#f2c14b') + R(73, 79, 14, 5, '#14202b', 2)) + E(100, 114, 17, 13, '#f0c4b2') + C(94, 112, 3, '#14202b') + C(106, 112, 3, '#14202b') + smile(100, 121, 7) },
  walvis: { naam: 'walvis', klank: 'zing', svg:
    P('M10 120Q14 66 84 66Q146 66 160 106Q166 86 154 62Q176 58 182 78Q194 64 198 74Q200 110 168 132Q150 170 84 170Q20 168 10 120Z', '#2f6f8f') +
    P('M12 130Q60 146 128 138Q112 170 80 170Q24 168 12 130Z', '#d9edf2') + L('M34 148q30 10 66 4M44 160q24 6 44 2', '#9cc3cf', 3) + P('M84 140Q92 172 122 168Q120 148 104 138Z', '#255a75') + eye(46, 114) + L('M22 124q12 8 26 6', '#14202b', 4) +
    `<g class="spuit">${L('M70 62V40M70 40Q60 22 48 34M70 40Q80 22 92 34', '#8fd0e6', 6)}</g>` },
  rendier: { naam: 'rendier', klank: 'loei', svg:
    mirror(L('M84 48Q64 40 58 6M66 30Q46 34 40 14M60 16l14-8', '#a97a4c', 8) + P('M66 72Q38 66 34 84Q52 94 70 84Z', '#8d6b52') + R(68, 158, 16, 32, '#6b4d39', 6)) +
    P('M50 178Q42 122 100 116Q158 122 150 178Z', '#9d7a5f') + E(100, 140, 32, 22, '#eee2d2') + P('M66 62Q100 38 134 62Q134 100 126 126Q100 146 74 126Q66 100 66 62Z', '#ab876b') +
    E(100, 116, 22, 17, '#eee2d2') + E(100, 108, 10, 8, '#3a2520') + eye(80, 82) + eye(120, 82) + smile(100, 121, 8) },
};

const wiel = (x, y, r = 15) => C(x, y, r, '#17242f') + C(x, y, r * .45, '#c9d4da');
export const DINGEN = {
  auto: P('M14 142Q14 112 46 108L66 74Q70 66 80 66H134Q144 66 150 74L168 106Q190 110 190 134V148Q190 156 182 156H22Q14 156 14 148Z', '#e05a3a') + P('M62 106L78 80H100V106ZM110 106V80H132Q138 80 142 86L153 106Z', '#cfeaf2') + R(66, 44, 74, 20, '#6a4a34', 6) + R(78, 34, 30, 14, '#f3c45a', 5) + wiel(56, 154, 19) + wiel(150, 154, 19) + R(180, 122, 10, 10, '#ffe08a', 4),
  veerboot: P('M8 128H192L172 176H34Z', '#1e4e6b') + P('M14 128H190L187 138H18Z', '#e05a3a') + R(40, 92, 122, 36, '#fffaf0', 5) + R(62, 62, 78, 32, '#fffaf0', 5) + R(108, 30, 24, 34, '#e05a3a', 4) + R(108, 40, 24, 7, '#fffaf0') + [54, 76, 98, 120, 142].map(x => R(x, 104, 12, 12, '#7fc4d8', 3)).join('') + [72, 92, 112].map(x => R(x, 72, 12, 12, '#7fc4d8', 3)).join('') + L('M4 182q16-10 32 0t32 0t32 0t32 0t32 0t32 0', '#6fb7cb', 7),
  vliegtuig: P('M12 104Q20 88 60 88H150Q188 92 192 106Q186 120 150 122H60Q22 122 12 104Z', '#fffaf0') + P('M14 104L6 56H28L52 92Z', '#e05a3a') + P('M88 112L62 170H86L126 112Z', '#b9ccd6') + P('M96 90L78 52H96L124 90Z', '#d5e2e9') + [70, 88, 106, 124].map(x => C(x, 102, 5, '#4d9cb8')).join('') + P('M154 94Q172 96 180 104H154Z', '#4d9cb8'),
  trein: R(16, 60, 168, 94, '#1f6b4a', 18) + R(16, 118, 168, 12, '#f3c45a') + R(30, 76, 36, 32, '#cfeaf2', 6) + R(76, 76, 36, 32, '#cfeaf2', 6) + P('M124 76H160Q170 84 172 108H124Z', '#cfeaf2') + R(80, 46, 40, 14, '#17242f', 4) + wiel(50, 160) + wiel(100, 160) + wiel(150, 160) + R(6, 176, 188, 7, '#8a6f58', 3) + C(176, 136, 6, '#ffe08a'),
  tent: P('M100 40L186 176H14Z', '#f0a33e') + P('M100 40L128 176H72Z', '#8a4a1d') + P('M100 40L108 176H72Z', '#5f3214') + L('M100 40V22M14 176L4 186M186 176L196 186', '#5f3214', 5) + P('M100 22L124 30L100 38Z', '#d1402f'),
  huis: [['#d1402f', 18, 50], ['#f0b545', 72, 34], ['#fffaf0', 126, 52]].map(([c, x, y]) => R(x, y + 34, 52, 146 - y, c) + P(`M${x - 5} ${y + 36}L${x + 26} ${y}L${x + 57} ${y + 36}Z`, '#5b3a2a') + [0, 1].map(r => [9, 30].map(d => R(x + d, y + 48 + r * 34, 13, 18, '#27475c', 2)).join('')).join('')).join('') + R(10, 178, 180, 8, '#7a5a42', 3),
  rorbu: P('M34 98L100 44L166 98Z', '#3d4c55') + R(44, 94, 112, 60, '#c5382a') + [58, 76, 94, 112, 130].map(x => L(`M${x} 98V152`, '#a62c20', 2)).join('') + R(62, 110, 26, 24, '#fff6df', 2) + R(68, 116, 14, 12, '#f8d15e') + R(110, 108, 26, 46, '#fff6df', 2) + [52, 98, 142].map(x => R(x, 154, 8, 32, '#6b4a34')).join('') + L('M4 186q16-8 32 0t32 0t32 0t32 0t32 0t32 0', '#6fb7cb', 6),
  staafkerk: P('M60 190V146H140V190Z', '#4a2f20') + P('M42 150L64 122H136L158 150Z', '#2f1d14') + R(70, 100, 60, 26, '#5b3a28') + P('M54 104L76 76H124L146 104Z', '#2f1d14') + R(82, 58, 36, 20, '#5b3a28') + P('M70 62L100 10L130 62Z', '#2f1d14') + L('M100 12V2M94 6h12', '#f3c45a', 4) + mirror(L('M54 104Q42 98 40 84Q46 82 50 88M42 150Q28 142 28 126Q36 124 38 132', '#2f1d14', 6)) + P('M88 190V166Q100 150 112 166V190Z', '#1b100a') + R(76, 108, 8, 10, '#f3c45a') + R(116, 108, 8, 10, '#f3c45a'),
  vikingschip: L('M100 128V22', '#6b4a34', 7) + P('M46 32Q100 22 154 32Q164 70 150 104Q100 92 50 104Q36 70 46 32Z', '#fff2d8') + P('M64 30Q82 28 82 28Q88 62 84 96L66 100Q56 66 64 30ZM118 28L136 30Q144 66 134 100L116 96Q112 62 118 28Z', '#d1402f') + P('M18 132Q12 96 26 84Q40 82 34 96Q28 104 38 128H164Q176 104 170 92Q178 82 184 96Q188 118 178 140Q160 172 100 172Q36 172 18 132Z', '#7d4e2e') + [58, 80, 102, 124, 146].map((x, i) => C(x, 134, 12, i % 2 ? '#f3c45a' : '#2a6a80') + C(x, 134, 4, '#fff2d8')).join('') + L('M4 178q16-10 32 0t32 0t32 0t32 0t32 0t32 0', '#6fb7cb', 7),
  schip: L('M56 130V30M100 130V14M146 130V34', '#6b4a34', 6) + P('M60 38Q92 60 60 92ZM104 22Q148 52 104 88ZM150 42Q178 64 150 94Z', '#fff6df') + P('M52 44Q30 66 52 92ZM96 26Q66 54 96 88ZM142 42Q116 66 142 92Z', '#efe0c2') + P('M10 120Q60 134 190 116Q184 172 150 174H50Q18 172 10 120Z', '#3c5968') + P('M12 128Q60 142 189 124L187 136Q60 152 15 140Z', '#f3c45a') + L('M4 180q16-10 32 0t32 0t32 0t32 0t32 0t32 0', '#a8d8e6', 7),
  reuzenrad: L('M100 92L62 186M100 92L138 186', '#365266', 9) + `<g class="draai">${`<circle cx="100" cy="92" r="70" fill="none" stroke="#e05a3a" stroke-width="7"/>` + [0, 45, 90, 135].map(a => `<path d="M30 92H170" stroke="#f3c45a" stroke-width="4" transform="rotate(${a} 100 92)"/>`).join('') + [0, 45, 90, 135, 180, 225, 270, 315].map((a, i) => C(100 + 70 * Math.cos(a * Math.PI / 180), 92 + 70 * Math.sin(a * Math.PI / 180), 13, ['#2a8aa0', '#f3c45a', '#5fa66b', '#fffaf0'][i % 4])).join('')}</g>` + C(100, 92, 12, '#365266') + R(48, 182, 104, 8, '#365266', 4),
  blokken: [['#d1402f', 20, 130], ['#f3c45a', 104, 130], ['#2a7f9e', 62, 80], ['#5fa66b', 80, 30]].map(([c, x, y], i) => { const w = i === 3 ? 44 : 78; return [0, 1].filter(j => i < 3 || !j).map(j => R(x + 9 + j * 36, y - 10, 24, 14, c, 4)).join('') + R(x, y, w, 48, c, 4) + R(x, y + 40, w, 8, '#0002', 4); }).join(''),
  zwaard: P('M92 20L100 4L108 20V120H92Z', '#d5e2e9') + P('M100 4L108 20V120H100Z', '#a9bec9') + P('M20 190Q36 128 84 118Q116 108 150 134Q178 152 182 190Z', '#5d707e') + P('M48 190Q66 150 100 140Q90 170 98 190Z', '#4c5d69') + R(64, 28, 72, 12, '#c98f2e', 5) + R(92, 4, 16, 28, '#6b3f26', 5) + C(100, 4, 9, '#f3c45a'),
  berg: P('M6 184L78 44L118 112L140 80L196 184Z', '#4d7186') + P('M78 44L104 92L88 84L76 98L62 82L54 90Z', '#fff') + P('M140 80L158 114L142 106L128 116L122 106Z', '#fff') + P('M6 184L78 44L84 184Z', '#5f8599') + P('M54 90L78 44L80 94L76 98L62 82Z', '#eaf4f7'),
  fjord: P('M0 150L56 26L96 150Z', '#4d7186') + P('M104 150L150 34L200 150Z', '#3d5e72') + P('M56 26L72 74L56 62L42 58Z', '#fff') + P('M150 34L166 70L150 62L138 66Z', '#fff') + P('M0 146H200V190H0Z', '#2a8aa0') + L('M150 72V144', '#dff3f8', 7) + L('M14 162h34M70 172h46M140 160h40', '#8fd0e6', 5) + P('M82 154H122L114 168H90Z', '#e05a3a') + P('M102 152V124L120 150Z', '#fffaf0'),
  waterval: P('M0 190V24H66V190ZM134 190V24H200V190Z', '#4c6470') + P('M0 24H66V38Q34 48 0 38ZM134 24H200V38Q166 48 134 38Z', '#5fa66b') + R(62, 24, 76, 150, '#bfe6f1') + `<g class="val">${L('M78 30V166M100 30V166M122 30V166', '#fff', 7)}</g>` + E(100, 174, 70, 18, '#8fd0e6') + [60, 84, 110, 138].map(x => C(x, 168, 13, '#fff')).join(''),
  gletsjer: P('M0 190L26 60L54 104L70 30L100 88L124 22L148 92L172 54L200 190Z', '#a7dbea') + P('M70 30L100 88L92 190H40L54 104ZM172 54L200 190H156L148 92Z', '#d9f2f8') + L('M88 110L78 170M130 96L142 160', '#5cb0cc', 5),
  boom: [[100, 16, 40], [100, 52, 56], [100, 94, 70]].map(([x, y, w], i) => P(`M${x} ${y}L${x + w} ${y + 62}H${x - w}Z`, ['#5c9a68', '#4a8558', '#3a7049'][i])).join('') + R(90, 154, 20, 34, '#6b4a34', 3),
  brug: L('M6 126H194', '#365266', 10) + L('M62 184V34M138 184V34', '#4c6b7f', 11) + L('M62 38L14 122M62 38L36 122M62 38L88 122M62 38L110 122M138 38L90 122M138 38L112 122M138 38L164 122M138 38L188 122', '#a9bec9', 3) + L('M4 186q16-10 32 0t32 0t32 0t32 0t32 0t32 0', '#6fb7cb', 7),
  kompas: C(100, 100, 86, '#c98f2e') + C(100, 100, 72, '#fff6df') + `<g class="naald">${P('M100 40L114 100H86Z', '#d1402f') + P('M100 160L86 100H114Z', '#365266')}</g>` + C(100, 100, 9, '#c98f2e') + [0, 90, 180, 270].map(a => `<path d="M100 32v10" stroke="#365266" stroke-width="5" transform="rotate(${a} 100 100)"/>`).join(''),
  ijsje: P('M66 104H134L100 190Z', '#d99a4e') + L('M78 116L112 162M122 116L88 162', '#b87a34', 4) + C(100, 80, 40, '#f7b6c2') + C(76, 96, 20, '#f7b6c2') + C(124, 96, 20, '#f7b6c2') + C(100, 44, 27, '#fff6df') + C(108, 22, 10, '#d1402f') + L('M82 74l8 6M112 66l8-4M104 90l2-8', '#2a8aa0', 5),
  wafel: C(100, 104, 78, '#d99a4e') + `<clipPath id="wf"><circle cx="100" cy="104" r="70"/></clipPath><g clip-path="url(#wf)">${[50, 78, 106, 134].map(v => L(`M${v} 20V190M20 ${v + 4}H180`, '#b87a34', 6)).join('')}</g>` + P('M62 92Q58 66 86 68Q102 50 120 68Q146 68 138 94Q146 120 112 118Q88 132 74 114Q58 112 62 92Z', '#fffaf0') + C(96, 88, 14, '#d1402f') + C(116, 98, 11, '#d1402f'),
  golf: P('M0 190V120Q30 50 100 60Q148 68 150 112Q124 86 100 104Q88 150 200 150V190Z', '#2a8aa0') + P('M100 60Q148 68 150 112Q138 96 122 95Q118 74 78 62Z', '#dff3f8') + L('M20 166h40M90 172h60', '#8fd0e6', 6) + C(166, 44, 22, '#f8c457'),
  maan: P('M130 24A80 80 0 1 0 176 130A64 64 0 1 1 130 24Z', '#ffe08a') + eye(70, 104, 6) + smile(78, 128, 10),
  ster: P('M100 14L125 72L188 78L140 120L155 182L100 148L45 182L60 120L12 78L75 72Z', '#f8c457') + eye(82, 98) + eye(118, 98) + smile(100, 112),
  cadeau: R(26, 80, 148, 106, '#d1402f', 8) + R(16, 62, 168, 34, '#e8604a', 6) + R(88, 62, 24, 124, '#f8d15e') + L('M100 60Q50 10 46 42Q50 64 100 60Q150 10 154 42Q150 64 100 60', '#f8d15e', 11),
  vlag: L('M30 14V190', '#7a5a42', 9) + R(34, 20, 150, 100, '#c8313a', 3) + P('M74 20H102V120H74ZM34 56H184V84H34Z', '#fff') + P('M82 20H94V120H82ZM34 64H184V76H34Z', '#21407a'),
  tunnel: P('M0 190Q6 40 100 30Q194 40 200 190Z', '#5d707e') + P('M44 190V130Q50 76 100 74Q150 76 156 130V190Z', '#14202b') + L('M100 186V170M100 156V144M100 132V124', '#f8d15e', 6) + C(66, 98, 6, '#ffe08a') + C(134, 98, 6, '#ffe08a'),
  schaap: mirror(R(70, 156, 12, 32, '#33383c', 4)) + [[62, 118], [80, 94], [110, 88], [138, 106], [142, 132], [112, 146], [78, 144]].map(([x, y]) => C(x, y, 30, '#fffaf0')).join('') + E(58, 104, 24, 30, '#33383c') + `<circle cx="50" cy="98" r="5" fill="#fff"/><circle cx="68" cy="98" r="5" fill="#fff"/>` + C(60, 74, 16, '#fffaf0'),
  bord: P('M100 14L186 168H14Z', '#d1402f') + P('M100 44L160 154H40Z', '#fff') + P('M72 142V118H66L62 104L56 96L64 100L62 88L72 98L82 108H116L124 104L128 118V142H120V126H84V142Z', '#14202b'),
};



export function tekening(naam, cls = '') {
  const d = DIEREN[naam]?.svg || DINGEN[naam] || DINGEN.ster;
  return `<svg class="tk ${cls}" viewBox="0 0 200 200" aria-hidden="true">${naam === 'wafel' ? d.replaceAll('wf', 'wf' + (tekening.n = (tekening.n || 0) + 1)) : d}</svg>`;
}

// --- Soorten activiteiten ---
export const SOORTEN = {
  rijden: { naam: 'Rijden', icon: 'auto', k: 'Wij gaan rijden met de auto. Wat zie jij buiten?', o: 'We rijden naar een nieuwe plek. Kijk goed naar buiten: er is veel te ontdekken.', a: 'Onderweg! Volg de route op de kaart en houd bij wat er verandert: de borden, de bomen, de bergen.', mission: { k: 'Zoek iets roods buiten!', o: 'Speel autobingo onderweg.', a: 'Voorspel de aankomsttijd. Wie zit er het dichtst bij?' }, animal: 'vos' },
  veerboot: { naam: 'Veerboot', icon: 'veerboot', k: 'Wij gaan op een grote boot. De auto gaat ook mee!', o: 'De auto rijdt zo de boot in. Wij gaan boven kijken naar het water.', a: 'Een veerboot is een varend stukje weg. Zonder ponten zouden veel Noorse dorpen heel ver om moeten rijden.', mission: { k: 'Zwaai naar een andere boot!', o: 'Tel de boten die je ziet.', a: 'Zoek op het dek waar het noorden is.' }, animal: 'zeehond' },
  vliegtuig: { naam: 'Vliegen', icon: 'vliegtuig', k: 'Wij gaan vliegen, hoog boven de wolken!', o: 'Het vliegtuig gaat heel hard over de baan. En dan zijn we los!', a: 'Een passagiersvliegtuig vliegt ongeveer tien kilometer hoog. Buiten is het daar kouder dan op de Noordpool in de winter.', mission: { k: 'Zoek een wolk!', o: 'Verzin een dier in de wolken.', a: 'Zoek een rivier of kustlijn en vind die terug op de kaart.' }, animal: 'papegaaiduiker' },
  trein: { naam: 'Trein', icon: 'trein', k: 'Tsjoeke tsjoek! Wij gaan met de trein.', o: 'De trein rijdt langs mooie plekken. Zoek een plaatsje bij het raam.', a: 'Per trein zie je delen van het land waar geen weg langs loopt.', mission: { k: 'Doe de trein na!', o: 'Tel de tunnels.', a: 'Houd bij hoe vaak het landschap verandert.' }, animal: 'geit' },
  boottocht: { naam: 'Boottocht', icon: 'fjord', k: 'Wij gaan varen! Kijk eens naar al dat water.', o: 'We varen langs hoge bergen. Misschien zien we een zeehond.', a: 'Vanaf het water zie je hoe diep het ijs het landschap heeft uitgesneden.', mission: { k: 'Voel de wind!', o: 'Zoek een vogel.', a: 'Schat hoe hoog de hoogste berg is en zoek het op.' }, animal: 'zeehond' },
  wandelen: { naam: 'Wandelen', icon: 'berg', k: 'Wij gaan wandelen. Stap, stap, stap!', o: 'We lopen door de natuur. Kijk goed op de grond én omhoog.', a: 'In Noorwegen mag je bijna overal wandelen: dat heet allemannsretten, het recht van iedereen. Wel alles netjes achterlaten.', mission: { k: 'Zoek een mooie steen!', o: 'Vind iets zachts, iets ruws en iets glads.', a: 'Vind de weg zonder telefoon: volg de rode T’s op de stenen.' }, animal: 'eland' },
  stad: { naam: 'Stad', icon: 'huis', k: 'Wij gaan naar de stad. Zoveel huisjes!', o: 'We ontdekken een nieuwe stad. Welk huis zou jij kiezen?', a: 'Een stad is een geschiedenisboek dat je kunt lezen: kijk naar jaartallen, namen en oude muren.', mission: { k: 'Wijs je lievelingshuis aan!', o: 'Zoek vijf kleuren huizen.', a: 'Vind het oudste jaartal op een gevel.' }, animal: 'vos' },
  museum: { naam: 'Museum', icon: 'schip', k: 'Hier kun je hele bijzondere dingen zien.', o: 'In het museum liggen echte schatten van vroeger.', a: 'Elk voorwerp in een museum is een spoor. Wie maakte het, en waarom is het bewaard?', mission: { k: 'Zoek een dier!', o: 'Kies één ding dat je mee zou nemen.', a: 'Leg één voorwerp uit alsof jij de gids bent.' }, animal: 'ijsbeer' },
  viking: { naam: 'Vikingen', icon: 'vikingschip', k: 'Hallo vikingen! Wat een mooi schip.', o: 'Vikingen konden heel goed varen en bouwen.', a: 'De vikingtijd duurde ongeveer van 793 tot 1066. In die tijd bereikten Noormannen zelfs Amerika.', mission: { k: 'Roep als een viking!', o: 'Zoek een schild.', a: 'Schrijf je naam in runen.' }, animal: 'vos' },
  kerk: { naam: 'Oud gebouw', icon: 'staafkerk', k: 'Wat een oud gebouw! Zie je de draken?', o: 'Dit gebouw is heel, heel oud. Voel maar eens aan het hout.', a: 'Oude gebouwen vertellen hoe mensen dachten, bouwden en waar ze bang voor waren.', mission: { k: 'Zoek een draak!', o: 'Zoek een versiering.', a: 'Ontdek hoe het gebouw overeind blijft.' }, animal: 'vos' },
  pretpark: { naam: 'Pretpark', icon: 'reuzenrad', k: 'Joepie! Draaien en zwaaien!', o: 'Vandaag gaan we in de leukste dingen. Wat wil jij eerst?', a: 'Kijk eens met de ogen van een uitvinder: waar zit de motor, en waar doet de zwaartekracht het werk?', mission: { k: 'Zwaai vanuit iets dat draait!', o: 'Kies samen één ding voor iedereen.', a: 'Ontwerp in je logboek je eigen attractie.' }, animal: 'konijn' },
  dieren: { naam: 'Dieren', icon: 'eland', k: 'Wij gaan dieren kijken! Welke vind jij lief?', o: 'We gaan op zoek naar dieren. Stil zijn helpt!', a: 'Dieren hebben allemaal een truc om te overleven. Welke zie jij?', mission: { k: 'Doe een dier na!', o: 'Vind een dier met een staart en een zonder.', a: 'Ontdek van één dier de slimste truc.' }, animal: 'eland' },
  strand: { naam: 'Strand', icon: 'golf', k: 'Zand en golven! Tijd voor een kasteel.', o: 'We gaan naar het strand. Schep mee, schoenen uit!', a: 'De maan trekt aan de zee. Daardoor komt het water op en gaat het weer weg: eb en vloed.', mission: { k: 'Maak een taart van zand!', o: 'Zoek vijf verschillende schelpen.', a: 'Bouw een dam die het vijf golven volhoudt.' }, animal: 'zeehond' },
  zwemmen: { naam: 'Zwemmen', icon: 'golf', k: 'Spetter, spat! Wij gaan zwemmen.', o: 'Zwemspullen aan. Het water in!', a: 'Durf jij een koude duik? In Scandinavië doen mensen dat zelfs in de winter, het liefst na de sauna.', mission: { k: 'Maak een grote plons!', o: 'Blaas tien bellen onder water.', a: 'Tel hoe lang je kunt drijven zonder te bewegen.' }, animal: 'walvis' },
  gletsjer: { naam: 'Gletsjer', icon: 'gletsjer', k: 'Een berg van ijs. Brrr!', o: 'Een gletsjer is een rivier van ijs die heel langzaam beweegt.', a: 'Het gewicht van de sneeuw perst zichzelf tot ijs. Dat ijs stroomt, heel traag, naar beneden.', mission: { k: 'Bibber zo hard je kunt!', o: 'Voel hoe koud smeltwater is.', a: 'Zoek een steen met krassen van het ijs.' }, animal: 'ijsbeer' },
  kamperen: { naam: 'Kamperen', icon: 'tent', k: 'Wij slapen lekker in de tent!', o: 'Vannacht slapen we buiten. Hoor je de geluiden?', a: 'In de zomer wordt het hier nauwelijks donker. Hoe laat gaat de zon vandaag onder?', mission: { k: 'Leg je knuffel in bed!', o: 'Help de tent opzetten.', a: 'Maak een geluidenkaart: wat hoor je uit welke richting?' }, animal: 'vos' },
  slapen: { naam: 'Slapen', icon: 'maan', k: 'Welterusten! Morgen weer een nieuwe dag.', o: 'We slapen op een nieuwe plek. Kies snel je bed!', a: 'Nieuwe basis. Verken het terrein en teken een plattegrond.', mission: { k: 'Geef je knuffel een kus!', o: 'Vertel wat vandaag het leukst was.', a: 'Schrijf je logboek.' }, animal: 'ijsbeer' },
  eten: { naam: 'Eten', icon: 'wafel', k: 'Mmm, lekker eten!', o: 'We gaan iets lekkers eten. Durf je iets nieuws te proeven?', a: 'Proef iets wat je thuis nooit eet, zoals brunost: Noorse bruine kaas die een beetje naar karamel smaakt.', mission: { k: 'Neem een hap!', o: 'Proef één nieuw ding.', a: 'Geef het eten een cijfer en schrijf een recensie.' }, animal: 'trol' },
  vrij: { naam: 'Vrije tijd', icon: 'ster', k: 'Nu mag jij kiezen! Wat gaan we doen?', o: 'Even geen plan. Spelen, lezen of luieren?', a: 'Vrije tijd. Soms zijn de beste ontdekkingen niet gepland.', mission: { k: 'Verzin een dansje!', o: 'Bedenk een spel met een stok.', a: 'Interview iemand van de familie over de reis.' }, animal: 'trol' },
  thuis: { naam: 'Thuis', icon: 'huis', k: 'Wij zijn weer thuis. Dag lieve reis!', o: 'We zijn weer thuis. Wat vond jij het allerleukst?', a: 'De reis zit erop. Blader je logboek terug: wat was je grootste ontdekking?', mission: { k: 'Knuffel je eigen bed!', o: 'Vertel iemand over de reis.', a: 'Maak een top drie.' }, animal: 'vos' },
};

// --- Landschappen ---
const rnd = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const hash = s => [...String(s)].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 2147483646, 7) + 1;
const mix = (a, b, t) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');

function lucht(alt) { // zonshoogte in graden -> [boven, midden, onder, tint, hoeveelheid tint]
  const st = [[-12, '#0b1230', '#1a2450', '#33406f', '#0d1838', .62], [-3, '#27315f', '#7a5a86', '#ef9a78', '#2a2a55', .4], [4, '#4a78a8', '#f3b48a', '#ffd9a0', '#b4583c', .16], [18, '#4ba3cf', '#96d2e4', '#e4f4ea', '#ffffff', 0], [90, '#3d97cc', '#8dcfe6', '#e2f5f3', '#ffffff', 0]];
  if (alt <= st[0][0]) return st[0].slice(1);
  const i = st.findIndex(s => alt < s[0]); if (i < 0) return st.at(-1).slice(1);
  const a = st[i - 1], b = st[i], t = (alt - a[0]) / (b[0] - a[0]);
  return [1, 2, 3, 4].map(k => mix(a[k], b[k], t)).concat(a[5] + (b[5] - a[5]) * t);
}
function kam(r, base, amp, step, spits) {
  let pts = [], x = -80, up = true;
  while (x < 1290) { pts.push([x, base - (up ? amp * (.55 + r() * .45) : amp * r() * .3)]); up = !up; x += step * (.6 + r() * .8); }
  const line = spits ? pts.map(p => p.map(Math.round).join(' ')).join('L')
    : pts.reduce((s, p, i) => i ? s + `Q${Math.round(pts[i - 1][0])} ${Math.round(pts[i - 1][1])} ${Math.round((p[0] + pts[i - 1][0]) / 2)} ${Math.round((p[1] + pts[i - 1][1]) / 2)}` : `${p[0]} ${Math.round(p[1])}`, '') + `L1290 ${base}`;
  return { d: `M${line}L1300 1000L-90 1000Z`, pts };
}
const zet = (inner, x, y, s, tap = '', cls = '') => `<g transform="translate(${x} ${y}) scale(${s})"><g class="ding ${cls}" ${tap ? `data-tap="${tap}" role="button" aria-label="${tap}"` : ''}>${inner}</g></g>`;
const ding = (n, x, y, s, cls) => zet(DIEREN[n]?.svg || DINGEN[n], x, y, s, n, cls);

const DECOR = { // per soort: grond en de voorwerpen die je kunt aantikken (midden = x 420-780, ook op een telefoon zichtbaar)
  rijden: { grond: 'weg', w: [['auto', 470, 560, 1.25, 'rijd'], ['schaap', 760, 470, .55], ['bord', 330, 470, .6]] },
  veerboot: { grond: 'zee', w: [['veerboot', 420, 360, 1.7, 'dein'], ['zeehond', 700, 620, .6, 'dein2']] },
  vliegtuig: { grond: 'wolken', w: [['vliegtuig', 440, 260, 1.6, 'zweef']] },
  trein: { grond: 'gras', w: [['trein', 430, 480, 1.5, 'rijd'], ['geit', 760, 580, .7]] },
  boottocht: { grond: 'fjord', w: [['vikingschip', 460, 430, 1.35, 'dein'], ['zeehond', 740, 640, .55, 'dein2']] },
  wandelen: { grond: 'gras', w: [['berg', 520, 330, 1.1], ['eland', 440, 510, 1.1]] },
  stad: { grond: 'kade', w: [['huis', 400, 370, 1.35], ['huis', 660, 380, 1.3]] },
  museum: { grond: 'zee', w: [['schip', 420, 330, 1.75, 'dein'], ['ijsbeer', 700, 580, .8]] },
  viking: { grond: 'zee', w: [['vikingschip', 420, 350, 1.7, 'dein'], ['zwaard', 730, 520, .8]] },
  kerk: { grond: 'gras', w: [['staafkerk', 460, 330, 1.6], ['vos', 730, 580, .75]] },
  pretpark: { grond: 'gras', w: [['reuzenrad', 420, 290, 1.7], ['konijn', 700, 580, .8]] },
  dieren: { grond: 'gras', w: [['eland', 430, 460, 1.3], ['vos', 700, 580, .75]] },
  strand: { grond: 'strand', w: [['rorbu', 440, 400, 1.2], ['zeehond', 700, 600, .75]] },
  zwemmen: { grond: 'zee', w: [['walvis', 420, 430, 1.5, 'dein'], ['zeehond', 730, 620, .6, 'dein2']] },
  gletsjer: { grond: 'ijs', w: [['gletsjer', 430, 340, 1.7], ['ijsbeer', 640, 540, 1]] },
  kamperen: { grond: 'gras', w: [['tent', 440, 440, 1.4], ['vos', 730, 580, .75]] },
  slapen: { grond: 'gras', w: [['rorbu', 440, 430, 1.4], ['maan', 620, 170, .7, 'zweef']] },
  eten: { grond: 'kade', w: [['wafel', 440, 430, 1.1], ['ijsje', 660, 450, 1]] },
  vrij: { grond: 'gras', w: [['tent', 640, 480, .95], ['konijn', 440, 500, 1.1]] },
  thuis: { grond: 'gras', w: [['huis', 420, 400, 1.4], ['auto', 690, 560, .95]] },
};

export function landschap(soort, { alt = 25, zaad = 'x', weer = null, dier = null, hoog = 0 } = {}) {
  const d = DECOR[soort] || DECOR.vrij, r = rnd(hash(soort + zaad)), [a, b, c, tint, hoeveel] = lucht(alt), T = k => mix(k, tint, hoeveel);
  const id = 'g' + (landschap.n = (landschap.n || 0) + 1), nacht = alt < -4;
  const ver = kam(r, 520, 270, 120, true), mid = kam(r, 570, 170, 170, true), dicht = kam(r, 620, 90, 230, false);
  const sneeuw = ver.pts.filter(p => p[1] < 350).map(([x, y]) => `<path d="M${x} ${y}l34 62-18-10-14 16-16-14-16 8z" fill="${T('#ffffff')}"/>`).join('');
  const zonY = 470 - Math.max(-10, Math.min(alt, 55)) * 6.2, zonX = 780 - Math.min(Math.max(alt, 0), 50) * 3;
  const bomen = (n, y, s, kl) => Array.from({ length: n }, () => { const x = r() * 1240 - 20, k = s * (.7 + r() * .6); return x > 400 && x < 800 && y > 600 ? '' : `<g transform="translate(${x | 0} ${(y - 188 * k + r() * 16) | 0}) scale(${k.toFixed(2)})" opacity=".98"><path d="M100 16L140 78H120L156 114H132L170 156H30L68 114H44L80 78H60Z" fill="${T(kl)}"/><rect x="90" y="156" width="20" height="32" fill="${T('#5b3f2d')}"/></g>`; }).join('');
  const golven = (y, kl, cls, o = 1) => `<path class="${cls}" d="M-200 ${y}${'q25-14 50 0t50 0'.repeat(16)}V1000H-200Z" fill="${T(kl)}" opacity="${o}"/>`;
  const g = {
    zee: ['', golven(590, '#2f93ab', 'golf1') + golven(640, '#227f99', 'golf2'), golven(715, '#186a85', 'golf1')],
    fjord: [`<path d="M-90 1000V170L120 210 250 380 330 620V1000ZM1300 1000V140L1080 200 960 390 860 620V1000Z" fill="${T('#3f6a72')}"/><path d="M1010 330v290" stroke="${T('#dff3f8')}" stroke-width="16" class="val"/><path d="M200 330v290" stroke="${T('#dff3f8')}" stroke-width="12" class="val"/>`, golven(600, '#2a8aa0', 'golf1') + golven(650, '#20788f', 'golf2'), golven(725, '#186a85', 'golf1')],
    gras: [bomen(9, 640, .5, '#3f7a57'), `<path d="M-90 640Q300 570 620 625T1300 610V1000H-90Z" fill="${T('#74a85f')}"/>`, `<path d="M-90 760Q360 690 700 750T1300 730V1000H-90Z" fill="${T('#5b9250')}"/>` + bomen(6, 800, .95, '#2f6645')],
    weg: [bomen(9, 620, .45, '#3f7a57'), `<path d="M-90 620Q300 570 640 610T1300 600V1000H-90Z" fill="${T('#7fb068')}"/><path d="M-90 740Q400 690 1300 735V1000H-90Z" fill="${T('#4b545c')}"/><path d="M-90 780Q400 730 1300 775" stroke="${T('#f8e3a0')}" stroke-width="7" stroke-dasharray="60 44" fill="none" class="weg"/>`, ''],
    kade: ['', golven(600, '#2f93ab', 'golf1', .9) + `<path d="M-90 640H1300V1000H-90Z" fill="${T('#c2a27c')}"/><path d="M-90 640H1300M-90 700H1300M-90 760H1300" stroke="${T('#9b7c58')}" stroke-width="5"/>`, ''],
    strand: ['', golven(570, '#3fa7b8', 'golf1') + golven(605, '#63c0c9', 'golf2') + `<path d="M-90 660Q400 600 800 640T1300 620V1000H-90Z" fill="${T('#f3dba8')}"/>`, `<path d="M-90 770Q300 730 700 775T1300 760V1000H-90Z" fill="${T('#e6c78c')}"/>`],
    ijs: ['', `<path d="M-90 610L200 590 420 625 760 595 1300 620V1000H-90Z" fill="${T('#c9ebf4')}"/>`, `<path d="M-90 740L260 715 520 760 900 720 1300 750V1000H-90Z" fill="${T('#eaf8fb')}"/>`],
    wolken: ['', '', [[80, 700, 1.6], [420, 720, 2], [860, 690, 1.8]].map(([x, y, s]) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${T('#ffffff')}"><circle cx="60" cy="40" r="50"/><circle cx="120" cy="20" r="62"/><circle cx="190" cy="42" r="52"/></g>`).join('')],
  }[d.grond];
  const bewolkt = weer && weer.code >= 2, wn = bewolkt ? 7 : 3;
  const wolk = Array.from({ length: wn }, (_, i) => { const y = 60 + r() * 190, s = .6 + r() * .9; return `<g class="wolk" style="animation-duration:${90 + r() * 90 | 0}s;animation-delay:-${r() * 160 | 0}s"><g transform="translate(0 ${y | 0}) scale(${s.toFixed(2)})" fill="${T(bewolkt ? '#dfe7ea' : '#ffffff')}" opacity=".9"><ellipse cx="80" cy="50" rx="80" ry="28"/><circle cx="60" cy="32" r="32"/><circle cx="100" cy="24" r="40"/></g></g>`; }).join('');
  const sterren = nacht ? Array.from({ length: 60 }, () => `<circle cx="${r() * 1200 | 0}" cy="${r() * 380 | 0}" r="${(1 + r() * 2.4).toFixed(1)}" fill="#fff" class="twinkel" style="animation-delay:-${(r() * 4).toFixed(1)}s"/>`).join('') : '';
  const nat = weer && (weer.code >= 71 && weer.code <= 77 || weer.code === 85 || weer.code === 86) ? 'sneeuw' : weer && weer.code >= 51 ? 'regen' : '';
  const val = nat ? `<g class="${nat}">${Array.from({ length: 46 }, () => { const x = r() * 1240 | 0, y = r() * 900 | 0, de = `style="animation-delay:-${(r() * 3).toFixed(2)}s"`; return nat === 'regen' ? `<path d="M${x} ${y}l-7 30" ${de}/>` : `<circle cx="${x}" cy="${y}" r="5" ${de}/>`; }).join('')}</g>` : '';

  return `<svg class="landschap" viewBox="0 0 1200 ${800 + hoog}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${a}"/><stop offset=".55" stop-color="${b}"/><stop offset=".85" stop-color="${c}"/></linearGradient><radialGradient id="${id}z"><stop stop-color="#fff3c4"/><stop offset=".25" stop-color="#ffd98a" stop-opacity=".7"/><stop offset="1" stop-color="#ffd98a" stop-opacity="0"/></radialGradient></defs>
  <rect width="1200" height="1000" fill="url(#${id})"/>${sterren}
  ${nacht ? `<g transform="translate(680 190) scale(.5)" class="ding" data-tap="maan">${DINGEN.maan}</g>` : `<g class="ding zon" data-tap="zon"><circle cx="${zonX}" cy="${zonY}" r="190" fill="url(#${id}z)"/><circle cx="${zonX}" cy="${zonY}" r="46" fill="#fff0b8"/></g>`}
  <g class="lay" data-d="6">${wolk}</g>
  <g class="lay" data-d="10"><path d="${ver.d}" fill="${mix(T('#7fa3b5'), c, .3)}"/>${sneeuw}</g>
  <g class="lay" data-d="16"><path d="${mid.d}" fill="${mix(T('#5c8a94'), c, .12)}"/></g>
  <g class="lay" data-d="22"><path d="${dicht.d}" fill="${T('#4c8168')}"/>${g[0]}</g>
  <g class="lay" data-d="30">${g[1]}${d.w.map((w, i) => { const n = i === d.w.length - 1 && dier && DIEREN[w[0]] ? dier : w[0]; return ding(n, w[1], w[2], w[3], w[4]); }).join('')}</g>
  <g class="lay" data-d="46">${g[2]}</g>${val}</svg>`;
}
