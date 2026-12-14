import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { useTasmik } from '../context/TasmikContext';

function formatTimestamp(ts: unknown): string {
  if (!ts) return '-';
  if (typeof ts === 'string') return ts.slice(0, 19).replace('T', ' ');
  if (typeof ts === 'object' && ts !== null && 'toDate' in ts) {
    const d = (ts as { toDate: () => Date }).toDate();
    return d.toISOString().slice(0, 19).replace('T', ' ');
  }
  return '-';
}

export function AuditLogsPage() {
  const { auditLogs } = useTasmik();
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return auditLogs;
    return auditLogs.filter(
      (l) =>
        l.actorName.toLowerCase().includes(q) ||
        l.action.toLowerCase().includes(q) ||
        l.summary.toLowerCase().includes(q)
    );
  }, [auditLogs, search]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#0B3B2E]">Rekod Audit Sistem</h1>
        <p className="mt-1 text-xs text-[#5E736B]">
          Jejak aktiviti pentadbiran dan rekod tasmik yang tidak boleh diubah suai.
        </p>
      </div>

      <div className="rounded-xl border border-[#DCE5E0] bg-white">
        <div className="flex items-center justify-between gap-4 border-b border-[#E7EEEA] px-6 py-4">
          <div className="relative w-full max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B8078]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari pelaksana, tindakan atau ringkasan..."
              className="w-full rounded-lg border border-[#D4E0DA] bg-[#FAFDFB] py-2 pl-9 pr-3 text-xs focus:border-[#0B3B2E] focus:bg-white focus:outline-none"
            />
          </div>
          <span className="text-xs text-[#5E736B] tabular-nums">{filtered.length} entri</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E7EEEA] bg-[#F8FAF9] text-xs font-medium text-[#556B63]">
              <tr>
                <th className="px-6 py-3">Masa</th>
                <th className="px-6 py-3">Pengguna</th>
                <th className="px-6 py-3">Tindakan</th>
                <th className="px-6 py-3">Ringkasan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF2EF]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-10 text-center text-sm text-[#5E736B]">
                    Tiada rekod audit ditemui.
                  </td>
                </tr>
              ) : (
                filtered.map((log) => (
                  <tr key={log.id} className="hover:bg-[#FAFDFB]">
                    <td className="px-6 py-3.5 font-mono text-xs text-[#4C6159] tabular-nums whitespace-nowrap">
                      {formatTimestamp(log.createdAt)}
                    </td>
                    <td className="px-6 py-3.5 text-xs font-semibold text-[#0B3B2E]">
                      {log.actorName}
                    </td>
                    <td className="px-6 py-3.5 font-mono text-xs text-[#2B433A]">
                      {log.action}
                    </td>
                    <td className="px-6 py-3.5 text-xs text-[#4C6159]">{log.summary}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
