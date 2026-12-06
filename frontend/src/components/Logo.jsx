// Logo Asix Store: gitar garis tunggal yang senarnya melengkung menjadi kunci G.
// Warna mengikuti CSS: currentColor = garis, --logo-accent = pasak & aksen, --logo-text = tulisan.
//   <Logo />            → logo lengkap, tulisan ASIX STORE di dalam badan gitar
//   <Logo mark />       → gitar saja (untuk header dan ukuran kecil)

function Gitar() {
  return (
    <>
      <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
        <path d="M64 24 C64 15 71 9 82 11 C87 12 89 16 86 20" strokeWidth="3.2" />
        <rect x="64" y="20" width="19" height="34" rx="3.5" strokeWidth="3.2" />
        <path d="M57 27 h7 M57 37 h7 M57 47 h7 M83 27 h7 M83 37 h7 M83 47 h7" strokeWidth="2.6" />
        <path d="M68 54 V122" strokeWidth="4.5" />
        <path d="M79 54 V76" strokeWidth="4.5" />
        <path
          d="M79 76 C99 85 106 110 94 127 C85 140 64 143 57 160 C51 175 61 190 78 190 C95 190 102 172 93 160 C86 151 72 153 70 162"
          strokeWidth="4"
        />
        <path d="M68 122 C44 126 32 141 34 160 C36 174 45 177 43 189 C41 200 18 210 20 236 C22 262 46 276 76 276" strokeWidth="5.5" />
        <path d="M98 132 C118 141 121 160 114 175 C109 185 112 192 121 202 C134 218 132 246 120 262" strokeWidth="5.5" />
      </g>
      <g fill="var(--logo-accent, #c98a3b)">
        {[27, 37, 47].map((y) => (
          <g key={y}>
            <circle cx="57" cy={y} r="3.4" />
            <circle cx="90" cy={y} r="3.4" />
          </g>
        ))}
      </g>
    </>
  )
}

export default function Logo({ mark = false, height = 120, className = '', title = 'Asix Store' }) {
  // Versi ikon dipotong ke area gitar saja (tanpa ruang tulisan di bawah).
  const viewBox = mark ? '14 6 122 274' : '0 0 150 300'
  return (
    <svg className={`logo ${className}`} viewBox={viewBox} style={{ height, width: 'auto' }} role="img" aria-label={title}>
      <Gitar />
      {!mark && (
        <>
          <text
            x="73"
            y="230"
            textAnchor="middle"
            fontFamily="'Playfair Display', Georgia, serif"
            fontWeight="700"
            fontSize="30"
            letterSpacing="1.5"
            fill="var(--logo-text, currentColor)"
          >
            ASIX
          </text>
          <line x1="44" y1="240" x2="102" y2="240" stroke="var(--logo-accent, #c98a3b)" strokeWidth="1.5" />
          <text
            x="73"
            y="254"
            textAnchor="middle"
            fontFamily="Inter, system-ui, sans-serif"
            fontWeight="700"
            fontSize="10"
            letterSpacing="4.5"
            fill="var(--logo-accent, #c98a3b)"
          >
            STORE
          </text>
        </>
      )}
    </svg>
  )
}
