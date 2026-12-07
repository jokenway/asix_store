// Ikon garis sederhana (gaya Tabler), digambar inline supaya tidak bergantung CDN.
const paths = {
  bag: 'M6.33 8h11.34a2 2 0 0 1 1.98 2.27l-1.25 8.5A2 2 0 0 1 16.42 20H7.58a2 2 0 0 1-1.98-1.73l-1.25-8.5A2 2 0 0 1 6.33 8z M9 11V6a3 3 0 0 1 6 0v5',
  search: 'M10 10m-7 0a7 7 0 1 0 14 0a7 7 0 1 0-14 0 M21 21l-6-6',
  user: 'M12 7m-4 0a4 4 0 1 0 8 0a4 4 0 1 0-8 0 M6 21v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2',
  bell: 'M10 5a2 2 0 1 1 4 0a7 7 0 0 1 4 6v3a4 4 0 0 0 2 3H4a4 4 0 0 0 2-3v-3a7 7 0 0 1 4-6 M9 17v1a3 3 0 0 0 6 0v-1',
  plus: 'M12 5v14 M5 12h14',
  pin: 'M12 11m-3 0a3 3 0 1 0 6 0a3 3 0 1 0-6 0 M17.66 16.66L13.41 20.9a2 2 0 0 1-2.83 0l-4.24-4.24a8 8 0 1 1 11.32 0z',
  phone: 'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2',
  back: 'M5 12h14 M5 12l6 6 M5 12l6-6',
  arrow: 'M5 12h14 M13 18l6-6 M13 6l6 6',
  tag: 'M7.5 7.5m-1 0a1 1 0 1 0 2 0a1 1 0 1 0-2 0 M3 6v5.17a2 2 0 0 0 .59 1.42l7.83 7.82a2 2 0 0 0 2.82 0l5.17-5.17a2 2 0 0 0 0-2.82L11.58 4.59A2 2 0 0 0 10.17 4H5a2 2 0 0 0-2 2z',
  store: 'M3 21h18 M3 7v1a3 3 0 0 0 6 0V7m0 1a3 3 0 0 0 6 0V7m0 1a3 3 0 0 0 6 0V7H3l2-4h14l2 4 M5 21V10.85 M19 21V10.85 M9 21v-4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v4',
  list: 'M9 6h11 M9 12h11 M9 18h11 M5 6v.01 M5 12v.01 M5 18v.01',
  logout: 'M14 8V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2v-2 M9 12h12l-3-3 M18 15l3-3',
  check: 'M5 12l5 5L20 7',
  x: 'M18 6L6 18 M6 6l12 12',
  edit: 'M4 20h4L18.5 9.5a2.83 2.83 0 0 0-4-4L4 16v4 M13.5 6.5l4 4',
  trash: 'M4 7h16 M10 11v6 M14 11v6 M5 7l1 12a2 2 0 0 0 2 2h8a2 2 0 0 0 2-2l1-12 M9 7V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3',
  upload: 'M4 17v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2 M7 9l5-5 5 5 M12 4v12',
  info: 'M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0 M12 8h.01 M11 12h1v4h1',
  menu: 'M4 6h16 M4 12h16 M4 18h16',
  message: 'M8 9h8 M8 13h6 M18 4a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-5l-5 3v-3H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3h12z',
  shield: 'M12 3a12 12 0 0 0 8.5 3A12 12 0 0 1 12 21 12 12 0 0 1 3.5 6 12 12 0 0 0 12 3 M9 12l2 2 4-4',
  heart: 'M19.5 12.57L12 20l-7.5-7.43A5 5 0 1 1 12 6.01a5 5 0 1 1 7.5 6.57',
  cart: 'M6 19m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0 M17 19m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0 M17 17H6V3H4 M6 5l14 1-1 7H6',
  minus: 'M5 12h14',
  card: 'M3 5m0 3a3 3 0 0 1 3-3h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3z M3 10h18 M7 15h.01 M11 15h2',
  bank: 'M3 21h18 M3 10h18 M5 6l7-3 7 3 M4 10v11 M20 10v11 M8 14v3 M12 14v3 M16 14v3',
  cash: 'M7 9m0 2a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2z M14 14m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0 M17 9V7a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h2',
  va: 'M4 4h16v16H4z M8 8h3v3H8z M13 8h3 M13 11h3 M8 15h8',
  copy: 'M8 8m0 2a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-8a2 2 0 0 1-2-2z M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2',
  filter: 'M4 4h16v2.17a2 2 0 0 1-.59 1.42L15 12v7l-6 2v-8.5L4.52 7.56A2 2 0 0 1 4 6.21z',
  clock: 'M12 12m-9 0a9 9 0 1 0 18 0a9 9 0 1 0-18 0 M12 7v5l3 3',
  receipt: 'M5 21V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16l-3-2-2 2-2-2-2 2-2-2-3 2 M9 7h6 M9 11h6 M13 15h2',
  repeat: 'M4 12V9a3 3 0 0 1 3-3h13l-3-3 M20 6l-3 3 M20 12v3a3 3 0 0 1-3 3H4l3 3 M4 18l3-3',
  box: 'M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z M4 7.5l8 4.5 8-4.5 M12 12v9',
  truck: 'M7 17m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0 M17 17m-2 0a2 2 0 1 0 4 0a2 2 0 1 0-4 0 M5 17H3V6a1 1 0 0 1 1-1h10v12H9 M14 9h4l3 4v4h-2',
  star: 'M12 3.5l2.6 5.3 5.9.9-4.25 4.15 1 5.85L12 16.95 6.75 19.7l1-5.85L3.5 9.7l5.9-.9L12 3.5z',
}

export default function Icon({ name, size = 20, stroke = 1.75, className, style }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
      style={style}
    >
      <path d={paths[name] || ''} />
    </svg>
  )
}

// Ilustrasi gitar untuk hero dan placeholder gambar.
export function GuitarArt({ body = '#c98a3b', bg = '#fac775', angle = -28 }) {
  return (
    <svg viewBox="0 0 400 320" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <rect width="400" height="320" fill={bg} />
      <circle cx="320" cy="60" r="90" fill="#fbf3e4" opacity=".25" />
      <circle cx="70" cy="290" r="70" fill="#633806" opacity=".08" />
      <g transform={`rotate(${angle} 200 170)`}>
        <rect x="190" y="14" width="20" height="160" rx="3" fill="#5a3410" />
        <rect x="183" y="0" width="34" height="32" rx="7" fill="#3d2208" />
        {[6, 14, 22].map((y) => (
          <g key={y}>
            <circle cx="180" cy={y + 2} r="3.5" fill="#e8c98f" />
            <circle cx="220" cy={y + 2} r="3.5" fill="#e8c98f" />
          </g>
        ))}
        <circle cx="200" cy="188" r="54" fill={body} />
        <circle cx="200" cy="246" r="68" fill={body} />
        <circle cx="200" cy="206" r="17" fill="#2c1a08" />
        <circle cx="200" cy="206" r="22" fill="none" stroke="#3d2208" strokeWidth="2" opacity=".5" />
        <rect x="176" y="262" width="48" height="10" rx="2" fill="#3d2208" />
        <g stroke="#f3e3c3" strokeWidth="1">
          {[194, 198, 202, 206].map((x) => (
            <line key={x} x1={x} y1="18" x2={x} y2="266" />
          ))}
        </g>
      </g>
    </svg>
  )
}
