import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { useTasmik } from '../../context/TasmikContext';
import { IQRA_LEVELS, SURAH_LIST } from '../../data/schoolDefaults';
import { JenisBacaan, StatusSemakan, TahapPenguasaan } from '../../types/tasmik';

interface QuickTasmikModalProps {
  open: boolean;
  onClose: () => void;
  defaultStudentId?: string;
}

export function QuickTasmikModal({ open, onClose, defaultStudentId }: QuickTasmikModalProps) {
  const {
    students,
    teachers,
    academicSessions,
    currentUser,
    addTasmikRecord,
    addToast,
  } = useTasmik();

  const activeSession = academicSessions.find((s) => s.aktif) || academicSessions[0];
  const activeStudents = students.filter((s) => s.aktif);

  const [studentId, setStudentId] = useState(defaultStudentId || activeStudents[0]?.id || '');
  const [tarikh, setTarikh] = useState(() => new Date().toISOString().slice(0, 10));
  const [jenisBacaan, setJenisBacaan] = useState<JenisBacaan>('Al-Quran');
  const [tahapIqra, setTahapIqra] = useState('Iqra 4');
  const [juzuk, setJuzuk] = useState(1);
  const [surah, setSurah] = useState('Al-Fatihah');
  const [ayatMula, setAyatMula] = useState(1);
  const [ayatTamat, setAyatTamat] = useState(7);
  const [mukaSuratMula, setMukaSuratMula] = useState(1);
  const [mukaSuratTamat, setMukaSuratTamat] = useState(2);
  const [skorTajwid, setSkorTajwid] = useState(85);
  const [skorKelancaran, setSkorKelancaran] = useState(85);
  const [skorMakhraj, setSkorMakhraj] = useState(85);
  const [tahapPenguasaan, setTahapPenguasaan] = useState<TahapPenguasaan>('Baik');
  const [statusSemakan, setStatusSemakan] = useState<StatusSemakan>('Disahkan');
  const [catatanGuru, setCatatanGuru] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      const targetId = defaultStudentId || activeStudents[0]?.id || '';
      setStudentId(targetId);
      const selected = activeStudents.find((s) => s.id === targetId);
      if (selected) {
        if (selected.tahapSemasa.startsWith('Iqra')) {
          setJenisBacaan('Iqra');
          setTahapIqra(selected.tahapSemasa);
          setJuzuk(0);
        } else {
          setJenisBacaan('Al-Quran');
          setJuzuk(Math.max(1, selected.juzukSemasa));
        }
        setSurah(selected.surahSemasa || 'Al-Fatihah');
        setAyatMula(Math.max(1, selected.ayatSemasa + 1));
        setAyatTamat(Math.max(1, selected.ayatSemasa + 10));
      }
    }
  }, [open, defaultStudentId]);

  if (!open) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const student = students.find((s) => s.id === studentId);
    if (!student) {
      addToast('Sila pilih murid terlebih dahulu.', 'error');
      return;
    }
    if (!activeSession) {
      addToast('Tiada sesi akademik aktif ditemui.', 'error');
      return;
    }

    const teacherMatch =
      teachers.find((t) => t.uid === currentUser?.uid || t.id === currentUser?.teacherId) ||
      teachers.find((t) => t.id === student.guruTasmikId) ||
      teachers[0];

    setSubmitting(true);
    try {
      await addTasmikRecord({
        studentId: student.id,
        studentName: student.nama,
        ...(student.uid ? { studentUid: student.uid } : {}),
        teacherId: teacherMatch?.id || 'guru-01',
        teacherUid: currentUser?.uid || 'guru-tasmik',
        classId: student.classId,
        sessionId: activeSession.id,
        tarikh,
        jenisBacaan,
        ...(jenisBacaan === 'Iqra' ? { tahapIqra } : {}),
        juzuk: jenisBacaan === 'Iqra' ? 0 : juzuk,
        surah,
        ayatMula,
        ayatTamat: Math.max(ayatMula, ayatTamat),
        mukaSuratMula,
        mukaSuratTamat: Math.max(mukaSuratMula, mukaSuratTamat),
        tahapPenguasaan,
        skorTajwid,
        skorKelancaran,
        skorMakhraj,
        catatanGuru,
        statusSemakan,
      });
      setCatatanGuru('');
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#06281E]/60 p-4 backdrop-blur-[1px]">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="quick-tasmik-title"
        className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-[#DCE5E0] bg-white shadow-xl"
      >
        <div className="flex items-center justify-between border-b border-[#E5ECE8] px-6 py-4">
          <div>
            <h2 id="quick-tasmik-title" className="font-display text-base font-bold text-[#0B3B2E]">
              Tambah Rekod Tasmik Baharu
            </h2>
            <p className="text-xs text-[#5E736B]">
              Sesi aktif: {activeSession?.namaSesi || 'Tiada Sesi'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal"
            className="flex h-8 w-8 items-center justify-center rounded-lg text-[#5E736B] hover:bg-[#F3F7F5]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 p-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#2A4239]">Nama Murid</label>
              <select
                value={studentId}
                onChange={(e) => setStudentId(e.target.value)}
                required
                className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] bg-white px-3 py-2 text-sm text-[#111C18] focus:border-[#0B3B2E] focus:outline-none"
              >
                {activeStudents.length === 0 && <option value="">Tiada murid aktif</option>}
                {activeStudents.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.nama} ({st.namaKelas || `Tahun ${st.tahun}`})
                  </option>
                ))}
              </select>
              {activeStudents.length === 0 && (
                <p className="mt-1 text-[11px] text-[#9A7417]">
                  Sila daftarkan murid terlebih dahulu di halaman Pengurusan Murid / Murid Seliaan.
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-[#2A4239]">Tarikh Sesi</label>
              <input
                type="date"
                value={tarikh}
                onChange={(e) => setTarikh(e.target.value)}
                required
                className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] bg-white px-3 py-2 text-sm text-[#111C18] focus:border-[#0B3B2E] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-[#2A4239]">Jenis Bacaan</label>
              <select
                value={jenisBacaan}
                onChange={(e) => setJenisBacaan(e.target.value as JenisBacaan)}
                className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] bg-white px-3 py-2 text-sm text-[#111C18] focus:border-[#0B3B2E] focus:outline-none"
              >
                <option value="Al-Quran">Al-Quran</option>
                <option value="Iqra">Iqra</option>
                <option value="Hafazan">Hafazan</option>
              </select>
            </div>

            {jenisBacaan === 'Iqra' ? (
              <div>
                <label className="block text-xs font-medium text-[#2A4239]">Tahap Iqra</label>
                <select
                  value={tahapIqra}
                  onChange={(e) => setTahapIqra(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] bg-white px-3 py-2 text-sm text-[#111C18] focus:border-[#0B3B2E] focus:outline-none"
                >
                  {IQRA_LEVELS.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-medium text-[#2A4239]">Juzuk (1–30)</label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={juzuk}
                  onChange={(e) => setJuzuk(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] bg-white px-3 py-2 text-sm text-[#111C18] tabular-nums focus:border-[#0B3B2E] focus:outline-none"
                />
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-[#2A4239]">Surah</label>
              <select
                value={surah}
                onChange={(e) => setSurah(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] bg-white px-3 py-2 text-sm text-[#111C18] focus:border-[#0B3B2E] focus:outline-none"
              >
                {SURAH_LIST.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <label className="block text-xs font-medium text-[#2A4239]">Ayat Mula</label>
              <input
                type="number"
                min={1}
                max={286}
                value={ayatMula}
                onChange={(e) => setAyatMula(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] bg-white px-3 py-2 text-sm tabular-nums focus:border-[#0B3B2E] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#2A4239]">Ayat Tamat</label>
              <input
                type="number"
                min={1}
                max={286}
                value={ayatTamat}
                onChange={(e) => setAyatTamat(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] bg-white px-3 py-2 text-sm tabular-nums focus:border-[#0B3B2E] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#2A4239]">Muka Surat Mula</label>
              <input
                type="number"
                min={0}
                max={604}
                value={mukaSuratMula}
                onChange={(e) => setMukaSuratMula(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] bg-white px-3 py-2 text-sm tabular-nums focus:border-[#0B3B2E] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#2A4239]">Muka Surat Tamat</label>
              <input
                type="number"
                min={0}
                max={604}
                value={mukaSuratTamat}
                onChange={(e) => setMukaSuratTamat(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] bg-white px-3 py-2 text-sm tabular-nums focus:border-[#0B3B2E] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-[#2A4239]">Skor Tajwid (%)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={skorTajwid}
                onChange={(e) => setSkorTajwid(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] bg-white px-3 py-2 text-sm tabular-nums focus:border-[#0B3B2E] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#2A4239]">Skor Kelancaran (%)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={skorKelancaran}
                onChange={(e) => setSkorKelancaran(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] bg-white px-3 py-2 text-sm tabular-nums focus:border-[#0B3B2E] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[#2A4239]">Skor Makhraj (%)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={skorMakhraj}
                onChange={(e) => setSkorMakhraj(Number(e.target.value))}
                className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] bg-white px-3 py-2 text-sm tabular-nums focus:border-[#0B3B2E] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-[#2A4239]">Tahap Penguasaan</label>
              <select
                value={tahapPenguasaan}
                onChange={(e) => setTahapPenguasaan(e.target.value as TahapPenguasaan)}
                className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] bg-white px-3 py-2 text-sm text-[#111C18] focus:border-[#0B3B2E] focus:outline-none"
              >
                <option value="Cemerlang">Cemerlang</option>
                <option value="Baik">Baik</option>
                <option value="Sederhana">Sederhana</option>
                <option value="Perlu Bimbingan">Perlu Bimbingan</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#2A4239]">Status Semakan</label>
              <select
                value={statusSemakan}
                onChange={(e) => setStatusSemakan(e.target.value as StatusSemakan)}
                className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] bg-white px-3 py-2 text-sm text-[#111C18] focus:border-[#0B3B2E] focus:outline-none"
              >
                <option value="Disahkan">Disahkan</option>
                <option value="Perlu Semakan">Perlu Semakan</option>
                <option value="Ulang Bacaan">Ulang Bacaan</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#2A4239]">Catatan Guru Tasmik</label>
            <textarea
              rows={3}
              maxLength={500}
              value={catatanGuru}
              onChange={(e) => setCatatanGuru(e.target.value)}
              placeholder="Nyatakan teguran hukum tajwid, makhraj huruf atau galakan kepada murid..."
              className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] bg-white px-3 py-2 text-sm text-[#111C18] focus:border-[#0B3B2E] focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[#E5ECE8] pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-[#D4E0DA] bg-white px-4 py-2 text-xs font-semibold text-[#2E463D] hover:bg-[#F5F8F6]"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={submitting || activeStudents.length === 0}
              className="rounded-lg bg-[#0B3B2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#114D3C] disabled:opacity-50"
            >
              {submitting ? 'Menyimpan...' : 'Simpan Rekod Tasmik'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
