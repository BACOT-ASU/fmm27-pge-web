import { useState } from 'react';
import { savePersonName, type SaveFms } from '../../core/formats/save/saveFms';
import { findStaffTraits, readStaffTraits, STAFF_TRAITS, UNNAMED_TRAIT_BITS, VERIFIED_TRAIT_BITS, writeStaffTraits, type TraitType } from '../../core/formats/save/staffTraits';
import { Btn, errText, Msg } from '../common';

const TYPES = [...new Set(STAFF_TRAITS.map((t) => t.type))] as TraitType[];

/** Trait yang bisa diajarkan staf klub ("Trainable Player Traits"). Letak tabel dicari ulang tiap dipakai karena edit lain bisa menggesernya. */
export function StaffTraitsPanel({ save, club, onSaved }: { save: SaveFms; club: number; onSaved: () => void }) {
  const [table, setTable] = useState<number | null>(null);
  const [who, setWho] = useState<number | null>(null);
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [msg, setMsg] = useState<{ t: string; k: 'ok' | 'err' } | null>(null);
  const staff = save.people.flatMap((r, i) => (r.coachIndex >= 0 && r.clubIndex === club ? [i] : []));
  if (!staff.length) return null;

  const show = (i: number) => {
    const t = findStaffTraits(save);
    setTable(t);
    if (t < 0) return;
    setWho(i);
    setPicked(new Set(readStaffTraits(save, t, i)));
    setMsg(null);
  };
  const toggle = (bit: number) => {
    const n = new Set(picked);
    if (!n.delete(bit)) n.add(bit);
    setPicked(n);
  };
  const all = () => setPicked(new Set([...picked, ...STAFF_TRAITS.map((t) => t.bit)]));
  const none = () => setPicked(new Set([...picked].filter((b) => UNNAMED_TRAIT_BITS.includes(b))));
  function apply() {
    try {
      writeStaffTraits(save, findStaffTraits(save), who!, picked);
      onSaved();
      setMsg({ t: 'Trait staf diubah. Unduh di bawah.', k: 'ok' });
    } catch (e) {
      setMsg({ t: errText(e), k: 'err' });
    }
  }
  const unnamed = [...picked].filter((b) => UNNAMED_TRAIT_BITS.includes(b)).length;

  return (
    <div className="mt-3 rounded-lg border border-slate-800 p-3">
      <h4 className="text-xs font-semibold text-slate-400">Trait yang bisa diajarkan staf</h4>
      <div className="mt-2 flex flex-wrap gap-2">
        {staff.map((i) => <Btn key={i} kind={who === i ? 'primary' : undefined} onClick={() => show(i)}>{savePersonName(save, i)}</Btn>)}
      </div>
      {table !== null && table < 0 && <p className="mt-2 text-xs text-amber-300">Tabel trait staf tidak ditemukan di save ini.</p>}
      {who !== null && (
        <>
          <p className="mt-2 text-xs text-amber-300">
            Nama bertanda ? masih perkiraan; yang tanpa ? sudah cocok dengan layar game. Staf bawaan game punya 1–3 trait; lebih dari itu belum diuji.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <Btn onClick={all}>Pilih semua</Btn>
            <Btn onClick={none}>Kosongkan</Btn>
          </div>
          {TYPES.map((type) => (
            <fieldset key={type} className="mt-3">
              <legend className="text-xs font-semibold text-slate-400">{type}</legend>
              {STAFF_TRAITS.filter((t) => t.type === type).map((t) => (
                <label key={t.bit} className="flex min-h-10 items-center gap-2 text-sm">
                  <input type="checkbox" className="h-5 w-5" checked={picked.has(t.bit)} onChange={() => toggle(t.bit)} />
                  {t.name}{!VERIFIED_TRAIT_BITS.includes(t.bit) && ' ?'}{t.advanced && <span className="text-xs text-slate-500">(sulit)</span>}
                </label>
              ))}
            </fieldset>
          ))}
          {unnamed > 0 && <p className="mt-2 text-xs text-slate-500">Staf ini juga punya {unnamed} trait yang namanya belum kami kenal. Trait itu tetap disimpan.</p>}
          <div className="mt-3"><Btn kind="primary" onClick={apply}>Terapkan trait</Btn></div>
        </>
      )}
      <Msg text={msg?.t ?? null} kind={msg?.k} />
    </div>
  );
}
