import { useEffect, useMemo, useState } from 'react';
import { gameAge, rawForShown, shownAttr, type AttrContext } from '../../core/formats/save/shownAttr';
import { ARROWS, moraleArrow, stepMorale, stepStars, stepToArrow } from '../../core/formats/save/arrows';
import { ArrowIcon, BondLine, Dot, scoreColor, Stars } from '../icons';
import { dayYearToIso, PLAYER_ATTRS, PLAYER_POSITIONS, PLAYER_SIGNED_ATTRS, readPlayer, writePlayer } from '../../core/formats/people/fixedRecords';
import { PERSONALITY, withPerson } from '../../core/formats/people/peopleDat';
import { bondAll, CHEMISTRY_MAX, clubMembers, findChemistry, findMorale, addLikes, calmPlayers, findNationalSquads, findStatus, INFLUENCE_PERSONALITY, INFLUENCE_ROWS, influenceArrow, influenceValues, maxInfluence, MORALE_MAX, orderPair, parseSaveFms, readChemistry, readMood, readMorale, savePersonName, savePlayerRecord, setChemistry, syncInfluence, writeMorale, ageOn, readGameDate, writeSaveBirthday, writeSavePerson, writeSavePlayerRecord, type SaveFms } from '../../core/formats/save/saveFms';
import type { PickedFile } from '../../platform/types';
import { webFileIO } from '../../platform/web/webFileIO';
import { FormationPanel } from './FormationPanel';
import { StaffTraitsPanel } from './StaffTraitsPanel';
import { Btn, Card, errText, Msg, NumField, TextField, StepField, Stepper } from '../common';

/**
 * Tab "Save karier": baca file save .fms, daftar pemain klub, edit atribut, unduh save baru.
 * Format: research/format_specs/save_fms.md. Edit menimpa byte di tempat (ukuran file sama). Staf: hanya trait yang bisa diajarkan. Title: belum.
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
  const [morale, setMorale] = useState<number[] | null>(null);
  const [moraleValue, setMoraleValue] = useState(String(MORALE_MAX));
  const [formation, setFormation] = useState(false);
  const [squads, setSquads] = useState<number[][]>([]);
  /** Kelompok yang diedit sekaligus: klub utama, klub + reserve, atau skuad timnas ke-n. */
  const [group, setGroup] = useState<'club' | 'all' | number>('club');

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
        setMorale(findMorale(s));
        setSquads(findNationalSquads(s, ownNation(s)));
        setClub(s.userManager >= 0 ? s.people[s.userManager]!.clubIndex : null);
      } catch (e) {
        if (alive) setErr(errText(e));
      }
    })();
    return () => { alive = false; };
  }, [file]);

  const today = save ? readGameDate(save.bytes) : null;
  const list = useMemo(() => {
    if (!save) return [];
    const ql = q.trim().toLowerCase();
    const picked = typeof group === 'number' && club === save.people[save.userManager]?.clubIndex ? new Set(squads[group]) : null;
    const out: { i: number; name: string; no: number; pos: string; ca: number; mor: number | null }[] = [];
    save.people.forEach((r, i) => {
      if (r.playerIndex < 0) return;
      if (!ql && (picked ? !picked.has(i) : r.clubIndex !== club)) return;
      const name = savePersonName(save, i);
      if (ql && !name.toLowerCase().includes(ql)) return;
      const p = readPlayer(savePlayerRecord(save, i)!);
      const best = p.positions.indexOf(Math.max(...p.positions));
      out.push({ i, name, no: p.squadNumber, pos: PLAYER_POSITIONS[best] ?? '', ca: p.ca, mor: readMorale(save, morale, i) });
    });
    return ql ? out.slice(0, 100) : out.sort((a, b) => a.no - b.no);
    // edits: daftar dihitung ulang sesudah edit
  }, [save, club, q, edits, morale, group, squads]); // eslint-disable-line react-hooks/exhaustive-deps

  if (err) return <Card title="Save karier"><Msg text={err} kind="err" /></Card>;
  if (!save) return <Card title="Save karier"><p className="text-sm text-slate-400">Membaca save… (beberapa detik)</p></Card>;

  const mgr = save.userManager >= 0 ? savePersonName(save, save.userManager) : null;
  const ownClub = save.userManager >= 0 ? save.people[save.userManager]!.clubIndex : null;
  const isOwn = club === ownClub;
  const playersOf = (c: number | null) => (c === null || c < 0 ? [] : save.people.flatMap((r, i) => (r.playerIndex >= 0 && r.clubIndex === c ? [i] : [])));
  const mates = playersOf(ownClub);
  const everyone = [...new Set([...mates, ...clubMembers(save, chem).keys()])];
  const national = typeof group === 'number' ? (squads[group] ?? []) : null;
  const ownTeam = national ?? (group === 'all' ? everyone : mates);
  const isClub = isOwn && !national;
  const team = isOwn ? ownTeam : playersOf(club);
  const total = (team.length * (team.length - 1)) / 2;
  const inTeam = new Set(team);
  const linked = chem < 0 ? 0 : readChemistry(save, chem).filter((p) => p.value >= CHEMISTRY_MAX && inTeam.has(p.a) && inTeam.has(p.b)).length;
  /** Teman yang relasinya bisa diedit: seklub dan/atau setimnas. */
  function matesOf(i: number): number[] {
    const out = new Set(ownTeam.includes(i) ? ownTeam : []);
    if (mates.includes(i)) mates.forEach((m) => out.add(m));
    squads.filter((x) => x.includes(i)).forEach((x) => x.forEach((m) => out.add(m)));
    out.delete(i);
    return [...out];
  }
  function done(text: string) {
    setEdits((n) => n + 1);
    setMsg(text);
  }
  function linkTeam() {
    done(`${bondAll(save!, chem, team)} relasi disambungkan (nilai ${CHEMISTRY_MAX}).`);
  }
  /** Panah pengaruh setinggi mungkin. Isi save bisa bergeser → offset tabel lain ikut digeser. */
  function influence(targets: number[]) {
    maxInfluence(save!, chem, targets);
    moved(0);
  }
  /** Keluhan, tekanan, dan rasa tidak suka hilang; pemain juga menyukai manajer. */
  function calm(targets: number[]) {
    calmPlayers(save!, findStatus(save!), targets);
    moved(addLikes(save!, targets.map((i) => [i, save!.userManager] as [number, number]).filter(([, m]) => m >= 0 && isOwn)));
  }
  function calmTeam() {
    try {
      calm(team);
      setMsg(`${team.length} pemain: semua keluhan dihapus, puas 100, tahan tekanan 20${isOwn ? ', dan menyukai pelatih' : ''}.`);
    } catch (e) {
      setMsg(errText(e));
    }
  }
  function moved(shift: number) {
    if (chem >= 0) setChem(chem + shift);
    if (morale) setMorale(morale.map((o) => o + shift));
    setEdits((n) => n + 1);
  }
  function influenceTeam() {
    try {
      influence(team);
      setMsg(`${team.length} pemain: Professionalism, Work Rate, Determination, Loyalty jadi 20. Hierarki tetap.`);
    } catch (e) {
      setMsg(errText(e));
    }
  }
  function moraleTeam() {
    const v = Number(moraleValue);
    if (!Number.isInteger(v) || v < 1 || v > MORALE_MAX) return setMsg(`Morale harus 1–${MORALE_MAX}.`);
    team.forEach((i) => writeMorale(save!, morale, i, v));
    done(`${team.length} pemain: morale jadi ${v}.`);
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
          {!isOwn && (
            <div className="mt-3"><Btn onClick={() => { setClub(ownClub); setMsg(null); }}>← Kembali ke klubku</Btn></div>
          )}
          {team.length > 1 && !q && (
            <div className="mt-3 rounded-lg border border-slate-800 p-3">
              <h4 className="text-xs font-semibold text-slate-400">{!isOwn ? 'Klub lain' : national ? 'Timnas' : 'Klubmu'} sekaligus ({team.length} pemain)</h4>
              {isOwn && (
                <div className="mt-2 flex flex-wrap gap-2">
                  <Btn kind={group === 'club' ? 'primary' : undefined} onClick={() => setGroup('club')}>Klub ({mates.length})</Btn>
                  {everyone.length > mates.length && <Btn kind={group === 'all' ? 'primary' : undefined} onClick={() => setGroup('all')}>Klub + reserve/youth ({everyone.length})</Btn>}
                  {squads.map((q2, k) => (
                    <Btn key={k} kind={group === k ? 'primary' : undefined} onClick={() => setGroup(k)}>{k === 0 ? 'Timnas' : squads.length > 2 ? `Timnas muda ${k}` : 'Timnas muda'} ({q2.length})</Btn>
                  ))}
                </div>
              )}
              <div className="mt-2 flex items-end gap-2">
                <NumField label="Morale (1–20)" value={moraleValue} onChange={setMoraleValue} />
                <Btn kind="primary" onClick={moraleTeam} disabled={!morale}>Ubah morale semua</Btn>
              </div>
              {!morale && <p className="mt-2 text-xs text-amber-300">Tabel morale tidak ditemukan di save ini.</p>}
              {isOwn && <p className="my-2 text-xs text-slate-500">Relasi bagus: {linked} dari {total}. Untuk mengatur satu per satu, buka pemainnya.</p>}
              <div className="mt-2 flex flex-wrap gap-2">
                {isOwn && <Btn kind="primary" onClick={linkTeam} disabled={chem < 0}>Sambungkan semua relasi</Btn>}
                {isClub && group === 'club' && <Btn onClick={influenceTeam} disabled={chem < 0}>Penuhi pengaruh ke tim</Btn>}
                <Btn kind="primary" onClick={calmTeam}>Hapus keluhan & tekanan</Btn>
                <Btn onClick={setPieceTeam}>Penalti & free kick jadi 20</Btn>
              </div>
              {isOwn && chem < 0 && <p className="mt-2 text-xs text-amber-300">Tabel hubungan pemain tidak ditemukan di save ini.</p>}
              <Msg text={msg} kind="ok" />
            </div>
          )}
          {!q && isOwn && !formation && <div className="mt-3"><Btn onClick={() => setFormation(true)}>Buka formasi dasar / menyerang / bertahan</Btn></div>}
          {!q && isOwn && formation && <FormationPanel save={save} chem={chem} club={mates} national={squads[0] ?? []} onSaved={() => setEdits((n) => n + 1)} />}
          {!q && !national && club !== null && club >= 0 && <StaffTraitsPanel key={club} save={save} club={club} onSaved={() => setEdits((n) => n + 1)} />}
          {!q && <h4 className="mt-3 text-xs font-semibold text-slate-400">{!isOwn ? 'Pemain klub ini' : national ? 'Pemain timnas' : 'Pemain klubmu'} ({list.length})</h4>}
          <ul className="mt-1">
            {list.map((x) => (
              <li key={x.i}>
                <button type="button" onClick={() => setOpen(x.i)} className="flex min-h-10 w-full items-center justify-between gap-2 rounded px-2 text-left text-sm hover:bg-slate-800">
                  <span>{x.no ? `${x.no}. ` : ''}{x.name}</span>
                  <span className="flex shrink-0 items-center gap-1.5 whitespace-nowrap text-xs text-slate-500">{x.pos}{today ? ` · ${ageOn(dayYearToIso(save.people[x.i]!.dobDay, save.people[x.i]!.dobYear), today)} th` : ''} <Stars value={x.ca} max={200} size={11} />{x.mor !== null && <ArrowIcon arrow={moraleArrow(x.mor)} size={16} />}</span>
                </button>
              </li>
            ))}
          </ul>
          {club === null && !q && <p className="text-xs text-amber-300">Manajer pengguna tidak ditemukan; pakai pencarian.</p>}
        </>
      ) : (
        <SavePlayerEditor save={save} index={open} chem={chem} morale={morale} mates={matesOf(open)} onInfluence={mates.includes(open) && chem >= 0 ? () => influence([open]) : null} onCalm={() => calm([open])} onClub={() => { setClub(save.people[open]!.clubIndex); setQ(''); setMsg(null); setOpen(null); }} onBack={() => setOpen(null)} onSaved={() => setEdits((n) => n + 1)} />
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

/** Negara terbanyak di klub manajer pengguna = timnas yang ditampilkan. */
function ownNation(s: SaveFms): number {
  const club = s.people[s.userManager]?.clubIndex;
  const count = new Map<number, number>();
  for (const r of s.people) if (club !== undefined && r.playerIndex >= 0 && r.clubIndex === club) count.set(r.nation, (count.get(r.nation) ?? 0) + 1);
  return [...count].sort((a, b) => b[1] - a[1])[0]?.[0] ?? -1;
}

function SavePlayerEditor({ save, index, chem, morale, mates, onInfluence, onCalm, onClub, onBack, onSaved }: { save: SaveFms; index: number; chem: number; morale: number[] | null; mates: number[]; onInfluence: (() => void) | null; onCalm: () => void; onClub: () => void; onBack: () => void; onSaved: () => void }) {
  const r = save.people[index]!;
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
  const initial = () => { const pv = readPlayer(savePlayerRecord(save, index)!); return {
    bonds: bonds(),
    morale: String(readMorale(save, morale, index) ?? ''),
    dob: dayYearToIso(save.people[index]!.dobDay, save.people[index]!.dobYear),
    ca: String(pv.ca), pa: String(pv.pa),
    attrs: Object.fromEntries(PLAYER_ATTRS.map((k) => [k, String(pv.attrs[k])])) as Record<string, string>,
    shown: {} as Record<string, string>, // angka 1–20 yang diketik untuk atribut bertanda
    positions: pv.positions.map(String),
    leftFoot: String(pv.leftFoot), rightFoot: String(pv.rightFoot), height: String(pv.height), weight: String(pv.weight),
    squadNumber: String(pv.squadNumber),
    personality: save.people[index]!.personality.map(String),
  }; };
  const [f, setF] = useState(initial);
  const [msg, setMsg] = useState<{ t: string; k: 'ok' | 'err' } | null>(null);
  const num = (s: string) => {
    const n = Number(s);
    if (!Number.isFinite(n) || s.trim() === '') throw new Error(`Angka tidak valid: "${s}"`);
    return Math.round(n);
  };

  const context = (): AttrContext => {
    const rec = savePlayerRecord(save, index)!;
    const now = readGameDate(save.bytes);
    const at = (iso: string) => ({ year: Number(iso.slice(0, 4)), day: Math.round((Date.parse(iso) - Date.parse(`${iso.slice(0, 4)}-01-01`)) / 864e5) });
    const age = now && Number.isFinite(Date.parse(f.dob)) ? gameAge(at(now), at(f.dob)) : 27;
    return { ca: Number(f.ca), pa: Number(f.pa), age, index, positions: f.positions.map(Number), flags: rec[70]! | (rec[71]! << 8) };
  };

  function apply() {
    try {
      const ctx = context();
      const limited: string[] = [];
      // Hanya kolom yang diubah yang ditulis: byte lain di save tetap persis sama.
      const cur = readPlayer(savePlayerRecord(save, index)!);
      const patch: Parameters<typeof writePlayer>[1] = {};
      const attrs: Record<string, number> = {};
      for (const [k, t] of Object.entries(f.shown)) {
        const raw = rawForShown(k, num(t), cur.attrs[k]!, ctx);
        const got = shownAttr(k, raw, ctx);
        if (raw !== cur.attrs[k]) attrs[k] = raw;
        if (got !== num(t)) limited.push(`${k} ${got}`);
      }
      for (const k of PLAYER_ATTRS) if (!PLAYER_SIGNED_ATTRS.has(k) && num(f.attrs[k]!) !== cur.attrs[k]) attrs[k] = num(f.attrs[k]!);
      if (Object.keys(attrs).length) patch.attrs = attrs;
      const pos = f.positions.map(num);
      if (pos.some((v, k) => v !== cur.positions[k])) patch.positions = pos;
      for (const k of ['ca', 'pa', 'leftFoot', 'rightFoot', 'height', 'weight', 'squadNumber'] as const) {
        if (num(f[k]) !== cur[k]) patch[k] = num(f[k]);
      }
      if (f.morale !== '' && num(f.morale) !== readMorale(save, morale, index)) writeMorale(save, morale, index, num(f.morale));
      writeSavePlayerRecord(save, index, writePlayer(savePlayerRecord(save, index)!, patch));
      const person = save.people[index]!;
      if (f.dob !== dayYearToIso(person.dobDay, person.dobYear)) writeSaveBirthday(save, index, f.dob);
      const pers = f.personality.map(num);
      if (pers.some((v, k) => v !== save.people[index]!.personality[k])) writeSavePerson(save, index, withPerson(save.people[index]!, { personality: pers }));
      const before = bonds();
      const changed = Object.entries(f.bonds).filter(([m, v]) => v.trim() !== '' && v !== before[Number(m)]).map(([m, v]) => {
        const [a, b] = orderPair(save, index, Number(m));
        return { a, b, value: num(v) };
      });
      if (changed.length) setChemistry(save, chem, changed);
      syncInfluence(save, chem, index);
      onSaved();
      const saved = readPlayer(savePlayerRecord(save, index)!);
      setF((x) => ({ ...x, shown: {}, attrs: Object.fromEntries(PLAYER_ATTRS.map((k) => [k, String(saved.attrs[k])])) }));
      setMsg({ t: `Diterapkan ke save. Unduh di bawah.${limited.length ? ` Batas untuk CA pemain ini: ${limited.join(', ')}.` : ''}`, k: 'ok' });
    } catch (e) {
      setMsg({ t: errText(e), k: 'err' });
    }
  }

  const today = useMemo(() => readGameDate(save.bytes), [save.bytes]);
  const age = today && /^\d{4}-\d{2}-\d{2}$/.test(f.dob) ? ageOn(f.dob, today) : -1;
  const ctxNow = context();
  const row = onInfluence ? (personality: string[], attrs: Record<string, string>) => influenceValues(save, chem, index, { personality: personality.map(Number), workRate: Number(attrs.work_rate), leadership: Number(attrs.leadership), positions: f.positions.map(Number) }) : null;
  const arrows = row?.(f.personality, f.attrs) ?? null;
  // Panah ke-k dan atribut yang menggerakkannya; Morale: Leadership dulu, lalu Loyalty.
  const setTrait = (key: string | number, v: string) => (typeof key === 'number'
    ? { personality: f.personality.map((x, j) => (j === key ? v : x)), attrs: f.attrs }
    : { personality: f.personality, attrs: { ...f.attrs, [key]: v } });
  const TRAITS: (string | number)[][] = [[INFLUENCE_PERSONALITY.professionalism], ['work_rate'], [INFLUENCE_PERSONALITY.determination], ['leadership', INFLUENCE_PERSONALITY.loyalty], [INFLUENCE_PERSONALITY.loyalty]];
  const trait = (key: string | number) => (typeof key === 'number' ? f.personality[key] : f.attrs[key]) ?? '';
  const stepRow = (k: number, dir: 1 | -1): (() => void) | null => {
    for (const key of TRAITS[k]!) {
      const v = stepToArrow(Number(trait(key)), dir, (x) => { const t = setTrait(key, String(x)); return influenceArrow(row!(t.personality, t.attrs)![k]!); });
      if (v !== null) return () => setF({ ...f, ...setTrait(key, String(v)) });
    }
    return null;
  };
  const starField = (label: string, value: string, max: number, set: (v: string) => void) => (
    <div className="text-xs text-slate-400">
      <span className="mb-1 flex flex-wrap items-center justify-between gap-x-2">{label}<Stars value={Number(value)} max={max} /></span>
      <Stepper label={label} value={value} onChange={set} minus={Number(value) > 1 ? () => set(String(stepStars(Number(value), -1, max))) : null} plus={Number(value) < max ? () => set(String(stepStars(Number(value), 1, max))) : null} />
    </div>
  );
  const status = useMemo(() => findStatus(save), [save, save.bytes]); // eslint-disable-line react-hooks/exhaustive-deps
  const mood = status >= 0 ? readMood(save, status, index) : null;
  return (
    <div className="mt-2 rounded-lg border border-emerald-800 p-3">
      <div className="flex items-center justify-between gap-2">
        <Btn onClick={onBack}>← Kembali</Btn>
        <span className="text-xs text-slate-500">UID {r.uid >>> 0} · lahir {dayYearToIso(r.dobDay, r.dobYear)}</span>
      </div>
      <h4 className="mt-3 text-sm font-semibold">{savePersonName(save, index)}</h4>
      <div className="mt-2 flex flex-wrap items-end gap-2">
        {morale && (
          <div className="w-44 text-xs text-slate-400">
            <span className="mb-1 flex items-center gap-2">Morale <ArrowIcon arrow={moraleArrow(Number(f.morale))} /></span>
            <Stepper label="Morale" value={f.morale} onChange={(v) => setF({ ...f, morale: v })} minus={moraleArrow(Number(f.morale)) !== ARROWS[0] ? () => setF({ ...f, morale: String(stepMorale(Number(f.morale), -1)) }) : null} plus={Number(f.morale) < MORALE_MAX ? () => setF({ ...f, morale: String(stepMorale(Number(f.morale), 1)) }) : null} />
          </div>
        )}
        {r.clubIndex >= 0 && <Btn onClick={onClub}>Buka satu klubnya</Btn>}
      </div>
      <p className="mt-1 text-xs text-slate-500">Morale akan berubah lagi sesudah pertandingan.</p>
      {mood && (
        <div className="my-2 rounded border border-slate-700 p-2 text-xs text-slate-300">
          <p className="mb-1 font-semibold">Penahan morale</p>
          <ul className="flex flex-wrap gap-1.5">
            {([['💬', 'keluhan', mood.concerns, mood.concerns === 0], ['🏠', 'puas di klub', mood.happy, mood.happy >= 50], ['⏱️', 'puas waktu bermain', mood.playing, mood.playing >= 50], ['👎', 'tidak suka', mood.dislikes, mood.dislikes === 0], ['🛡️', 'tahan tekanan', r.personality[4]!, r.personality[4]! >= 10]] as const).map(([icon, name, v, ok]) => (
              <li key={name} className={`rounded-full border px-2 py-1 ${ok ? 'border-emerald-700' : 'border-red-600'}`}><span aria-hidden="true">{icon}</span> {name} {v}</li>
            ))}
          </ul>
          <p className="my-1 text-slate-500">Selama masih ada keluhan, game memakai morale paling tinggi 12 walaupun nilainya 20.</p>
          <Btn kind="primary" onClick={() => {
            try { onCalm(); setF(initial()); setMsg({ t: 'Keluhan dan tekanan dihapus. Unduh di bawah.', k: 'ok' }); } catch (e) { setMsg({ t: errText(e), k: 'err' }); }
          }}>Hapus keluhan & tekanan</Btn>
        </div>
      )}
      <h5 className="mt-2 text-xs font-semibold text-slate-400">Influence on squad</h5>
      {arrows && (
        <ul className="my-1 space-y-1.5 text-sm text-slate-200">
          {INFLUENCE_ROWS.map((n, k) => (
            <li key={n} className="flex items-center gap-3">
              <span className="min-w-0 flex-1">{n}</span>
              <ArrowIcon arrow={influenceArrow(arrows[k]!)} size={26} />
              <span className="w-36 shrink-0"><Stepper label={k === 3 ? 'Leadership' : n} value={String(trait(TRAITS[k]![0]!))} onChange={(v) => setF({ ...f, ...setTrait(TRAITS[k]![0]!, v) })} minus={stepRow(k, -1)} plus={stepRow(k, 1)} /></span>
            </li>
          ))}
        </ul>
      )}
      {arrows && <p className="text-xs text-slate-500">Ketuk − atau + untuk mengganti panah. Angka = nilai atributnya; baris Morale memakai Leadership, lalu Loyalty. Tombol mati = sudah batas untuk hierarki pemain ini.</p>}
      {onInfluence && (
        <div className="my-2">
          <Btn kind="primary" onClick={() => {
            try { onInfluence(); setF(initial()); setMsg({ t: 'Panah dibuat setinggi mungkin sesuai hierarkinya. Unduh di bawah.', k: 'ok' }); } catch (e) { setMsg({ t: errText(e), k: 'err' }); }
          }}>Penuhi kelima panah pemain ini</Btn>
        </div>
      )}
      <h5 className="mb-1 mt-3 text-xs font-semibold text-slate-400">Bola mati</h5>
      <div className="grid grid-cols-2 gap-2">
        {starField('Penalti', f.attrs.penalties ?? '', 20, (v) => setF({ ...f, attrs: { ...f.attrs, penalties: v } }))}
        {starField('Free kick', f.attrs.set_pieces ?? '', 20, (v) => setF({ ...f, attrs: { ...f.attrs, set_pieces: v } }))}
      </div>
      <div className="mt-2 grid grid-cols-2 items-end gap-2">
        <TextField type="date" label={`Tanggal lahir${age >= 0 ? ` · ${age} tahun` : ''}`} value={f.dob} onChange={(v) => setF({ ...f, dob: v })} />
        <NumField label="Nomor punggung" value={f.squadNumber} onChange={(v) => setF({ ...f, squadNumber: v })} />
        {starField('CA', f.ca, 200, (v) => setF({ ...f, ca: v }))}
        {starField('PA', f.pa, 200, (v) => setF({ ...f, pa: v }))}
        <StepField icon={<Dot value={Number(f.leftFoot)} />} label="Kaki kiri (1–20)" value={f.leftFoot} onChange={(v) => setF({ ...f, leftFoot: v })} />
        <StepField icon={<Dot value={Number(f.rightFoot)} />} label="Kaki kanan (1–20)" value={f.rightFoot} onChange={(v) => setF({ ...f, rightFoot: v })} />
        <NumField label="Tinggi (cm)" value={f.height} onChange={(v) => setF({ ...f, height: v })} />
        <NumField label="Berat (kg)" value={f.weight} onChange={(v) => setF({ ...f, weight: v })} />
      </div>
      <h5 className="mt-3 text-xs font-semibold text-slate-400">Atribut (1–20), sama seperti di layar game. Angka tertinggi yang bisa dicapai tergantung CA. injury_proneness: makin tinggi makin mudah cedera.</h5>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {PLAYER_ATTRS.map((k) => (
          PLAYER_SIGNED_ATTRS.has(k)
            ? <StepField key={k} label={k} min={shownAttr(k, rawForShown(k, 1, 0, ctxNow), ctxNow)} max={shownAttr(k, rawForShown(k, 20, 0, ctxNow), ctxNow)} color={scoreColor(Number(f.shown[k] ?? shownAttr(k, Number(f.attrs[k]), ctxNow)))} value={f.shown[k] ?? String(shownAttr(k, Number(f.attrs[k]), ctxNow))} onChange={(v) => setF({ ...f, shown: { ...f.shown, [k]: v } })} />
            : <StepField key={k} label={k} color={scoreColor(Number(f.attrs[k]), k === 'injury_proneness')} value={f.attrs[k] ?? ''} onChange={(v) => setF({ ...f, attrs: { ...f.attrs, [k]: v } })} />
        ))}
      </div>
      <h5 className="mt-3 text-xs font-semibold text-slate-400">Posisi (1–20)</h5>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {PLAYER_POSITIONS.map((pos, k) => (
          <StepField key={pos} icon={<Dot value={Number(f.positions[k])} />} label={pos} value={f.positions[k] ?? ''} onChange={(v) => setF({ ...f, positions: f.positions.map((x, j) => (j === k ? v : x)) })} />
        ))}
      </div>
      {Object.keys(f.bonds).length > 0 && (
        <>
          <h5 className="mt-3 text-xs font-semibold text-slate-400">Hubungan di lapangan (0–100; kosong = belum ada)</h5>
          <div className="my-2"><Btn onClick={() => setF({ ...f, bonds: Object.fromEntries(mates.map((m) => [m, String(CHEMISTRY_MAX)])) })}>Isi semua relasi pemain ini {CHEMISTRY_MAX}</Btn></div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
            {mates.map((m) => (
              <NumField key={m} icon={<BondLine value={Number(f.bonds[m])} />} label={savePersonName(save, m)} value={f.bonds[m] ?? ''} onChange={(v) => setF({ ...f, bonds: { ...f.bonds, [m]: v } })} />
            ))}
          </div>
        </>
      )}
      <h5 className="mt-3 text-xs font-semibold text-slate-400">Kepribadian (1–20)</h5>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {PERSONALITY.map((k, j) => (
          <StepField key={k} label={k} color={scoreColor(Number(f.personality[j]))} value={f.personality[j] ?? ''} onChange={(v) => setF({ ...f, personality: f.personality.map((x, qq) => (qq === j ? v : x)) })} />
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
