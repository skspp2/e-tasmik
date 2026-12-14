import { useMemo, useState } from 'react';
import { Download, Printer } from 'lucide-react';
import { useTasmik } from '../context/TasmikContext';

export function ReportsPage() {
  const { schoolSettings, academicSessions, classes, students, tasmikRecords } = useTasmik();
  const [selectedClassId, setSelectedClassId] = useState('ALL');
  const activeSession = academicSessions.find((s) => s.aktif);

  const reportRows = useMemo(() => {
    const scopedStudents =
      selectedClassId === 'ALL'
        ? students
        : students.filter((s) => s.classId === selectedClassId);

    return scopedStudents.map((st) => {
      const recs = tasmikRecords.filter((r) => r.studentId === st.id);
      const avg =
        recs.length > 0
          ? Math.round(
              recs.reduce((sum, r) => sum + (r.skorTajwid + r.skorKelancaran + r.skorMakhraj) / 3, 0) /
                recs.length
            )
          : 0;
      const latest = recs[0];
      return {
        student: st,
        sessionCount: recs.length,
        avgScore: avg,
        latestDate: latest?.tarikh || '-',
        latestStatus: latest?.statusSemakan || 'Tiada Rekod',
      };
    });
  }, [students, tasmikRecords, selectedClassId]);

  const exportCsv = () => {
    const header = [
      'Kod Murid',
      'Nama Murid',
      'Kelas',
      'Tahap Semasa',
      'Juzuk',
      'Surah Terkini',
      'Bilangan Sesi',
      'Purata Skor (%)',
      'Tarikh Terakhir',
    ];
    const lines = reportRows.map((row) => [
      row.student.kodMurid,
      `"${row.student.nama.replace(/"/g, '""')}"`,
      `"${row.student.namaKelas || `Tahun ${row.student.tahun}`}"`,
      row.student.tahapSemasa,
      row.student.juzukSemasa,
      `"${row.student.surahSemasa}"`,
      row.sessionCount,
      row.avgScore,
      row.latestDate,
    ]);
    const csv = [header.join(','), ...lines.map((l) => l.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `laporan-etasmik-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0B3B2E]">Laporan Prestasi Tasmik</h1>
          <p className="mt-1 text-xs text-[#5E736B]">
            {schoolSettings.namaSekolah} · {activeSession?.namaSesi || 'Sesi Semasa'}
          </p>
        </div>

        <div className="no-print flex flex-wrap items-center gap-3">
          <select
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
            className="rounded-lg border border-[#D4E0DA] bg-white px-3 py-2 text-xs font-medium text-[#21352D]"
          >
            <option value="ALL">Semua Kelas</option>
            {classes.map((c) => (
              <option key={c.id} value={c.id}>
                {c.namaKelas}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={exportCsv}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4E0DA] bg-white px-4 py-2 text-xs font-semibold text-[#0B3B2E] hover:bg-[#F3F7F5] whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Muat Turun CSV</span>
          </button>

          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B3B2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#114D3C] whitespace-nowrap"
          >
            <Printer className="h-3.5 w-3.5 text-[#E6C567]" />
            <span>Cetak Laporan</span>
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-[#DCE5E0] bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E7EEEA] bg-[#F8FAF9] text-xs font-medium text-[#556B63]">
              <tr>
                <th className="px-6 py-3">Kod</th>
                <th className="px-6 py-3">Nama Murid</th>
                <th className="px-6 py-3">Kelas</th>
                <th className="px-6 py-3">Tahap Semasa</th>
                <th className="px-6 py-3">Surah & Ayat</th>
                <th className="px-6 py-3 text-right">Bil. Sesi</th>
                <th className="px-6 py-3 text-right">Purata Skor</th>
                <th className="px-6 py-3">Tarikh Terakhir</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF2EF]">
              {reportRows.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-6 py-10 text-center text-sm text-[#5E736B]">
                    Tiada data murid untuk dipaparkan dalam laporan.
                  </td>
                </tr>
              ) : (
                reportRows.map(({ student, sessionCount, avgScore, latestDate }) => (
                  <tr key={student.id} className="hover:bg-[#FAFDFB]">
                    <td className="px-6 py-3.5 font-mono text-xs text-[#4C6159]">{student.kodMurid}</td>
                    <td className="px-6 py-3.5 text-xs font-semibold text-[#0B3B2E]">{student.nama}</td>
                    <td className="px-6 py-3.5 text-xs text-[#2B433A]">
                      {student.namaKelas || `Tahun ${student.tahun}`}
                    </td>
                    <td className="px-6 py-3.5 text-xs font-medium text-[#0B3B2E]">
                      {student.tahapSemasa}
                      {student.juzukSemasa > 0 ? ` · Juzuk ${student.juzukSemasa}` : ''}
                    </td>
                    <td className="px-6 py-3.5 text-xs text-[#2B433A] tabular-nums">
                      {student.surahSemasa} (Ayat {student.ayatSemasa})
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono text-xs tabular-nums">
                      {sessionCount}
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono text-xs font-semibold text-[#0B3B2E] tabular-nums">
                      {avgScore}%
                    </td>
                    <td className="px-6 py-3.5 font-mono text-xs text-[#4C6159] tabular-nums">
                      {latestDate}
                    </td>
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
