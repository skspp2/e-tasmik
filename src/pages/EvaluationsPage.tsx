import React, { useMemo, useState } from 'react';
import { Award, Plus, Trash2, X } from 'lucide-react';
import { useTasmik } from '../context/TasmikContext';
import { GredPenilaian, Role } from '../types/tasmik';

function computeGrade(avg: number): GredPenilaian {
  if (avg >= 85) return 'A';
  if (avg >= 70) return 'B';
  if (avg >= 55) return 'C';
  return 'D';
}

export function EvaluationsPage() {
  const {
    currentUser,
    evaluations,
    students,
    teachers,
    academicSessions,
    addEvaluation,
    deleteEvaluation,
    addToast,
  } = useTasmik();

  const role = currentUser?.role || Role.STUDENT;
  const activeSession = academicSessions.find((s) => s.aktif) || academicSessions[0];
  const [modalOpen, setModalOpen] = useState(false);

  const [studentId, setStudentId] = useState(students[0]?.id || '');
  const [tarikh, setTarikh] = useState(() => new Date().toISOString().slice(0, 10));
  const [tempohPenilaian, setTempohPenilaian] = useState('Penilaian Pertengahan Tahun');
  const [markahTajwid, setMarkahTajwid] = useState(85);
  const [markahFasahah, setMarkahFasahah] = useState(84);
  const [markahKelancaran, setMarkahKelancaran] = useState(86);
  const [markahAdab, setMarkahAdab] = useState(92);
  const [ulasan, setUlasan] = useState('');
  const [cadanganTindakan, setCadanganTindakan] = useState('');

  const myStudent = useMemo(
    () => students.find((s) => s.uid === currentUser?.uid || s.id === currentUser?.studentId),
    [students, currentUser]
  );

  const visibleEvaluations = useMemo(() => {
    if (role === Role.STUDENT && myStudent) {
      return evaluations.filter((e) => e.studentId === myStudent.id || e.studentUid === currentUser?.uid);
    }
    return evaluations;
  }, [evaluations, role, myStudent, currentUser?.uid]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const st = students.find((s) => s.id === studentId);
    if (!st) {
      addToast('Sila daftarkan murid terlebih dahulu sebelum merekod penilaian.', 'error');
      return;
    }
    if (!activeSession) {
      addToast('Tiada sesi akademik aktif ditemui.', 'error');
      return;
    }

    const teacherMatch =
      teachers.find((t) => t.uid === currentUser?.uid || t.id === currentUser?.teacherId) ||
      teachers[0];

    const avg = Math.round((markahTajwid + markahFasahah + markahKelancaran + markahAdab) / 4);

    await addEvaluation({
      studentId: st.id,
      studentName: st.nama,
      ...(st.uid ? { studentUid: st.uid } : {}),
      teacherId: teacherMatch?.id || 'guru-01',
      teacherUid: currentUser?.uid || 'guru-tasmik',
      classId: st.classId,
      sessionId: activeSession.id,
      tarikh,
      tempohPenilaian,
      markahTajwid,
      markahFasahah,
      markahKelancaran,
      markahAdab,
      gredKeseluruhan: computeGrade(avg),
      ulasan,
      cadanganTindakan,
    });
    setUlasan('');
    setCadanganTindakan('');
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0B3B2E]">
            {role === Role.STUDENT ? 'Penilaian Guru Tasmik' : 'Penilaian Bacaan Berkala'}
          </h1>
          <p className="mt-1 text-xs text-[#5E736B]">
            Rubrik markah Tajwid, Fasahah, Kelancaran dan Adab membaca al-Quran.
          </p>
        </div>

        {role !== Role.STUDENT && (
          <button
            type="button"
            onClick={() => {
              setStudentId(students[0]?.id || '');
              setModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B3B2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#114D3C] whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4 text-[#E6C567]" />
            <span>Tambah Penilaian</span>
          </button>
        )}
      </div>

      {visibleEvaluations.length === 0 ? (
        <div className="rounded-xl border border-[#DCE5E0] bg-white p-10 text-center text-sm text-[#5E736B]">
          Belum ada penilaian bacaan direkodkan.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {visibleEvaluations.map((ev) => {
            const avg = Math.round(
              (ev.markahTajwid + ev.markahFasahah + ev.markahKelancaran + ev.markahAdab) / 4
            );
            return (
              <div key={ev.id} className="rounded-xl border border-[#DCE5E0] bg-white p-6 space-y-4">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#5E736B]">
                      {ev.tempohPenilaian} · <span className="font-mono tabular-nums">{ev.tarikh}</span>
                    </p>
                    <h2 className="mt-1 font-display text-base font-bold text-[#0B3B2E]">
                      {ev.studentName}
                    </h2>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1.5 rounded-lg border border-[#DCE5E0] bg-[#FAFDFB] px-3 py-1.5">
                      <Award className="h-4 w-4 text-[#C59B27]" />
                      <span className="font-display text-sm font-bold text-[#0B3B2E] tabular-nums">
                        Gred {ev.gredKeseluruhan} ({avg}%)
                      </span>
                    </div>
                    {role === Role.ADMIN && (
                      <button
                        type="button"
                        onClick={() => deleteEvaluation(ev.id)}
                        aria-label="Padam penilaian"
                        className="rounded-md border border-[#DCE5E0] p-1.5 text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-4 gap-3 border-y border-[#EDF2EF] py-3 text-center">
                  <div>
                    <p className="text-[11px] text-[#60756D]">Tajwid</p>
                    <p className="mt-0.5 font-mono text-sm font-semibold text-[#0B3B2E] tabular-nums">
                      {ev.markahTajwid}%
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#60756D]">Fasahah</p>
                    <p className="mt-0.5 font-mono text-sm font-semibold text-[#0B3B2E] tabular-nums">
                      {ev.markahFasahah}%
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#60756D]">Kelancaran</p>
                    <p className="mt-0.5 font-mono text-sm font-semibold text-[#0B3B2E] tabular-nums">
                      {ev.markahKelancaran}%
                    </p>
                  </div>
                  <div>
                    <p className="text-[11px] text-[#60756D]">Adab</p>
                    <p className="mt-0.5 font-mono text-sm font-semibold text-[#0B3B2E] tabular-nums">
                      {ev.markahAdab}%
                    </p>
                  </div>
                </div>

                {ev.ulasan && (
                  <p className="text-xs leading-relaxed text-[#2B433A]">
                    <span className="font-semibold text-[#0B3B2E]">Ulasan: </span>
                    {ev.ulasan}
                  </p>
                )}
                {ev.cadanganTindakan && (
                  <p className="text-xs leading-relaxed text-[#5E736B]">
                    <span className="font-semibold text-[#0B3B2E]">Cadangan: </span>
                    {ev.cadanganTindakan}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#06281E]/60 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-[#DCE5E0] bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E5ECE8] px-6 py-4">
              <h2 className="font-display text-base font-bold text-[#0B3B2E]">
                Rekod Penilaian Bacaan Baharu
              </h2>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-[#5E736B] hover:bg-[#F3F7F5]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="space-y-4 p-6">
              <div>
                <label className="block text-xs font-medium text-[#2A4239]">Murid</label>
                <select
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  required
                  className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] bg-white px-3 py-2 text-sm focus:border-[#0B3B2E] focus:outline-none"
                >
                  {students.length === 0 && <option value="">Tiada murid didaftarkan</option>}
                  {students.map((st) => (
                    <option key={st.id} value={st.id}>
                      {st.nama} ({st.namaKelas || `Tahun ${st.tahun}`})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[#2A4239]">Tempoh Penilaian</label>
                  <input
                    type="text"
                    required
                    value={tempohPenilaian}
                    onChange={(e) => setTempohPenilaian(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] px-3 py-2 text-sm focus:border-[#0B3B2E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#2A4239]">Tarikh</label>
                  <input
                    type="date"
                    required
                    value={tarikh}
                    onChange={(e) => setTarikh(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] px-3 py-2 text-sm focus:border-[#0B3B2E] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <label className="block text-xs font-medium text-[#2A4239]">Tajwid</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={markahTajwid}
                    onChange={(e) => setMarkahTajwid(Number(e.target.value))}
                    className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] px-3 py-2 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#2A4239]">Fasahah</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={markahFasahah}
                    onChange={(e) => setMarkahFasahah(Number(e.target.value))}
                    className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] px-3 py-2 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#2A4239]">Kelancaran</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={markahKelancaran}
                    onChange={(e) => setMarkahKelancaran(Number(e.target.value))}
                    className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] px-3 py-2 text-sm tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#2A4239]">Adab</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={markahAdab}
                    onChange={(e) => setMarkahAdab(Number(e.target.value))}
                    className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] px-3 py-2 text-sm tabular-nums"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#2A4239]">Ulasan Guru</label>
                <textarea
                  rows={2}
                  maxLength={500}
                  value={ulasan}
                  onChange={(e) => setUlasan(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#2A4239]">Cadangan Tindakan</label>
                <input
                  type="text"
                  maxLength={300}
                  value={cadanganTindakan}
                  onChange={(e) => setCadanganTindakan(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] px-3 py-2 text-sm"
                />
              </div>

              <div className="flex justify-end gap-3 border-t border-[#E5ECE8] pt-4">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-lg border border-[#D4E0DA] px-4 py-2 text-xs font-semibold text-[#2E463D]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={students.length === 0 || !activeSession}
                  className="rounded-lg bg-[#0B3B2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#114D3C] disabled:opacity-50"
                >
                  Simpan Penilaian
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
