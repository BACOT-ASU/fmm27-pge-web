import { ARROWS, type Arrow } from '../core/formats/save/arrows';

const TURN = [180, 135, 90, 65, 40, 0];
const COLOR = ['#ef4444', '#f87171', '#f97316', '#facc15', '#4ade80', '#22c55e'];

/** Panah seperti di game: merah ke bawah sampai hijau ke atas. */
export function ArrowIcon({ arrow, size = 22 }: { arrow: Arrow; size?: number }) {
  const k = ARROWS.indexOf(arrow);
  return (
    <svg viewBox="0 0 24 24" width={size} height={size} role="img" aria-label={`Panah ${arrow}`} className="inline-block shrink-0">
      <path d="M12 2.5 20.5 12h-5v9.5h-7V12h-5z" fill={COLOR[k]} transform={`rotate(${TURN[k]} 12 12)`} />
    </svg>
  );
}

/** Lima bintang dengan langkah setengah; `max` = 5 bintang penuh. */
export function Stars({ value, max, size = 14 }: { value: number; max: number; size?: number }) {
  const n = Math.max(1, Math.min(10, Math.floor((value / max) * 10))) / 2;
  const row = (color: string) => (
    <svg viewBox="0 0 120 24" width={size * 5} height={size} className="absolute inset-y-0 left-0 max-w-none">
      {[0, 1, 2, 3, 4].map((k) => <path key={k} fill={color} transform={`translate(${k * 24})`} d="m12 2 3 6.6 7.2.8-5.4 4.8 1.6 7.1L12 17.6l-6.4 3.7 1.6-7.1L1.8 9.4 9 8.600z" />)}
    </svg>
  );
  return (
    <span role="img" aria-label={`${n.toLocaleString('id-ID')} bintang`} className="relative inline-block shrink-0 align-middle" style={{ width: size * 5, height: size }}>
      {row('#334155')}
      <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${n * 20}%` }}>{row('#f59e0b')}</span>
    </span>
  );
}

/** Warna angka 1–20 seperti layar profil game: oranye di bawah 10, biru 10–14, hijau 15 ke atas. */
export function scoreColor(value: number, reverse = false): string {
  const v = reverse ? 21 - value : value;
  return v >= 15 ? '#4d7c0f' : v >= 10 ? '#1e40af' : '#c2410c';
}

/** Titik seperti di gambar posisi/kaki pada profil game: makin hijau makin baik. */
export function Dot({ value }: { value: number }) {
  const c = value >= 18 ? '#22c55e' : value >= 13 ? '#15803d' : value >= 8 ? '#ca8a04' : value >= 5 ? '#c2410c' : '#475569';
  return <span aria-hidden="true" className="inline-block h-3 w-3 shrink-0 rounded-full" style={{ background: c }} />;
}

/** Garis relasi seperti di layar Tactics. */
export function BondLine({ value }: { value: number }) {
  return <span aria-hidden="true" className="inline-block h-1 w-5 shrink-0 rounded" style={{ background: value >= 60 ? '#22c55e' : value >= 36 ? '#facc15' : '#475569' }} />;
}
