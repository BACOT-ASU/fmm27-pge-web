import { useEffect, useMemo, useState } from 'react';
import { dayYearToIso, PLAYER_ATTRS, PLAYER_POSITIONS, PLAYER_SIGNED_ATTRS, readPlayer, writePlayer } from '../../core/formats/people/fixedRecords';
import { PERSONALITY, withPerson } from '../../core/formats/people/peopleDat';
import { bondAll, CHEMISTRY_MAX, clubMembers, findChemistry, INFLUENCE_PERSONALITY, maxInfluence, parseSaveFms, readChemistry, savePersonName, savePlayerRecord, setChemistry, syncInfluence, writeSavePerson, writeSavePlayerRecord, type SaveFms } from '../../core/formats/save/saveFms';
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
  const [chem, setChem] = useState(-1);
  const [msg, setMsg] = useState<string | null>(null);
  const [withReserves, setWithReserves] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const bytes = (await file.source.read(0, file.size)).slice();
        await new Promise((r) => setTimeout(r, 20));
        const s = parseSaveFms(bytes);
        if (!alive) return;
        setSave(s);
        setChem(findChemistry(s));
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
  const mates = mgr && club !== null ? save.people.flatMap((r, i) => (r.playerIndex >= 0 && r.clubIndex === save.people[save.userManager]!.clubIndex ? [i] : [])) : [];
  const everyone = [...new Set([...mates, ...clubMembers(save, chem).keys()])];
  const team = withReserves ? everyone : mates;
  const total = (team.length * (team.length - 1)) / 2;
  const inTeam = new Set(team);
  const linked = chem < 0 ? 0 : readChemistry(save, chem).filter((p) => p.value >= CHEMISTRY_MAX && inTeam.has(p.a) && inTeam.has(p.b)).length;
  function done(text: string) {
    setEdits((n) => n + 1);
    setMsg(text);
  }
  function linkTeam() {
    done(`${bondAll(save!, chem, team)} relasi disambungkan (nilai ${CHEMISTRY_MAX}).`);
  }
  function influenceTeam() {
    team.forEach((i) => maxInfluence(save!, chem, i));
    done(`${team.length} pemain: Professionalism, Work Rate, Determination, Loyalty jadi 20.`);
  }
  function setPieceTeam() {
    team.forEach((i) => writeSavePlayerRecord(save!, i, writePlayer(savePlayerRecord(save!, i)!, { attrs: { penalties: 20, set_pieces: 20 } })));
    done(`${team.length} pemain: penalties dan set_pieces jadi 20.`);
  }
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
          {mates.length > 1 && (
            <div className="mt-3 rounded-lg border border-slate-800 p-3">
              <h4 className="text-xs font-semibold text-slate-400">Satu klub sekaligus ({team.length} pemain)</h4>
              {everyone.length > mates.length && (
                <label className="mt-2 flex min-h-10 items-center gap-2 text-sm">
                  <input type="checkbox" checked={withReserves} onChange={(e) => setWithReserves(e.target.checked)} />
                  Sertakan tim reserve/youth (+{everyone.length - mates.length} pemain)
                </label>
              )}
              <p className="my-2 text-xs text-slate-500">Relasi bagus: {linked} dari {total}. Untuk mengatur satu per satu, buka pemainnya.</p>
              <div className="flex flex-wrap gap-2">
                <Btn kind="primary" onClick={linkTeam} disabled={chem < 0}>Sambungkan semua relasi</Btn>
                <Btn onClick={influenceTeam}>Penuhi pengaruh ke tim</Btn>
                <Btn onClick={setPieceTeam}>Penalti & free kick jadi 20</Btn>
              </div>
              {chem < 0 && <p className="mt-2 text-xs text-amber-300">Tabel hubungan pemain tidak ditemukan di save ini.</p>}
              <Msg text={msg} kind="ok" />
            </div>
          )}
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
        <SavePlayerEditor save={save} index={open} chem={chem} mates={everyone.includes(open) ? team.filter((m) => m !== open) : []} onBack={() => setOpen(null)} onSaved={() => setEdits((n) => n + 1)} />
      )}
      <div className="mt-4 space-y-2 border-t border-slate-800 pt-3">
        <p className={`text-sm ${edits ? 'text-amber-300' : 'text-slate-500'}`}>{edits ? `${edits} perubahan (belum diunduh)` : 'Belum ada perubahan'}</p>
        <Btn kind="primary" full disabled={!edits} onClick={() => void download()}>Unduh save hasil edit (.fms)</Btn>
        <p className="text-xs text-slate-500">
          Cara pakai di game: cadangkan save asli → hapus save lain di game → impor save hasil unduhan → muat karier
          (cara ini sudah diuji: Pace berubah di game).
        </p>
      </div>
    </Card>
  );
}

function SavePlayerEditor({ save, index, chem, mates, onBack, onSaved }: { save: SaveFms; index: number; chem: number; mates: number[]; onBack: () => void; onSaved: () => void }) {
  const r = save.people[index]!;
  const pv = readPlayer(savePlayerRecord(save, index)!);
  const bonds = () => {
    const out: Record<number, string> = {};
    if (chem < 0 || !mates.length) return out;
    for (const m of mates) out[m] = '';
    for (const p of readChemistry(save, chem)) {
      const other = p.a === index ? p.b : p.b === index ? p.a : -1;
      if (other in out) out[other] = String(p.value);
    }
    return out;
  };
  const [f, setF] = useState(() => ({
    bonds: bonds(),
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
      const before = bonds();
      const changed = Object.entries(f.bonds).filter(([m, v]) => v.trim() !== '' && v !== before[Number(m)]).map(([m, v]) => ({ a: index, b: Number(m), value: num(v) }));
      if (changed.length) setChemistry(save, chem, changed);
      syncInfluence(save, chem, index);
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
      <h5 className="mt-2 text-xs font-semibold text-slate-400">Pengaruh ke tim (Influence on squad, 1–20; 16 ke atas = berpengaruh baik)</h5>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {Object.entries(INFLUENCE_PERSONALITY).map(([k, j]) => (
          <NumField key={k} label={`Pengaruh ${k}`} value={f.personality[j] ?? ''} onChange={(v) => setF({ ...f, personality: f.personality.map((x, qq) => (qq === j ? v : x)) })} />
        ))}
        <NumField label="Pengaruh work_rate" value={f.attrs.work_rate ?? ''} onChange={(v) => setF({ ...f, attrs: { ...f.attrs, work_rate: v } })} />
      </div>
      <h5 className="mt-3 text-xs font-semibold text-slate-400">Bola mati (1–20). Penalti: bintang di game ≈ nilai / 4. Free kick & sudut: kemungkinan memakai set_pieces.</h5>
      <div className="grid grid-cols-2 gap-2">
        <NumField label="Penalti" value={f.attrs.penalties ?? ''} onChange={(v) => setF({ ...f, attrs: { ...f.attrs, penalties: v } })} />
        <NumField label="Free kick / set piece" value={f.attrs.set_pieces ?? ''} onChange={(v) => setF({ ...f, attrs: { ...f.attrs, set_pieces: v } })} />
      </div>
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
      {Object.keys(f.bonds).length > 0 && (
        <>
          <h5 className="mt-3 text-xs font-semibold text-slate-400">Hubungan di lapangan (0–100; sekitar 40 garis kuning, 83 ke atas hijau; kosong = belum ada)</h5>
          <div className="my-2"><Btn onClick={() => setF({ ...f, bonds: Object.fromEntries(mates.map((m) => [m, String(CHEMISTRY_MAX)])) })}>Isi semua relasi pemain ini {CHEMISTRY_MAX}</Btn></div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {mates.map((m) => (
              <NumField key={m} label={savePersonName(save, m)} value={f.bonds[m] ?? ''} onChange={(v) => setF({ ...f, bonds: { ...f.bonds, [m]: v } })} />
            ))}
          </div>
        </>
      )}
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
