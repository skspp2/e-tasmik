import { useMemo, useState } from 'react';
import { BookOpen, Calendar } from 'lucide-react';
import { useTasmik } from '../context/TasmikContext';
import { Role } from '../types/tasmik';

export function TasmikHistoryPage() {
  const { currentUser, students, tasmikRecords } = useTasmik();
  const role = currentUser?.role || Role.STUDENT;

  const myStudent = useMemo(
    () => students.find((s) => s.uid === currentUser?.uid || s.id === currentUser?.studentId) || students[0],
    [students, currentUser]
  );

  const [selectedStudentId, setSelectedStudentId] = useState(
    role === Role.STUDENT ? myStudent?.id || '' : students[0]?.id || ''
  );

  const activeStudentId = role === Role.STUDENT ? myStudent?.id || '' : selectedStudentId || students[0]?.id || '';
  const activeStudent = students.find((s) => s.id === activeStudentId);

  const history = useMemo(() => {
    return tasmikRecords
      .filter((r) => r.studentId === activeStudentId)
      .sort((a, b) => b.tarikh.localeCompare(a.tarikh));
  }, [tasmikRecords, activeStudentId]);

  const progressPct = useMemo(() => {
    if (!activeStudent) return 0;
    if (activeStudent.tahapSemasa === 'Al-Quran') {
      return Math.min(100, Math.round((Math.max(1, activeStudent.juzukSemasa) / 30) * 100));
    }
    const iqraNum = Number(activeStudent.tahapSemasa.replace(/[^0-9]/g, '')) || 1;
    return Math.min(25, iqraNum * 4);
  }, [activeStudent]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0B3B2E]">
            {role === Role.STUDENT ? 'Sejarah Tasmik Saya' : 'Sejarah Kemajuan Tasmik'}
          </h1>
          <p className="mt-1 text-xs text-[#5E736B]">
            Kronologi kemajuan bacaan Iqra dan Al-Quran murid mengikut tarikh sesi.
          </p>
        </div>

        {role !== Role.STUDENT && students.length > 0 && (
          <div className="w-full sm:w-72">
            <label className="block text-[11px] font-medium text-[#5E736B]">Pilih Murid</label>
            <select
              value={activeStudentId}
              onChange={(e) => setSelectedStudentId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[#D4E0DA] bg-white px-3 py-2 text-xs font-medium text-[#0B3B2E]"
            >
              {students.map((st) => (
                <option key={st.id} value={st.id}>
                  {st.nama} ({st.namaKelas || `Tahun ${st.tahun}`})
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {activeStudent ? (
        <div className="rounded-xl border border-[#DCE5E0] bg-white p-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <p className="text-xs text-[#5E736B]">
                {activeStudent.kodMurid} · {activeStudent.namaKelas || `Tahun ${activeStudent.tahun}`}
              </p>
              <h2 className="mt-1 font-display text-lg font-bold text-[#0B3B2E]">
                {activeStudent.nama}
              </h2>
            </div>
            <div className="text-left sm:text-right">
              <p className="text-xs font-medium text-[#5E736B]">Tahap Semasa</p>
              <p className="font-display text-lg font-bold text-[#0B3B2E]">
                {activeStudent.tahapSemasa}
                {activeStudent.juzukSemasa > 0 ? ` · Juzuk ${activeStudent.juzukSemasa}` : ''}
              </p>
            </div>
          </div>

          <div className="mt-5">
            <div className="flex items-center justify-between text-xs text-[#4C6159]">
              <span>Kemajuan Keseluruhan Khatam 30 Juzuk</span>
              <span className="font-mono font-semibold text-[#0B3B2E] tabular-nums">{progressPct}%</span>
            </div>
            <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-[#E9F0EC]">
              <div
                className="h-full rounded-full bg-[#0B3B2E] transition-all"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-[#DCE5E0] bg-white p-8 text-center text-sm text-[#5E736B]">
          Tiada murid dipilih atau profil murid belum tersedia.
        </div>
      )}

      <div className="rounded-xl border border-[#DCE5E0] bg-white">
        <div className="border-b border-[#E7EEEA] px-6 py-4">
          <h3 className="font-display text-base font-bold text-[#0B3B2E]">
            Garis Masa Sesi Tasmik ({history.length})
          </h3>
        </div>
        {history.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#5E736B]">
            Belum ada sejarah tasmik direkodkan bagi murid ini.
          </div>
        ) : (
          <div className="divide-y divide-[#EDF2EF]">
            {history.map((item) => (
              <div key={item.id} className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#5E736B]">
                    <span className="inline-flex items-center gap-1 font-mono tabular-nums text-[#0B3B2E]">
                      <Calendar className="h-3.5 w-3.5 text-[#C59B27]" />
                      {item.tarikh}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 font-medium text-[#2B433A]">
                      <BookOpen className="h-3.5 w-3.5 text-[#0B3B2E]" />
                      {item.jenisBacaan}
                      {item.tahapIqra ? ` (${item.tahapIqra})` : item.juzuk > 0 ? ` (Juzuk ${item.juzuk})` : ''}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{item.statusSemakan}</span>
                  </div>
                  <p className="text-sm font-semibold text-[#0B3B2E] tabular-nums">
                    Surah {item.surah} · Ayat {item.ayatMula} hingga {item.ayatTamat}
                  </p>
                  {item.catatanGuru && (
                    <p className="text-xs leading-relaxed text-[#4C6159]">{item.catatanGuru}</p>
                  )}
                </div>

                <div className="flex shrink-0 items-center gap-4 text-right font-mono text-xs tabular-nums">
                  <div>
                    <p className="text-[11px] text-[#60756D]">Tajwid</p>
                    <p className="font-semibold text-[#0B3B2E]">{item.skorTajwid}%</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#60756D]">Lancar</p>
                    <p className="font-semibold text-[#0B3B2E]">{item.skorKelancaran}%</p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#60756D]">Makhraj</p>
                    <p className="font-semibold text-[#0B3B2E]">{item.skorMakhraj}%</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
