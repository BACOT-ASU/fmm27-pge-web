import { useMemo, useState } from 'react';
import { readChemistry, savePersonName, type SaveFms } from '../../core/formats/save/saveFms';
import { canLink, findLineup, findUserTactics, formationError, LINE_ORDER, readTactic, SIDE_ORDER, writeSecondFormation } from '../../core/formats/save/tactics';
import { Btn, errText, Msg } from '../common';

type View = 'in' | 'out' | 'both';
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

/** Formasi dengan bola / tanpa bola dari taktik di save, dengan garis relasi yang mengikuti posisi. */
export function FormationPanel({ save, chem, club, national, onSaved }: { save: SaveFms; chem: number; club: number[]; national: number[]; onSaved: () => void }) {
  const [side, setSide] = useState<0 | 1>(0);
  const [view, setView] = useState<View>('in');
  const [draft, setDraft] = useState<string[] | null>(null);
  const [pick, setPick] = useState<number | null>(null);
  const [msg, setMsg] = useState<{ t: string; k: 'ok' | 'err' } | null>(null);
  // isi save diubah di tempat; edit lain bisa menggesernya, jadi pencarian diulang kalau ukurannya berubah
  const size = save.bytes.length;
  const tactics = useMemo(() => findUserTactics(save), [save, size]); // eslint-disable-line react-hooks/exhaustive-deps
  const squadKey = (side ? national : club).join();
  const mainKey = tactics[side]?.main.join() ?? '';
  const lineup = useMemo(
    () => (mainKey ? findLineup(save, squadKey.split(',').map(Number), mainKey.split(',')) : null),
    [save, size, squadKey, mainKey], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const offset = tactics[side]?.offset ?? -1;
  const tactic = readTactic(save.bytes, offset);
  const main = tactic?.main;
  if (!tactic || !main) return <p className="mt-2 text-xs text-amber-300">Taktikmu tidak ditemukan di save ini.</p>;

  const out = draft ?? tactic.second;
  const shown = view === 'out' ? out : main;
  const surname = (i: number) => (!lineup ? main[i]! : lineup[i]! < 0 ? '(kosong)' : (savePersonName(save, lineup[i]!).split(' ').pop() ?? ''));
  const slotOf = new Map(lineup?.map((p, i) => [p, i]) ?? []);
  const pairs = chem < 0 ? [] : readChemistry(save, chem).filter((p) => p.value >= YELLOW && slotOf.has(p.a) && slotOf.has(p.b));
  const linesOf = (f: string[]) => pairs.flatMap((p) => {
    const a = f[slotOf.get(p.a)!]!;
    const b = f[slotOf.get(p.b)!]!;
    return canLink(a, b, f) ? [{ a, b, value: p.value }] : [];
  });
  const change = (f: string[]) => { setDraft(f); setPick(null); setMsg(null); };
  function tap(pos: string) {
    if (view !== 'out') return;
    const there = out.indexOf(pos);
    if (pick === null) { if (there > 0) setPick(there); return; }
    const next = [...out];
    if (there > 0) next[there] = out[pick]!;
    next[pick] = pos;
    change(next);
  }
  function apply() {
    try {
      writeSecondFormation(save, offset, out);
      setDraft(null);
      onSaved();
      setMsg({ t: 'Formasi tanpa bola disimpan. Unduh di bawah.', k: 'ok' });
    } catch (e) {
      setMsg({ t: errText(e), k: 'err' });
    }
  }
  const dropped = main.map((p) => (/^AM[LR]$/.test(p) && !main.includes(p.replace('AM', 'M')) ? p.replace('AM', 'M') : p));
  const lines = linesOf(shown);
  const choose = (k: 0 | 1) => { setSide(k); setDraft(null); setPick(null); setMsg(null); };

  return (
    <div className="mt-3 rounded-lg border border-slate-800 p-3">
      <h4 className="text-xs font-semibold text-slate-400">Formasi dengan bola / tanpa bola</h4>
      <p className="mt-1 text-xs text-amber-300">Percobaan: formasi tanpa bola hanya dipakai game yang memasang libgame v6. Belum diuji di pertandingan.</p>
      <div className="mt-2 flex flex-wrap gap-2">
        <Btn kind={side === 0 ? 'primary' : undefined} onClick={() => choose(0)}>Taktik klub</Btn>
        <Btn kind={side === 1 ? 'primary' : undefined} onClick={() => choose(1)}>Taktik timnas</Btn>
      </div>
      <div className="mt-2 flex flex-wrap gap-2">
        {([['in', 'Dengan bola'], ['out', 'Tanpa bola'], ['both', 'Keduanya']] as const).map(([k, t]) => (
          <Btn key={k} kind={view === k ? 'primary' : undefined} onClick={() => { setView(k); setPick(null); }}>{t}</Btn>
        ))}
      </div>
      <svg viewBox="0 0 100 126" className="mt-3 w-full max-w-md rounded-lg bg-emerald-950" role="group" aria-label="Lapangan">
        <g stroke="#ffffff30" strokeWidth="0.4" fill="none">
          <rect x="2" y="2" width="96" height="122" /><path d="M2 63H98" /><circle cx="50" cy="63" r="11" /><rect x="28" y="106" width="44" height="18" /><rect x="28" y="2" width="44" height="14" />
        </g>
        {view === 'both'
          ? main.map((p, i) => {
            const [x1, y1] = xy(p);
            const [x2, y2] = xy(out[i]!);
            return p === out[i] ? null : <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke="#fbbf24" strokeWidth="0.8" strokeDasharray="2 1.5" />;
          })
          : lines.map((l) => {
            const [x1, y1] = xy(l.a);
            const [x2, y2] = xy(l.b);
            return <line key={l.a + l.b} data-link={`${l.a}-${l.b}`} x1={x1} y1={y1} x2={x2} y2={y2} stroke={l.value >= GREEN ? '#4ade80' : '#facc15'} strokeWidth="1" />;
          })}
        {view === 'out' && SPOTS.filter((p) => !out.includes(p)).map((p) => {
          const [x, y] = xy(p);
          return <circle key={p} role="button" aria-label={p} cx={x} cy={y} r="6" fill={pick === null ? '#ffffff08' : '#ffffff22'} stroke="#ffffff55" strokeWidth="0.3" onClick={() => tap(p)} />;
        })}
        {view === 'both' && main.map((p, i) => {
          const [x, y] = xy(out[i]!);
          return p === out[i] ? null : <circle key={i} cx={x} cy={y} r="4.5" fill="none" stroke="#fbbf24" strokeWidth="0.8" />;
        })}
        {shown.map((p, i) => {
          const [x, y] = xy(p);
          return (
            <g key={i} role="button" aria-label={`${surname(i)} ${p}`} onClick={() => tap(p)}>
              <circle cx={x} cy={y} r="5.5" fill={pick === i ? '#f59e0b' : view === 'out' && p !== main[i] ? '#b45309' : '#0f766e'} stroke="#fff" strokeWidth="0.4" />
              <text x={x} y={y + 1.1} textAnchor="middle" fontSize="3" fill="#fff">{p}</text>
              <text x={x} y={y + 8.8} textAnchor="middle" fontSize="3" fill="#fff">{surname(i)}</text>
            </g>
          );
        })}
      </svg>
      <p className="mt-2 text-xs text-slate-400">
        {view === 'both' ? 'Panah putus-putus kuning = perpindahan saat kehilangan bola.' : lineup ? `Garis relasi: ${lines.length}. Garis ikut posisi di tampilan ini.` : 'Susunan 11 pemain tidak ditemukan, jadi garis relasi tidak digambar.'}
      </p>
      {view === 'in' && <p className="mt-1 text-xs text-slate-500">Formasi dengan bola diatur di game. Kalau posisi pemain digeser di game, posisi tanpa bolanya ikut kembali sama.</p>}
      {view === 'out' && (
        <>
          <p className="mt-1 text-xs text-slate-500">{pick === null ? 'Ketuk pemain, lalu ketuk tempat barunya. Ketuk pemain lain untuk bertukar.' : `${surname(pick)} dipilih. Ketuk tempat barunya.`}</p>
          <div className="mt-2 flex flex-wrap gap-2">
            <Btn onClick={() => change(dropped)} disabled={dropped.join() === main.join()}>Sayap turun ke tengah</Btn>
            <Btn onClick={() => change([...main])}>Samakan dengan formasi utama</Btn>
            <Btn kind="primary" onClick={apply} disabled={!draft || formationError(out) !== null}>Simpan formasi tanpa bola</Btn>
          </div>
        </>
      )}
      <Msg text={msg?.t ?? null} kind={msg?.k} />
    </div>
  );
}
