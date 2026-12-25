import { expect, it } from 'vitest';
import { formatBuildTime } from '../src/ui/buildTime';

it('waktu build mengikuti zona waktu pengguna', () => {
  const t = '2026-12-25T07:54:00.000Z';
  expect(formatBuildTime(t, 'Asia/Jakarta')).toMatch(/25 Des 2026.*14[.:]54 WIB/);
  expect(formatBuildTime(t, 'Asia/Makassar')).toMatch(/15[.:]54 WITA/);
  expect(formatBuildTime(t, 'Asia/Jayapura')).toMatch(/16[.:]54 WIT$/);
});
