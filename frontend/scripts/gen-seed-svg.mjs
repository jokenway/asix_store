// Membuat ilustrasi produk (SVG, latar putih) untuk barang contoh yang belum punya foto asli.
// Jalankan: node frontend/scripts/gen-seed-svg.mjs  → menulis ke src/main/resources/seed/
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const out = join(dirname(fileURLToPath(import.meta.url)), '../../src/main/resources/seed')
mkdirSync(out, { recursive: true })

const wrap = (inner) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500"><rect width="400" height="500" fill="#ffffff"/>` +
  `<defs><linearGradient id="sheen" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".18"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".12"/></linearGradient></defs>` +
  `<ellipse cx="200" cy="488" rx="96" ry="7" fill="#000" opacity=".08"/>${inner}</svg>`

const strings = (x0, y0, y1, n = 6, gap = 3) =>
  Array.from({ length: n }, (_, i) => {
    const x = x0 + i * gap
    return `<line x1="${x}" y1="${y0}" x2="${x}" y2="${y1}" stroke="#e9e4da" stroke-width=".8"/>`
  }).join('')

const frets = (y0, y1, n = 14) =>
  Array.from({ length: n }, (_, i) => {
    const y = y0 + ((y1 - y0) * i) / n
    return `<line x1="191" y1="${y}" x2="209" y2="${y}" stroke="#bdb6a6" stroke-width="1"/>`
  }).join('')

const tuners33 = (y0, color = '#d8d4cc') =>
  [0, 1, 2]
    .map((i) => `<circle cx="174" cy="${y0 + i * 16}" r="5" fill="${color}"/><circle cx="226" cy="${y0 + i * 16}" r="5" fill="${color}"/>`)
    .join('')

// Gitar akustik dreadnought
function akustik({ top = '#e8c38a', side = '#6b3a1a', guard = '#4a2410', neck = '#5a3410' }) {
  const body = 'M200 228 C150 228 128 242 130 276 C132 302 150 314 147 332 C144 352 108 366 110 420 C112 466 155 484 200 484 C245 484 288 466 290 420 C292 366 256 352 253 332 C250 314 268 302 270 276 C272 242 250 228 200 228 Z'
  return wrap(
    `<rect x="190" y="70" width="20" height="200" rx="3" fill="${neck}"/>${frets(80, 262)}` +
      `<path d="M178 18 h44 a6 6 0 0 1 6 6 v52 a8 8 0 0 1 -8 8 h-40 a8 8 0 0 1 -8 -8 v-52 a6 6 0 0 1 6 -6z" fill="${side}"/>${tuners33(36)}` +
      `<path d="${body}" fill="${side}"/><path d="${body}" fill="${top}" transform="translate(200 356) scale(.965) translate(-200 -356)"/>` +
      `<path d="${body}" fill="url(#sheen)"/>` +
      `<circle cx="200" cy="318" r="26" fill="#2b1a0b"/><circle cx="200" cy="318" r="31" fill="none" stroke="#3d2208" stroke-width="3" opacity=".6"/>` +
      `<path d="M224 330 C246 330 258 352 250 380 C244 396 226 392 222 372 Z" fill="${guard}" opacity=".9"/>` +
      `<rect x="168" y="412" width="64" height="12" rx="4" fill="#3d2208"/>${strings(192.5, 30, 418)}`,
  )
}

// Gitar klasik (headstock berlubang, rosette)
function klasik({ top = '#d9a25a', side = '#5c2f12', neck = '#4a2a10' }) {
  const body = 'M200 232 C156 232 136 246 138 280 C140 306 156 316 153 334 C150 354 116 368 118 420 C120 466 158 484 200 484 C242 484 280 466 282 420 C284 368 250 354 247 334 C244 316 260 306 262 280 C264 246 244 232 200 232 Z'
  return wrap(
    `<rect x="189" y="80" width="22" height="190" rx="3" fill="${neck}"/>${frets(92, 262, 12)}` +
      `<path d="M176 16 h48 v66 h-48z" fill="${side}"/><rect x="185" y="26" width="7" height="46" rx="3" fill="#fff"/><rect x="208" y="26" width="7" height="46" rx="3" fill="#fff"/>` +
      [0, 1, 2].map((i) => `<rect x="166" y="${30 + i * 15}" width="10" height="6" rx="2" fill="#c9a45c"/><rect x="224" y="${30 + i * 15}" width="10" height="6" rx="2" fill="#c9a45c"/>`).join('') +
      `<path d="${body}" fill="${side}"/><path d="${body}" fill="${top}" transform="translate(200 358) scale(.965) translate(-200 -358)"/>` +
      `<path d="${body}" fill="url(#sheen)"/>` +
      `<circle cx="200" cy="320" r="25" fill="#2b1a0b"/><circle cx="200" cy="320" r="32" fill="none" stroke="#7a4a12" stroke-width="5" stroke-dasharray="3 2"/>` +
      `<rect x="164" y="414" width="72" height="12" rx="3" fill="#3d2208"/>${strings(192.5, 30, 420)}`,
  )
}

// Gitar elektrik model double-cutaway
function strat({ body = '#7a2e12', burst = '#f0b14a', guard = '#f6f1e6', neck = '#d9a25a', board = '#5a3410' }) {
  const shape = 'M152 262 C138 236 118 240 120 268 C122 300 140 320 132 352 C120 392 122 470 200 480 C278 470 284 404 270 362 C262 334 276 302 278 272 C280 244 262 238 250 262 C240 282 228 288 200 288 C172 288 162 282 152 262 Z'
  return wrap(
    `<rect x="190" y="70" width="20" height="230" rx="3" fill="${neck}"/><rect x="192" y="70" width="16" height="230" fill="${board}"/>${frets(78, 296, 18)}` +
      `<path d="M190 72 C188 52 196 30 214 20 C226 14 236 22 228 34 C220 46 214 60 210 72 Z" fill="${neck}"/>` +
      [0, 1, 2, 3, 4, 5].map((i) => `<circle cx="${222 - i * 3}" cy="${26 + i * 8}" r="3.6" fill="#cfcac0"/>`).join('') +
      `<radialGradient id="burst" cx=".5" cy=".62" r=".6"><stop offset="0" stop-color="${burst}"/><stop offset=".55" stop-color="${body}"/><stop offset="1" stop-color="#2b1208"/></radialGradient>` +
      `<path d="${shape}" fill="url(#burst)"/><path d="${shape}" fill="url(#sheen)"/>` +
      `<path d="M176 294 C168 330 150 350 160 392 C168 424 196 440 232 432 C250 428 254 410 246 396 C238 380 246 350 238 320 C234 304 224 294 210 294 Z" fill="${guard}"/>` +
      [318, 348, 392].map((y) => `<rect x="186" y="${y}" width="28" height="8" rx="4" fill="#fff" stroke="#bbb"/>`).join('') +
      [0, 1, 2].map((i) => `<circle cx="${236 - i * 4}" cy="${398 + i * 14}" r="5" fill="#fff" stroke="#bbb"/>`).join('') +
      `<rect x="180" y="420" width="40" height="10" rx="2" fill="#c8c4bc"/>${strings(192.5, 30, 424, 6, 3)}`,
  )
}

// Gitar elektrik model single-cutaway
function lesPaul({ body = '#9b1c1c', top = '#c23b2a', neck = '#5a2a10', hardware = '#d9b25a' }) {
  const shape = 'M206 274 C190 262 150 262 142 300 C136 330 128 350 128 396 C128 456 164 482 200 482 C238 482 272 456 272 396 C272 360 260 340 252 320 C246 304 248 290 240 290 C230 290 228 312 218 312 C210 312 210 290 206 274 Z'
  return wrap(
    `<rect x="190" y="74" width="20" height="214" rx="3" fill="${neck}"/>${frets(84, 284, 18)}` +
      `<path d="M176 20 C186 14 214 14 224 20 L230 76 C220 82 180 82 170 76 Z" fill="#1d1d1b"/>${tuners33(36, hardware)}` +
      `<path d="${shape}" fill="${body}"/><path d="${shape}" fill="${top}" transform="translate(200 370) scale(.96) translate(-200 -370)"/><path d="${shape}" fill="url(#sheen)"/>` +
      `<rect x="182" y="318" width="36" height="20" rx="4" fill="#1d1d1b"/><rect x="182" y="370" width="36" height="20" rx="4" fill="#1d1d1b"/>` +
      `<rect x="178" y="404" width="44" height="7" rx="2" fill="${hardware}"/><rect x="180" y="424" width="40" height="7" rx="2" fill="${hardware}"/>` +
      [[234, 412], [250, 428], [234, 444], [250, 460]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="${hardware}"/>`).join('') +
      `<path d="M212 300 L236 300 L236 340 L222 340 Z" fill="#1d1d1b" opacity=".85"/>${strings(192.5, 30, 428, 6, 3)}`,
  )
}

// Capo model trigger (pegas)
function capoKyser({ color = '#1f1f1f' }) {
  return wrap(
    `<g transform="translate(0 40)">` +
      `<rect x="70" y="180" width="260" height="34" rx="17" fill="${color}"/>` +
      `<rect x="80" y="210" width="240" height="12" rx="6" fill="#4a4a48"/>` +
      `<path d="M318 196 C368 196 372 262 336 300 C318 318 282 324 252 318 L262 296 C286 300 310 294 322 280 C342 256 336 222 316 222 Z" fill="${color}"/>` +
      `<path d="M120 214 C112 260 150 300 210 312 L216 290 C170 282 144 254 146 222 Z" fill="${color}"/>` +
      `<circle cx="316" cy="208" r="10" fill="#bdbab2"/><path d="M240 300 h40" stroke="#3a3a38" stroke-width="10" stroke-linecap="round"/>` +
      `<rect x="70" y="180" width="260" height="34" rx="17" fill="url(#sheen)"/></g>`,
  )
}

// Capo model sekrup/klip
function capoKlip({ color = '#c9a14a', pad = '#2a2a28' }) {
  return wrap(
    `<g transform="translate(0 30)">` +
      `<rect x="80" y="200" width="240" height="26" rx="10" fill="${color}"/><rect x="90" y="222" width="220" height="10" rx="5" fill="${pad}"/>` +
      `<path d="M300 200 C340 170 350 120 320 100 L300 116 C318 132 312 166 284 190 Z" fill="${color}"/>` +
      `<path d="M96 226 C84 280 120 330 190 338 L196 316 C140 308 116 274 122 232 Z" fill="${color}"/>` +
      `<circle cx="314" cy="104" r="16" fill="${pad}"/><circle cx="314" cy="104" r="7" fill="${color}"/>` +
      `<rect x="80" y="200" width="240" height="26" rx="10" fill="url(#sheen)"/></g>`,
  )
}

const files = {
  'gitar-yamaha-f310.svg': akustik({ top: '#ecc995', side: '#7a4a1e', guard: '#3a1f0c' }),
  'gitar-cort-ad810.svg': akustik({ top: '#d8b07a', side: '#5c3416', guard: '#2b1a0b' }),
  'gitar-yamaha-c40.svg': klasik({ top: '#e2b06a', side: '#6b3a1a' }),
  'gitar-squier-strat.svg': strat({}),
  'gitar-ibanez-grg.svg': strat({ body: '#1b1b1b', burst: '#3a3a3a', guard: '#111', neck: '#c99a5a', board: '#2b1a0b' }),
  'gitar-epiphone-lp.svg': lesPaul({}),
  'capo-kyser-hitam.svg': capoKyser({}),
  'capo-alice-emas.svg': capoKlip({}),
}
for (const [name, svg] of Object.entries(files)) writeFileSync(join(out, name), svg)
console.log('ditulis:', Object.keys(files).join(', '))
