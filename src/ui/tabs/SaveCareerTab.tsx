import { useEffect, useMemo, useState } from 'react';
import { dayYearToIso, PLAYER_ATTRS, PLAYER_POSITIONS, PLAYER_SIGNED_ATTRS, readPlayer, writePlayer } from '../../core/formats/people/fixedRecords';
import { PERSONALITY, withPerson } from '../../core/formats/people/peopleDat';
import { parseSaveFms, savePersonName, savePlayerRecord, writeSavePerson, writeSavePlayerRecord, type SaveFms } from '../../core/formats/save/saveFms';
import type { PickedFile } from '../../platform/types';
import { webFileIO } from '../../platform/web/webFileIO';
import { Btn, Card, errText, Msg, NumField, TextField } from '../common';

/**
 * Tab "Save karier": baca file save .fms, daftar pemain klub, edit atribut, unduh save baru.
 * Format: research/format_specs/save_fms.md. Edit menimpa byte di tempat (ukuran file sama). Staf/pelatih & title: belum.
 */
export function SaveCareerTab({ file }: { file: PickedFile }) {
  const [save, setSave] = useState<SaveFms | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [edits, setEdits] = useState(0);
  const [open, setOpen] = useState<number | null>(null);
  const [club, setClub] = useState<number | null>(null);
  const [q, setQ] = useState('');

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const bytes = (await file.source.read(0, file.size)).slice();
        await new Promise((r) => setTimeout(r, 20));
        const s = parseSaveFms(bytes);
        if (!alive) return;
        setSave(s);
        setClub(s.userManager >= 0 ? s.people[s.userManager]!.clubIndex : null);
      } catch (e) {
        if (alive) setErr(errText(e));
      }
    })();
    return () => { alive = false; };
  }, [file]);

  const list = useMemo(() => {
    if (!save) return [];
    const ql = q.trim().toLowerCase();
    const out: { i: number; name: string; no: number; pos: string; ca: number; born: number }[] = [];
    save.people.forEach((r, i) => {
      if (r.playerIndex < 0) return;
      if (ql ? false : r.clubIndex !== club) return;
      const name = savePersonName(save, i);
      if (ql && !name.toLowerCase().includes(ql)) return;
      const p = readPlayer(savePlayerRecord(save, i)!);
      const best = p.positions.indexOf(Math.max(...p.positions));
      out.push({ i, name, no: p.squadNumber, pos: PLAYER_POSITIONS[best] ?? '', ca: p.ca, born: r.dobYear });
    });
    return ql ? out.slice(0, 100) : out.sort((a, b) => a.no - b.no);
    // edits: daftar dihitung ulang sesudah edit
  }, [save, club, q, edits]); // eslint-disable-line react-hooks/exhaustive-deps

  if (err) return <Card title="Save karier"><Msg text={err} kind="err" /></Card>;
  if (!save) return <Card title="Save karier"><p className="text-sm text-slate-400">Membaca save… (beberapa detik)</p></Card>;

  const mgr = save.userManager >= 0 ? savePersonName(save, save.userManager) : null;
  async function download() {
    const name = file.name.toLowerCase().endsWith('.fms') ? file.name : `${file.name}.fms`;
    await webFileIO.saveFile(name, [save!.bytes]);
  }

  return (
    <Card title="Save karier">
      <p className="text-xs text-slate-400">
        {save.people.length.toLocaleString('id-ID')} orang · {save.playerOffsets.length.toLocaleString('id-ID')} pemain{mgr ? ` · manajer: ${mgr}` : ''}
      </p>
      {open === null ? (
        <>
          <div className="mt-2">
            <TextField label="Cari pemain (semua klub)" value={q} onChange={setQ} placeholder="mis. Zamorano" />
          </div>
          {!q && <h4 className="mt-3 text-xs font-semibold text-slate-400">Pemain klubmu ({list.length})</h4>}
          <ul className="mt-1">
            {list.map((x) => (
              <li key={x.i}>
                <button type="button" onClick={() => setOpen(x.i)} className="flex min-h-10 w-full items-center justify-between gap-2 rounded px-2 text-left text-sm hover:bg-slate-800">
                  <span>{x.no ? `${x.no}. ` : ''}{x.name}</span>
                  <span className="text-xs text-slate-500">{x.pos} · lahir {x.born} · CA {x.ca}</span>
                </button>
              </li>
            ))}
          </ul>
          {club === null && !q && <p className="text-xs text-amber-300">Manajer pengguna tidak ditemukan; pakai pencarian.</p>}
        </>
      ) : (
        <SavePlayerEditor save={save} index={open} onBack={() => setOpen(null)} onSaved={() => setEdits((n) => n + 1)} />
      )}
      <div className="mt-4 space-y-2 border-t border-slate-800 pt-3">
        <p className={`text-sm ${edits ? 'text-amber-300' : 'text-slate-500'}`}>{edits ? `${edits} pemain diubah (belum diunduh)` : 'Belum ada perubahan'}</p>
        <Btn kind="primary" full disabled={!edits} onClick={() => void download()}>Unduh save hasil edit (.fms)</Btn>
        <p className="text-xs text-slate-500">
          Cara pakai di game: cadangkan save asli → hapus save lain di game → impor save hasil unduhan → muat karier
          (cara ini sudah diuji: Pace berubah di game).
        </p>
      </div>
    </Card>
  );
}

function SavePlayerEditor({ save, index, onBack, onSaved }: { save: SaveFms; index: number; onBack: () => void; onSaved: () => void }) {
  const r = save.people[index]!;
  const pv = readPlayer(savePlayerRecord(save, index)!);
  const [f, setF] = useState(() => ({
    ca: String(pv.ca), pa: String(pv.pa),
    attrs: Object.fromEntries(PLAYER_ATTRS.map((k) => [k, String(pv.attrs[k])])) as Record<string, string>,
    positions: pv.positions.map(String),
    leftFoot: String(pv.leftFoot), rightFoot: String(pv.rightFoot), height: String(pv.height), weight: String(pv.weight),
    squadNumber: String(pv.squadNumber),
    personality: r.personality.map(String),
  }));
  const [msg, setMsg] = useState<{ t: string; k: 'ok' | 'err' } | null>(null);
  const num = (s: string) => {
    const n = Number(s);
    if (!Number.isFinite(n) || s.trim() === '') throw new Error(`Angka tidak valid: "${s}"`);
    return Math.round(n);
  };

  function apply() {
    try {
      // Hanya kolom yang diubah yang ditulis: byte lain di save tetap persis sama.
      const cur = readPlayer(savePlayerRecord(save, index)!);
      const patch: Parameters<typeof writePlayer>[1] = {};
      const attrs: Record<string, number> = {};
      for (const k of PLAYER_ATTRS) if (num(f.attrs[k]!) !== cur.attrs[k]) attrs[k] = num(f.attrs[k]!);
      if (Object.keys(attrs).length) patch.attrs = attrs;
      const pos = f.positions.map(num);
      if (pos.some((v, k) => v !== cur.positions[k])) patch.positions = pos;
      for (const k of ['ca', 'pa', 'leftFoot', 'rightFoot', 'height', 'weight', 'squadNumber'] as const) {
        if (num(f[k]) !== cur[k]) patch[k] = num(f[k]);
      }
      writeSavePlayerRecord(save, index, writePlayer(savePlayerRecord(save, index)!, patch));
      const pers = f.personality.map(num);
      if (pers.some((v, k) => v !== save.people[index]!.personality[k])) writeSavePerson(save, index, withPerson(save.people[index]!, { personality: pers }));
      onSaved();
      setMsg({ t: 'Diterapkan ke save. Unduh di bawah.', k: 'ok' });
    } catch (e) {
      setMsg({ t: errText(e), k: 'err' });
    }
  }

  const grid = 'grid grid-cols-2 gap-2 sm:grid-cols-3';
  return (
    <div className="mt-2 rounded-lg border border-emerald-800 p-3">
      <div className="flex items-center justify-between gap-2">
        <Btn onClick={onBack}>← Kembali</Btn>
        <span className="text-xs text-slate-500">UID {r.uid >>> 0} · lahir {dayYearToIso(r.dobDay, r.dobYear)}</span>
      </div>
      <h4 className="mt-3 text-sm font-semibold">{savePersonName(save, index)}</h4>
      <div className={`mt-2 ${grid}`}>
        <NumField label="CA (1–200)" value={f.ca} onChange={(v) => setF({ ...f, ca: v })} />
        <NumField label="PA (1–200)" value={f.pa} onChange={(v) => setF({ ...f, pa: v })} />
        <NumField label="Kaki kiri (1–20)" value={f.leftFoot} onChange={(v) => setF({ ...f, leftFoot: v })} />
        <NumField label="Kaki kanan (1–20)" value={f.rightFoot} onChange={(v) => setF({ ...f, rightFoot: v })} />
        <NumField label="Tinggi (cm)" value={f.height} onChange={(v) => setF({ ...f, height: v })} />
        <NumField label="Berat (kg)" value={f.weight} onChange={(v) => setF({ ...f, weight: v })} />
        <NumField label="Nomor punggung" value={f.squadNumber} onChange={(v) => setF({ ...f, squadNumber: v })} />
      </div>
      <h5 className="mt-3 text-xs font-semibold text-slate-400">Atribut. Tanpa tanda = 1–20 (tampil apa adanya di game, termasuk injury_proneness). Bertanda * = −100..100; di game tampil ≈ dasar pemain + nilai/10.</h5>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {PLAYER_ATTRS.map((k) => (
          <NumField key={k} label={`${k}${PLAYER_SIGNED_ATTRS.has(k) ? ' *' : ''}`} value={f.attrs[k] ?? ''} onChange={(v) => setF({ ...f, attrs: { ...f.attrs, [k]: v } })} />
        ))}
      </div>
      <h5 className="mt-3 text-xs font-semibold text-slate-400">Posisi (1–20)</h5>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {PLAYER_POSITIONS.map((pos, k) => (
          <NumField key={pos} label={pos} value={f.positions[k] ?? ''} onChange={(v) => setF({ ...f, positions: f.positions.map((x, j) => (j === k ? v : x)) })} />
        ))}
      </div>
      <h5 className="mt-3 text-xs font-semibold text-slate-400">Kepribadian (1–20)</h5>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {PERSONALITY.map((k, j) => (
          <NumField key={k} label={k} value={f.personality[j] ?? ''} onChange={(v) => setF({ ...f, personality: f.personality.map((x, qq) => (qq === j ? v : x)) })} />
        ))}
      </div>
      <div className="mt-3 flex gap-2">
        <Btn kind="primary" onClick={apply}>Terapkan</Btn>
        <Btn onClick={onBack}>Kembali</Btn>
      </div>
      <Msg text={msg?.t ?? null} kind={msg?.k} />
    </div>
  );
}
