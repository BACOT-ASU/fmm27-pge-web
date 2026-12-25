/** Waktu build dalam zona waktu pengguna, mis. "25 Des 2026, 15.07 WIB". Zona di luar Indonesia memakai nama dari perangkat. */
export function formatBuildTime(iso: string, timeZone?: string): string {
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZoneName: 'short', timeZone,
  }).format(new Date(iso));
}
