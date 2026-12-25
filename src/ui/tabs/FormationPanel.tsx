import { useEffect, useMemo, useRef, useState } from 'react';
import { readChemistry, savePersonName, type SaveFms } from '../../core/formats/save/saveFms';
import { canLink, findLineup, findRoles, findUserTactics, formationError, LINE_ORDER, positionLabel, positionSpot, readTactic, SIDE_ORDER, writeFormations } from '../../core/formats/save/tactics';
import { readRoles, roleOptions, validRoles, writeRoles } from '../../core/formats/save/tacticRoles';
import { Btn, errText, Msg } from '../common';

type Shape = 'base' | 'attack' | 'defend';
type View = Shape | 'all';
const TITLE: Record<Shape, string> = { base: 'Formasi dasar', attack: 'Menyerang (dengan bola)', defend: 'Bertahan (tanpa bola)' };
const SHAPES: Shape[] = ['base', 'attack', 'defend'];
interface Link { a: string; b: string; value: number }
const YELLOW = 36; // nilai relasi terendah yang terlihat bergaris kuning di game
const GREEN = 83;
const COL = Object.fromEntries(SIDE_ORDER.map((s, i) => [s, 10 + i * 20])) as Record<string, number>;
const ROW = Object.fromEntries(LINE_ORDER.map((l, i) => [l, 12 + i * 21])) as Record<string, number>;
const SPOTS = LINE_ORDER.flatMap((l) => SIDE_ORDER.map((s) => l + s));

function xy(pos: string): [number, number] {
  if (pos === 'GK') return [50, 117];
  const m = /^(ST|AM|DM|M|D)(CL|CR|C|L|R)$/.exec(pos)!;
  return [COL[m[2]!]!, ROW[m[1]!]!];
}

/** Satu lapangan: garis relasi, pemain, dan tempat kosong. `ghost` = posisi dasar, digambar sebagai jejak kuning. `onTap` null = hanya dilihat. */
function Pitch({ label, shown, ghost, lines, names, roles, pick, onTap }: { label: string; shown: string[]; ghost: string[] | null; lines: Link[]; names: string[]; roles: string[]; pick: number | null; onTap: ((pos: string) => void) | null }) {
  return (
    <svg viewBox="0 0 100 132" className="w-full max-w-md rounded-lg bg-emerald-950" role="group" aria-label={label}>
      <g stroke="#ffffff30" strokeWidth="0.4" fill="none">
        <rect x="2" y="2" width="96" height="128" /><path d="M2 63H98" /><circle cx="50" cy="63" r="11" /><rect x="28" y="106" width="44" height="18" /><rect x="28" y="2" width="44" height="14" />
      </g>
      {lines.map((l) => {
        const [x1, y1] = xy(l.a);
        const [x2, y2] = xy(l.b);
        return <line key={l.a + l.b} data-link={`${l.a}-${l.b}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={l.value >= GREEN ? '#4ade80' : '#facc15'} strokeWidth="1" />;
      })}
      {ghost && shown.map((p, i) => {
        if (p === ghost[i]) return null;
        const [x1, y1] = xy(ghost[i]!);
        const [x2, y2] = xy(p);
        return <g key={i} stroke="#fbbf24" strokeWidth="0.8" fill="none"><line x1={x1} y1={y1} x2={x2} y2={y2} strokeDasharray="2 1.5" /><circle cx={x1} cy={y1} r="4.5" /></g>;
      })}
      {onTap && SPOTS.filter((p) => !shown.includes(p)).map((p) => {
        const [x, y] = xy(p);
        return <circle key={p} role="button" aria-label={positionSpot(p)} cx={x} cy={y} r="6" fill={pick === null ? '#ffffff08' : '#ffffff22'} stroke="#ffffff55" strokeWidth="0.3" onClick={() => onTap(p)} />;
      })}
      {shown.map((p, i) => {
        const [x, y] = xy(p);
        return (
          <g key={i} role={onTap ? 'button' : 'img'} aria-label={`${names[i]} ${positionSpot(p)}`} onClick={() => onTap?.(p)}>
            <circle cx={x} cy={y} r="5.5" fill={pick === i ? '#f59e0b' : ghost && p !== ghost[i] ? '#b45309' : '#0f766e'} stroke="#fff" strokeWidth="0.4" />
            <text x={x} y={y + 1.1} textAnchor="middle" fontSize="3" fill="#fff">{positionLabel(p)}</text>
            <text x={x} y={y + 8.8} textAnchor="middle" fontSize="3" fill="#fff">{names[i]}</text>
            <text x={x} y={y + 12} textAnchor="middle" fontSize="2.8" fontWeight="bold" fill="#fde68a">{roles[i]}</text>
          </g>
        );
      })}
    </svg>
  );
}

/** Formasi dasar, menyerang, dan bertahan dari taktik di save, dengan garis relasi yang mengikuti posisi. */
export function FormationPanel({ save, chem, club, national, onSaved }: { save: SaveFms; chem: number; club: number[]; national: number[]; onSaved: () => void }) {
  const [side, setSide] = useState<0 | 1>(0);
  const [view, setView] = useState<View>('base');
  const [draft, setDraft] = useState<Partial<Record<Shape, string[]>>>({});
  const [roleDraft, setRoleDraft] = useState<Record<number, number>>({});
  const [swap, setSwap] = useState(false);
  const [pick, setPickSlot] = useState<{ phase: Shape; slot: number } | null>(null);
  const setPick = (p: { phase: Shape; slot: number } | null) => { setPickSlot(p); setSwap(false); };
  const field = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  // halaman hanya digeser kalau lapangan tertutup panel role, dan hanya sebanyak yang perlu
  useEffect(() => {
    if (!pick || !field.current || !sheet.current) return;
    const box = field.current.getBoundingClientRect();
    const top = (document.querySelector('.sticky')?.getBoundingClientRect().bottom ?? 0) + 4;
    const bottom = sheet.current.getBoundingClientRect().top - 4;
    const move = box.bottom > bottom ? Math.min(box.bottom - bottom, box.top - top) : 0;
    if (move > 0) window.scrollBy({ top: move, behavior: 'smooth' });
  }, [pick]);
  const [msg, setMsg] = useState<{ t: string; k: 'ok' | 'err' } | null>(null);
  // isi save diubah di tempat; edit lain bisa menggesernya, jadi pencarian diulang kalau ukurannya berubah atau formasi disimpan
  const size = save.bytes.length;
  const [saved, setSaved] = useState(0);
  const tactics = useMemo(() => findUserTactics(save), [save, size, saved]); // eslint-disable-line react-hooks/exhaustive-deps
  const squadKey = (side ? national : club).join();
  const mainKey = tactics[side]?.main.join() ?? '';
  const found = useMemo(
    () => (mainKey ? findLineup(save, squadKey.split(',').map(Number), mainKey.split(',')) : null),
    [save, size, saved, squadKey, mainKey], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const tacticName = tactics[side]?.name;
  const rolesAt = useMemo(() => (tacticName === undefined ? -1 : findRoles(save, tacticName, side)), [save, size, saved, tacticName, side]); // eslint-disable-line react-hooks/exhaustive-deps
  const offset = tactics[side]?.offset ?? -1;
  const tactic = readTactic(save.bytes, offset);
  if (!tactic) return <p className="mt-2 text-xs text-amber-300">Taktikmu tidak ditemukan di save ini.</p>;

  const lineup = found?.players;
  const main = draft.base ?? tactic.main;
  // fase yang belum dibedakan mengikuti formasi dasar
  const phaseOf = (k: 'attack' | 'defend') => draft[k] ?? (tactic[k].join() === tactic.main.join() ? main : tactic[k]);
  const forms: Record<Shape, string[]> = { base: main, attack: phaseOf('attack'), defend: phaseOf('defend') };
  const roles = rolesAt < 0 ? null : readRoles(save, rolesAt).map((r, i) => roleDraft[i] ?? r);
  const dirty = SHAPES.some((k) => draft[k]) || Object.keys(roleDraft).length > 0;
  const baseEditable = (found?.offset ?? -1) >= 0;
  const surname = (i: number) => (!lineup ? positionLabel(main[i]!) : lineup[i]! < 0 ? '(kosong)' : (savePersonName(save, lineup[i]!).split(' ').pop() ?? ''));
  const slotOf = new Map(lineup?.map((p, i) => [p, i]) ?? []);
  const pairs = chem < 0 ? [] : readChemistry(save, chem).filter((p) => p.value >= YELLOW && slotOf.has(p.a) && slotOf.has(p.b));
  const linesOf = (f: string[]) => pairs.flatMap((p) => {
    const a = f[slotOf.get(p.a)!]!;
    const b = f[slotOf.get(p.b)!]!;
    return canLink(a, b, f) ? [{ a, b, value: p.value }] : [];
  });
  const names = main.map((_, i) => surname(i));
  const change = (phase: Shape, f: string[]) => { setDraft((d) => ({ ...d, [phase]: f })); setPick(null); setMsg(null); };
  const movable = (phase: Shape, slot: number) => slot > 0 && (phase !== 'base' || baseEditable);
  // ketuk pemain = pilih (role muncul di bawah lapangan), ketuk tempat kosong = pindah, ketuk pemain lain sesudah "Tukar posisi" = bertukar
  function tap(phase: Shape, pos: string) {
    const f = forms[phase];
    const there = f.indexOf(pos);
    const slot = pick?.phase === phase ? pick.slot : -1;
    if (there >= 0 && !(swap && slot >= 0 && there > 0)) { setPick(there === slot ? null : { phase, slot: there }); return; }
    if (slot < 0 || !movable(phase, slot)) return;
    const next = [...f];
    if (there >= 0) next[there] = f[slot]!;
    next[slot] = pos;
    change(phase, next);
  }
  const shortOf = (f: string[]) => f.map((p, i) => roleOptions(p).find((r) => r.id === roles?.[i])?.short ?? '');
  function chooser() {
    if (!pick) return null;
    const { phase, slot: i } = pick;
    const options = roleOptions(main[i]!);
    const lost = roles && !options.some((r) => r.id === roles[i]);
    return (
      <div ref={sheet} className="fixed inset-x-0 bottom-0 z-40 border-t border-amber-500/60 bg-slate-950 px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]" role="dialog" aria-label={`Role ${names[i]}`}>
        <div className="mx-auto max-w-md">
          <div className="flex items-center gap-2">
            <p className="min-w-0 flex-1 truncate text-sm font-semibold text-slate-100">{names[i]} · {positionLabel(main[i]!)}</p>
            {movable(phase, i) && <button type="button" aria-pressed={swap} onClick={() => setSwap(!swap)} className={`min-h-10 rounded-lg px-3 text-xs ${swap ? 'bg-amber-600 text-white' : 'bg-slate-800 text-slate-100'}`}>Tukar posisi</button>}
            <button type="button" onClick={() => setPick(null)} className="min-h-10 rounded-lg bg-slate-800 px-3 text-xs text-slate-100">Tutup</button>
          </div>
          {roles ? (
            <div className="mt-2 flex flex-wrap gap-1.5">
              {options.map((r) => (
                <button key={r.id} type="button" aria-pressed={r.id === roles[i]} onClick={() => { setRoleDraft((d) => ({ ...d, [i]: r.id })); setPick(null); setMsg(null); }} className={`min-h-10 rounded-lg border px-2 text-xs ${r.id === roles[i] ? 'border-emerald-500 bg-emerald-700 text-white' : 'border-slate-700 bg-slate-800 text-slate-100'}`}>
                  {r.name}{r.guess ? ' (?)' : ''}
                </button>
              ))}
            </div>
          ) : <p className="mt-1 text-xs text-slate-400">Role untuk taktik ini tidak ditemukan di save.</p>}
          <p className="mt-1.5 text-xs text-slate-400">{swap ? 'Ketuk pemain yang mau ditukar.' : lost ? 'Role lamanya tidak ada di posisi ini, jadi dipakai role bawaan game.' : movable(phase, i) ? 'Pindah: ketuk tempat kosong di lapangan.' : 'Posisi pemain ini tidak bisa dipindah.'}</p>
        </div>
      </div>
    );
  }
  function apply() {
    try {
      const old = rolesAt < 0 ? [] : readRoles(save, rolesAt);
      // pilihan role yang tidak lagi cocok (posisinya digeser sesudah dipilih) dibatalkan; game memberi role bawaan
      if (roles) writeRoles(save, rolesAt, main, roles.map((r, i) => (validRoles(main[i]!).includes(r) ? r : old[i]!)));
      if (SHAPES.some((k) => draft[k])) writeFormations(save, offset, forms, found?.offset ?? -1, rolesAt);
      setDraft({});
      setRoleDraft({});
      setSaved((n) => n + 1);
      onSaved();
      setMsg({ t: `Taktik disimpan. Unduh di bawah.${draft.base && rolesAt < 0 ? ' Role untuk taktik ini tidak ditemukan, jadi cek role di game.' : ''}`, k: 'ok' });
    } catch (e) {
      setMsg({ t: errText(e), k: 'err' });
    }
  }
  const dropped = main.map((p) => (/^AM[LR]$/.test(p) && !main.includes(p.replace('AM', 'M')) ? p.replace('AM', 'M') : p));
  const shapes = view === 'all' ? SHAPES : [view];
  const choose = (k: 0 | 1) => { setSide(k); setDraft({}); setRoleDraft({}); setPick(null); setMsg(null); };

  return (
    <div className="mt-3 rounded-lg border border-slate-800 p-3">
      <h4 className="text-xs font-semibold text-slate-400">Taktik: formasi dasar, menyerang, bertahan, dan role</h4>
      <p className="mt-1 text-xs text-amber-300">Percobaan: simpan dulu save aslinya. Menyerang dan bertahan butuh libgame v9 (di v8 pemain hilang dari layar Tactics saat bertanding); formasi dasar dan role tidak.</p>
      <p className="mt-1 text-xs text-slate-400">Klub dan timnas punya taktik sendiri. Atur dan simpan masing-masing.</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <Btn kind={side === 0 ? 'primary' : undefined} onClick={() => choose(0)}>Taktik klub</Btn>
        <Btn kind={side === 1 ? 'primary' : undefined} onClick={() => choose(1)}>Taktik timnas</Btn>
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {([['base', 'Formasi dasar'], ['attack', 'Menyerang'], ['defend', 'Bertahan'], ['all', 'Semua']] as const).map(([k, t]) => (
          <Btn key={k} kind={view === k ? 'primary' : undefined} onClick={() => { setView(k); setPick(null); }}>{t}</Btn>
        ))}
      </div>
      <div className={`mt-3 grid gap-4 ${view === 'all' ? 'md:grid-cols-3' : ''}`}>
        {shapes.map((k) => {
          const lines = linesOf(forms[k]);
          return (
            <div key={k}>
              <p className="mb-1 text-xs font-semibold text-slate-300">{TITLE[k]}{lineup ? ` · ${lines.length} garis relasi` : ''}</p>
              <div ref={pick?.phase === k ? field : undefined}><Pitch label={TITLE[k]} shown={forms[k]} ghost={k === 'base' ? null : main} lines={lines} names={names} roles={shortOf(forms[k])} pick={pick?.phase === k ? pick.slot : null} onTap={k === 'base' && !baseEditable && !roles ? null : (p) => tap(k, p)} /></div>
              {k === 'base' && <p className="mt-1 text-xs text-slate-500">Tampil di Tactics dan sebelum pertandingan. {baseEditable ? 'Pemain ikut pindah ke posisi barunya. Role yang tidak ada di posisi baru diganti game dengan role bawaan.' : 'Tidak bisa diubah di sini karena susunan 11 pemain tidak ditemukan.'}</p>}
              {k !== 'base' && (
                <div className="mt-2 flex flex-wrap gap-2">
                  {k === 'defend' && <Btn onClick={() => change('defend', dropped)} disabled={dropped.join() === main.join()}>Sayap turun ke tengah</Btn>}
                  <Btn onClick={() => change(k, [...main])}>Samakan dengan formasi dasar</Btn>
                </div>
              )}
            </div>
          );
        })}
      </div>
      {!lineup && <p className="mt-1 text-xs text-slate-400">Susunan 11 pemain tidak ditemukan, jadi garis relasi tidak digambar.</p>}
      <p className="mt-2 text-xs text-slate-400">Ketuk pemain untuk mengganti role atau memindah posisinya. Tulisan kuning = role, sama untuk formasi dasar, menyerang, dan bertahan. (?) = nama role belum pasti.</p>
      {view !== 'base' && <p className="mt-1 text-xs text-slate-500">Kuning = posisi di formasi dasar. Saat menyerang: supaya winger tetap melebar, taruh di ujung kiri/kanan baris paling depan; supaya inside forward masuk kotak penalti, taruh di sebelah kiri/kanan ST tengah. Role pemain tetap (misalnya DLP atau IF) selama role itu ada di posisi barunya; kalau tidak, dipakai role bawaan.</p>}
      <div className="mt-2 flex flex-wrap gap-2">
        <Btn onClick={() => { setDraft({}); setRoleDraft({}); setPick(null); setMsg(null); }} disabled={!dirty}>Batalkan</Btn>
        <Btn kind="primary" onClick={apply} disabled={!dirty || SHAPES.some((k) => formationError(forms[k]) !== null)}>Simpan taktik</Btn>
      </div>
      <Msg text={msg?.t ?? null} kind={msg?.k} />
      {chooser()}
    </div>
  );
}
