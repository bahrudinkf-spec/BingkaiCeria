export interface StickerDefinition {
  id: string;
  label: string;
  category: 'islami' | 'ceria' | 'teks';
  svg: string;
}

const wrap = (inner: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128">${inner}</svg>`;

export const STICKER_DEFINITIONS: StickerDefinition[] = [
  {
    id: 'bulan-senyum',
    label: 'Bulan Senyum',
    category: 'islami',
    svg: wrap(`
      <path d="M84 18a46 46 0 1 0 26 78 38 38 0 1 1-26-78z" fill="#FACC15" stroke="#EA580C" stroke-width="5" stroke-linejoin="round"/>
      <circle cx="52" cy="60" r="4.5" fill="#7C2D12"/>
      <circle cx="67" cy="60" r="4.5" fill="#7C2D12"/>
      <path d="M51 73c5 6 14 6 19 0" fill="none" stroke="#7C2D12" stroke-width="4" stroke-linecap="round"/>
      <circle cx="43" cy="69" r="5" fill="#FB7185" opacity="0.65"/>
      <circle cx="76" cy="69" r="5" fill="#FB7185" opacity="0.65"/>
      <path d="M96 30l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z" fill="#38BDF8" stroke="#0284C7" stroke-width="3" stroke-linejoin="round"/>
    `),
  },
  {
    id: 'bintang-emas',
    label: 'Bintang Emas',
    category: 'ceria',
    svg: wrap(`
      <path d="M64 12l15 31 34 5-25 24 6 34-30-16-30 16 6-34-25-24 34-5z" fill="#FBBF24" stroke="#D97706" stroke-width="5" stroke-linejoin="round"/>
      <circle cx="52" cy="62" r="4.5" fill="#451A03"/>
      <circle cx="76" cy="62" r="4.5" fill="#451A03"/>
      <path d="M54 74c5 6 15 6 20 0" fill="none" stroke="#451A03" stroke-width="4" stroke-linecap="round"/>
      <circle cx="44" cy="70" r="4.5" fill="#FB7185" opacity="0.6"/>
      <circle cx="84" cy="70" r="4.5" fill="#FB7185" opacity="0.6"/>
    `),
  },
  {
    id: 'lentera-ceria',
    label: 'Lentera Ceria',
    category: 'islami',
    svg: wrap(`
      <path d="M64 8v14" stroke="#0F766E" stroke-width="6" stroke-linecap="round"/>
      <path d="M46 28h36l-8-10H54z" fill="#F59E0B" stroke="#B45309" stroke-width="4" stroke-linejoin="round"/>
      <rect x="34" y="32" width="60" height="62" rx="22" fill="#14B8A6" stroke="#0F766E" stroke-width="5"/>
      <rect x="46" y="42" width="36" height="42" rx="14" fill="#FEF08A" stroke="#F59E0B" stroke-width="3.5"/>
      <path d="M64 46l5 10 11 2-8 7 2 11-10-5-10 5 2-11-8-7 11-2z" fill="#FB923C"/>
      <path d="M40 94h48l-8 14H48z" fill="#F43F5E" stroke="#BE123C" stroke-width="4" stroke-linejoin="round"/>
      <path d="M64 108v10" stroke="#F59E0B" stroke-width="6" stroke-linecap="round"/>
    `),
  },
  {
    id: 'ketupat-pita',
    label: 'Ketupat Pita',
    category: 'islami',
    svg: wrap(`
      <path d="M64 26L46 14c-6-4-12 4-5 10l23 8 23-8c7-6 1-14-5-10z" fill="#F43F5E" stroke="#BE123C" stroke-width="4" stroke-linejoin="round"/>
      <path d="M64 28l42 42-42 42-42-42z" fill="#4ADE80" stroke="#15803D" stroke-width="5" stroke-linejoin="round"/>
      <path d="M43 49l42 42M85 49l-42 42M32 60l36 36M60 32l36 36M96 60L60 96M68 32L32 68" stroke="#16A34A" stroke-width="4" stroke-linecap="round"/>
      <circle cx="64" cy="70" r="8" fill="#FACC15" stroke="#CA8A04" stroke-width="3"/>
    `),
  },
  {
    id: 'masjid-mini',
    label: 'Masjid Mini',
    category: 'islami',
    svg: wrap(`
      <path d="M64 12v14" stroke="#0284C7" stroke-width="4" stroke-linecap="round"/>
      <circle cx="64" cy="12" r="4" fill="#FACC15"/>
      <path d="M32 66c0-26 20-40 32-44 12 4 32 18 32 44z" fill="#10B981" stroke="#047857" stroke-width="5" stroke-linejoin="round"/>
      <rect x="26" y="66" width="76" height="44" rx="6" fill="#FEF3C7" stroke="#D97706" stroke-width="5"/>
      <rect x="14" y="42" width="16" height="68" rx="4" fill="#38BDF8" stroke="#0284C7" stroke-width="4"/>
      <rect x="98" y="42" width="16" height="68" rx="4" fill="#38BDF8" stroke="#0284C7" stroke-width="4"/>
      <path d="M14 42l8-16 8 16zM98 42l8-16 8 16z" fill="#F59E0B" stroke="#B45309" stroke-width="3" stroke-linejoin="round"/>
      <path d="M50 110V86a14 14 0 0 1 28 0v24z" fill="#F43F5E" stroke="#BE123C" stroke-width="4"/>
    `),
  },
  {
    id: 'bintang-8',
    label: 'Bintang 8',
    category: 'islami',
    svg: wrap(`
      <rect x="28" y="28" width="72" height="72" rx="6" fill="#38BDF8" stroke="#0284C7" stroke-width="5"/>
      <rect x="28" y="28" width="72" height="72" rx="6" transform="rotate(45 64 64)" fill="#F43F5E" stroke="#BE123C" stroke-width="5"/>
      <circle cx="64" cy="64" r="24" fill="#FDE047" stroke="#CA8A04" stroke-width="4"/>
      <circle cx="64" cy="64" r="10" fill="#10B981"/>
    `),
  },
  {
    id: 'awan-pelangi',
    label: 'Awan Pelangi',
    category: 'ceria',
    svg: wrap(`
      <path d="M22 86a42 42 0 0 1 84 0" fill="none" stroke="#F43F5E" stroke-width="10" stroke-linecap="round"/>
      <path d="M32 86a32 32 0 0 1 64 0" fill="none" stroke="#FACC15" stroke-width="10" stroke-linecap="round"/>
      <path d="M42 86a22 22 0 0 1 44 0" fill="none" stroke="#10B981" stroke-width="10" stroke-linecap="round"/>
      <path d="M24 92c-8 0-12-6-12-12 0-7 6-12 12-12 3-10 14-14 23-8 6-6 18-6 23 3 9-3 18 2 18 11 0 1 0 2 0 3 6 0 12 4 12 10 0 6-5 11-12 11H24z" fill="#FFFFFF" stroke="#38BDF8" stroke-width="5" stroke-linejoin="round"/>
      <circle cx="46" cy="86" r="3.5" fill="#0F172A"/>
      <circle cx="66" cy="86" r="3.5" fill="#0F172A"/>
      <path d="M51 94c3 3 7 3 10 0" fill="none" stroke="#0F172A" stroke-width="3" stroke-linecap="round"/>
    `),
  },
  {
    id: 'hati-ceria',
    label: 'Hati Pastel',
    category: 'ceria',
    svg: wrap(`
      <path d="M64 110C30 88 14 66 14 44 14 26 28 14 44 14c10 0 16 5 20 12 4-7 10-12 20-12 16 0 30 12 30 30 0 22-16 44-50 66z" fill="#FB7185" stroke="#E11D48" stroke-width="5" stroke-linejoin="round"/>
      <ellipse cx="38" cy="36" rx="8" ry="5" transform="rotate(-30 38 36)" fill="#FFFFFF" opacity="0.7"/>
      <circle cx="49" cy="58" r="4.5" fill="#4C0519"/>
      <circle cx="79" cy="58" r="4.5" fill="#4C0519"/>
      <path d="M55 70c5 5 13 5 18 0" fill="none" stroke="#4C0519" stroke-width="4" stroke-linecap="round"/>
    `),
  },
  {
    id: 'bunga-melati',
    label: 'Bunga Melati',
    category: 'ceria',
    svg: wrap(`
      <circle cx="64" cy="30" r="18" fill="#FFFFFF" stroke="#059669" stroke-width="4.5"/>
      <circle cx="96" cy="54" r="18" fill="#FFFFFF" stroke="#059669" stroke-width="4.5"/>
      <circle cx="84" cy="92" r="18" fill="#FFFFFF" stroke="#059669" stroke-width="4.5"/>
      <circle cx="44" cy="92" r="18" fill="#FFFFFF" stroke="#059669" stroke-width="4.5"/>
      <circle cx="32" cy="54" r="18" fill="#FFFFFF" stroke="#059669" stroke-width="4.5"/>
      <circle cx="64" cy="64" r="19" fill="#FACC15" stroke="#D97706" stroke-width="4.5"/>
      <circle cx="57" cy="61" r="3" fill="#78350F"/>
      <circle cx="71" cy="61" r="3" fill="#78350F"/>
      <path d="M58 69c4 4 8 4 12 0" fill="none" stroke="#78350F" stroke-width="3" stroke-linecap="round"/>
    `),
  },
  {
    id: 'mahkota-juara',
    label: 'Mahkota Sholeh',
    category: 'ceria',
    svg: wrap(`
      <path d="M18 92L12 36l28 24 24-36 24 36 28-24-6 56z" fill="#FACC15" stroke="#B45309" stroke-width="5" stroke-linejoin="round"/>
      <rect x="18" y="88" width="92" height="18" rx="6" fill="#F59E0B" stroke="#B45309" stroke-width="5"/>
      <circle cx="12" cy="34" r="7" fill="#F43F5E" stroke="#BE123C" stroke-width="3"/>
      <circle cx="64" cy="22" r="8" fill="#10B981" stroke="#047857" stroke-width="3"/>
      <circle cx="116" cy="34" r="7" fill="#38BDF8" stroke="#0284C7" stroke-width="3"/>
      <circle cx="44" cy="97" r="4" fill="#FFFFFF"/>
      <circle cx="64" cy="97" r="4" fill="#FFFFFF"/>
      <circle cx="84" cy="97" r="4" fill="#FFFFFF"/>
    `),
  },
  {
    id: 'buku-iqro',
    label: 'Buku Ceria',
    category: 'islami',
    svg: wrap(`
      <path d="M14 34c20-6 36-2 50 10 14-12 30-16 50-10v64c-20-6-36-2-50 10-14-12-30-16-50-10z" fill="#FEF3C7" stroke="#0F766E" stroke-width="5" stroke-linejoin="round"/>
      <path d="M64 44v64" stroke="#0F766E" stroke-width="5"/>
      <path d="M26 54c10-2 20 0 26 4M26 68c10-2 20 0 26 4M76 58c6-4 16-6 26-4M76 72c6-4 16-6 26-4" stroke="#0EA5E9" stroke-width="4" stroke-linecap="round"/>
      <path d="M92 24l4 8 9 1-6 6 1 9-8-4-8 4 1-9-6-6 9-1z" fill="#FACC15" stroke="#D97706" stroke-width="2.5"/>
    `),
  },
  {
    id: 'balon-warna',
    label: 'Balon Pesta',
    category: 'ceria',
    svg: wrap(`
      <path d="M40 84c-2 16 14 20 12 34M86 80c2 16-14 20-12 34" fill="none" stroke="#64748B" stroke-width="3.5" stroke-linecap="round"/>
      <ellipse cx="42" cy="48" rx="24" ry="30" fill="#F43F5E" stroke="#BE123C" stroke-width="5"/>
      <ellipse cx="86" cy="44" rx="24" ry="30" fill="#0EA5E9" stroke="#0369A1" stroke-width="5"/>
      <ellipse cx="64" cy="36" rx="22" ry="28" fill="#FACC15" stroke="#CA8A04" stroke-width="5"/>
      <ellipse cx="56" cy="24" rx="5" ry="9" transform="rotate(20 56 24)" fill="#FFFFFF" opacity="0.65"/>
      <ellipse cx="34" cy="36" rx="5" ry="8" transform="rotate(20 34 36)" fill="#FFFFFF" opacity="0.6"/>
      <ellipse cx="78" cy="32" rx="5" ry="8" transform="rotate(20 78 32)" fill="#FFFFFF" opacity="0.6"/>
    `),
  },
  {
    id: 'matahari-senyum',
    label: 'Matahari Pagi',
    category: 'ceria',
    svg: wrap(`
      <g stroke="#F97316" stroke-width="8" stroke-linecap="round">
        <line x1="64" y1="8" x2="64" y2="20"/>
        <line x1="64" y1="108" x2="64" y2="120"/>
        <line x1="8" y1="64" x2="20" y2="64"/>
        <line x1="108" y1="64" x2="120" y2="64"/>
        <line x1="24" y1="24" x2="33" y2="33"/>
        <line x1="95" y1="95" x2="104" y2="104"/>
        <line x1="24" y1="104" x2="33" y2="95"/>
        <line x1="95" y1="33" x2="104" y2="24"/>
      </g>
      <circle cx="64" cy="64" r="34" fill="#FDE047" stroke="#EA580C" stroke-width="5"/>
      <circle cx="52" cy="59" r="4.5" fill="#7C2D12"/>
      <circle cx="76" cy="59" r="4.5" fill="#7C2D12"/>
      <path d="M51 73c6 7 20 7 26 0" fill="none" stroke="#7C2D12" stroke-width="4.5" stroke-linecap="round"/>
      <circle cx="43" cy="69" r="5" fill="#FB7185" opacity="0.65"/>
      <circle cx="85" cy="69" r="5" fill="#FB7185" opacity="0.65"/>
    `),
  },
  {
    id: 'kembang-api',
    label: 'Kilau Bintang',
    category: 'ceria',
    svg: wrap(`
      <path d="M64 10c4 28 26 50 54 54-28 4-50 26-54 54-4-28-26-50-54-54 28-4 50-26 54-54z" fill="#38BDF8" stroke="#0284C7" stroke-width="4" stroke-linejoin="round"/>
      <path d="M26 18c2 10 8 16 18 18-10 2-16 8-18 18-2-10-8-16-18-18 10-2 16-8 18-18z" fill="#FACC15" stroke="#CA8A04" stroke-width="3" stroke-linejoin="round"/>
      <path d="M100 84c2 9 7 14 16 16-9 2-14 7-16 16-2-9-7-14-16-16 9-2 14-7 16-16z" fill="#F43F5E" stroke="#BE123C" stroke-width="3" stroke-linejoin="round"/>
    `),
  },
  {
    id: 'pita-bendera',
    label: 'Bendera Pesta',
    category: 'ceria',
    svg: wrap(`
      <path d="M8 28Q64 56 120 28" fill="none" stroke="#334155" stroke-width="5" stroke-linecap="round"/>
      <path d="M16 32l14 38 14-31z" fill="#F43F5E" stroke="#BE123C" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M44 40l14 38 14-36z" fill="#FACC15" stroke="#CA8A04" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M72 41l14 37 14-38z" fill="#10B981" stroke="#047857" stroke-width="3.5" stroke-linejoin="round"/>
      <path d="M100 36l10 34 8-37z" fill="#0EA5E9" stroke="#0369A1" stroke-width="3.5" stroke-linejoin="round"/>
    `),
  },
  {
    id: 'cupcake-lebaran',
    label: 'Kue Lebaran',
    category: 'ceria',
    svg: wrap(`
      <path d="M30 68h68l-10 46H40z" fill="#F472B6" stroke="#BE185D" stroke-width="5" stroke-linejoin="round"/>
      <line x1="50" y1="68" x2="54" y2="114" stroke="#BE185D" stroke-width="3.5"/>
      <line x1="64" y1="68" x2="64" y2="114" stroke="#BE185D" stroke-width="3.5"/>
      <line x1="78" y1="68" x2="74" y2="114" stroke="#BE185D" stroke-width="3.5"/>
      <path d="M22 68c0-20 18-32 42-32s42 12 42 32z" fill="#FEF3C7" stroke="#D97706" stroke-width="5" stroke-linejoin="round"/>
      <circle cx="64" cy="24" r="10" fill="#F43F5E" stroke="#BE123C" stroke-width="4"/>
      <circle cx="44" cy="54" r="4" fill="#0EA5E9"/>
      <circle cx="84" cy="52" r="4" fill="#10B981"/>
      <circle cx="64" cy="58" r="4" fill="#F43F5E"/>
    `),
  },
  {
    id: 'label-masyaallah',
    label: 'MasyaAllah',
    category: 'teks',
    svg: wrap(`
      <rect x="6" y="34" width="116" height="60" rx="30" fill="#0D9488" stroke="#FFFFFF" stroke-width="5"/>
      <rect x="11" y="39" width="106" height="50" rx="25" fill="none" stroke="#FDE047" stroke-width="3" stroke-dasharray="6 5"/>
      <text x="64" y="70" text-anchor="middle" font-family="Fredoka, Nunito, sans-serif" font-weight="700" font-size="18.5" fill="#FFFFFF">MasyaAllah!</text>
    `),
  },
  {
    id: 'label-semangat',
    label: 'Semangat!',
    category: 'teks',
    svg: wrap(`
      <rect x="6" y="34" width="116" height="60" rx="30" fill="#F97316" stroke="#FFFFFF" stroke-width="5"/>
      <text x="64" y="72" text-anchor="middle" font-family="Fredoka, Nunito, sans-serif" font-weight="700" font-size="21" fill="#FFFFFF">Semangat!</text>
    `),
  },
  {
    id: 'label-aku-sholeh',
    label: 'Anak Sholeh',
    category: 'teks',
    svg: wrap(`
      <rect x="6" y="34" width="116" height="60" rx="30" fill="#EC4899" stroke="#FFFFFF" stroke-width="5"/>
      <text x="64" y="71" text-anchor="middle" font-family="Fredoka, Nunito, sans-serif" font-weight="700" font-size="18" fill="#FFFFFF">Anak Sholeh</text>
    `),
  },
  {
    id: 'label-alhamdulillah',
    label: 'Alhamdulillah',
    category: 'teks',
    svg: wrap(`
      <rect x="6" y="34" width="116" height="60" rx="30" fill="#2563EB" stroke="#FFFFFF" stroke-width="5"/>
      <text x="64" y="70" text-anchor="middle" font-family="Fredoka, Nunito, sans-serif" font-weight="700" font-size="15.5" fill="#FFFFFF">Alhamdulillah</text>
    `),
  },
];

export function getStickerById(id: string): StickerDefinition | undefined {
  return STICKER_DEFINITIONS.find((s) => s.id === id);
}

export function stickerToDataUrl(svg: string): string {
  const encoded = encodeURIComponent(svg.trim())
    .replace(/'/g, '%27')
    .replace(/"/g, '%22');
  return `data:image/svg+xml;charset=utf-8,${encoded}`;
}
