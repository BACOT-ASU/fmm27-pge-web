import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseSaveFms, type SaveFms } from '../src/core/formats/save/saveFms';
import { POSITION_GRID } from '../src/core/formats/save/tacticGrid';
import { readRoles, roleOptions, validRoles, writeRoles } from '../src/core/formats/save/tacticRoles';
import { findRoles, findUserTactics } from '../src/core/formats/save/tactics';
import { pythonAvailable, runPythonJson, samplePath, sha256 } from './helpers';

const MAIN = 'GK DR DL DCR DCL DMC MCR MCL AMR AML STC'.split(' ');
const CLUB = [1, 4, 4, 6, 6, 15, 34, 18, 13, 13, 22]; // SK WB WB BPD BPD DLP RP AP IF IF AF, cocok dengan foto Tactics

describe('role taktik', () => {
  it('tiap posisi: semua role sah punya nama', () => {
    for (const p of Object.keys(POSITION_GRID)) expect(roleOptions(p).map((r) => r.id).sort()).toEqual([...validRoles(p)].sort());
    CLUB.forEach((r, i) => expect(validRoles(MAIN[i]!)).toContain(r));
  });
  it('hanya role yang berubah ditulis; role tidak sah ditolak', () => {
    const s = { bytes: Uint8Array.from([9, ...CLUB.flatMap((r) => [r, 2, 255]), 9]) } as unknown as SaveFms;
    const before = s.bytes.slice();
    writeRoles(s, 1, MAIN, CLUB);
    expect(s.bytes).toEqual(before);
    const next = CLUB.with(5, 16);
    writeRoles(s, 1, MAIN, next);
    expect(readRoles(s, 1)).toEqual(next);
    before.set([16, 0], 1 + 15);
    expect(s.bytes).toEqual(before);
    expect(() => writeRoles(s, 1, MAIN, CLUB.with(0, 22))).toThrow(/tidak ada/);
  });
  const sample = samplePath('save/fmm_save_1.fms');
  it.skipIf(!sample || !pythonAvailable)('save asli: sama dengan Python', () => {
    const s = parseSaveFms(new Uint8Array(readFileSync(sample!)));
    const t = findUserTactics(s)[0]!;
    const at = findRoles(s, t.name, 0);
    const next = t.main.map((p) => validRoles(p).at(-1)!);
    writeRoles(s, at, t.main, next);
    expect(sha256(s.bytes)).toBe(runPythonJson<string>('taktik_role_json.py', [sample!, t.name, 'klub', next.join(' ')]));
  }, 30000);
});
