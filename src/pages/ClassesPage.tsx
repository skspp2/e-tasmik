import React, { useState } from 'react';
import { Database, Edit3, Plus, Trash2, Users, X } from 'lucide-react';
import { useTasmik } from '../context/TasmikContext';
import { Role, SchoolClass } from '../types/tasmik';

export function ClassesPage() {
  const {
    currentUser,
    firebaseReady,
    loadingData,
    classes,
    students,
    teachers,
    academicSessions,
    initializeSchoolStructure,
    addClass,
    updateClass,
    deleteClass,
    addToast,
  } = useTasmik();

  const role = currentUser?.role || Role.STUDENT;
  const activeSession = academicSessions.find((s) => s.aktif) || academicSessions[0];
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<SchoolClass | null>(null);

  const [namaKelas, setNamaKelas] = useState('');
  const [tahun, setTahun] = useState(1);
  const [aliran, setAliran] = useState('Perdana');
  const [guruKelasId, setGuruKelasId] = useState(teachers[0]?.id || '');
  const [kapasiti, setKapasiti] = useState(34);

  const openCreate = () => {
    setEditing(null);
    setNamaKelas('');
    setTahun(1);
    setAliran('Perdana');
    setGuruKelasId(teachers[0]?.id || '');
    setKapasiti(34);
    setModalOpen(true);
  };

  const openEdit = (cls: SchoolClass) => {
    setEditing(cls);
    setNamaKelas(cls.namaKelas);
    setTahun(cls.tahun);
    setAliran(cls.aliran || 'Perdana');
    setGuruKelasId(cls.guruKelasId || '');
    setKapasiti(cls.kapasiti || 34);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeSession) {
      addToast('Sila aktifkan sesi akademik terlebih dahulu sebelum menambah kelas.', 'error');
      return;
    }
    if (editing) {
      await updateClass(editing.id, {
        namaKelas,
        tahun,
        aliran,
        guruKelasId,
        kapasiti,
      });
    } else {
      await addClass({
        namaKelas,
        tahun,
        aliran,
        guruKelasId,
        sessionId: activeSession.id,
        kapasiti,
        aktif: true,
      });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0B3B2E]">
            {role === Role.TEACHER ? 'Kelas Tugas Tasmik' : 'Pengurusan Kelas'}
          </h1>
          <p className="mt-1 text-xs text-[#5E736B]">
            Agihan kelas, guru penyelaras, kapasiti murid dan pecahan penguasaan Al-Quran.
          </p>
        </div>
        {role === Role.ADMIN && (
          <div className="flex flex-wrap items-center gap-2.5">
            {firebaseReady && academicSessions.length === 0 && (
              <button
                type="button"
                onClick={initializeSchoolStructure}
                disabled={loadingData}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#C59B27] bg-[#FBF6E8] px-3.5 py-2 text-xs font-semibold text-[#6B4F0D] hover:bg-[#F5E9C8] disabled:opacity-50 whitespace-nowrap"
              >
                <Database className="h-3.5 w-3.5" />
                <span>{loadingData ? 'Mengaktifkan...' : 'Aktifkan Sesi 2027 & Kelas Asas'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B3B2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#114D3C] whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4 text-[#E6C567]" />
              <span>Tambah Kelas</span>
            </button>
          </div>
        )}
      </div>

      {classes.length === 0 ? (
        <div className="rounded-xl border border-[#DCE5E0] bg-white p-10 text-center text-sm text-[#5E736B]">
          Belum ada kelas didaftarkan bagi sesi ini.
          {role === Role.ADMIN && firebaseReady && academicSessions.length === 0
            ? ' Klik "Aktifkan Sesi 2027 & Kelas Asas" di atas untuk bermula.'
            : ''}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {classes.map((cls) => {
            const clsStudents = students.filter((s) => s.classId === cls.id);
            const quranCount = clsStudents.filter((s) => s.tahapSemasa === 'Al-Quran').length;
            const guru = teachers.find((t) => t.id === cls.guruKelasId);
            return (
              <div key={cls.id} className="rounded-xl border border-[#DCE5E0] bg-white p-5 flex flex-col justify-between gap-4">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-xs font-medium text-[#5E736B]">
                        Tahun {cls.tahun} · {cls.aliran || 'Perdana'}
                      </p>
                      <h2 className="mt-0.5 font-display text-lg font-bold text-[#0B3B2E]">
                        {cls.namaKelas}
                      </h2>
                    </div>
                    {role === Role.ADMIN && (
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(cls)}
                          aria-label={`Edit ${cls.namaKelas}`}
                          className="rounded-md border border-[#DCE5E0] p-1.5 text-[#0B3B2E] hover:bg-[#F3F7F5]"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteClass(cls.id)}
                          aria-label={`Padam ${cls.namaKelas}`}
                          className="rounded-md border border-[#DCE5E0] p-1.5 text-red-700 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>

                  <p className="mt-2 text-xs text-[#4C6159]">
                    Guru: <span className="font-medium text-[#0B3B2E]">{guru?.nama || 'Belum ditetapkan'}</span>
                  </p>
                </div>

                <div className="border-t border-[#EDF2EF] pt-3 flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 text-[#2B433A] tabular-nums">
                    <Users className="h-3.5 w-3.5 text-[#C59B27]" />
                    {clsStudents.length} / {cls.kapasiti || 35} murid
                  </span>
                  <span className="font-mono text-[#156C47] tabular-nums">
                    {quranCount} Al-Quran · {clsStudents.length - quranCount} Iqra
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#06281E]/60 p-4">
          <div className="w-full max-w-md rounded-xl border border-[#DCE5E0] bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E5ECE8] px-6 py-4">
              <h2 className="font-display text-base font-bold text-[#0B3B2E]">
                {editing ? 'Kemaskini Kelas' : 'Tambah Kelas Baharu'}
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
                <label className="block text-xs font-medium text-[#2A4239]">Nama Kelas</label>
                <input
                  type="text"
                  required
                  placeholder="cth: 4 Al-Biruni"
                  value={namaKelas}
                  onChange={(e) => setNamaKelas(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] px-3 py-2 text-sm focus:border-[#0B3B2E] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#2A4239]">Tahun (1–6)</label>
                  <input
                    type="number"
                    min={1}
                    max={6}
                    value={tahun}
                    onChange={(e) => setTahun(Number(e.target.value))}
                    className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] px-3 py-2 text-sm tabular-nums focus:border-[#0B3B2E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#2A4239]">Kapasiti</label>
                  <input
                    type="number"
                    min={10}
                    max={60}
                    value={kapasiti}
                    onChange={(e) => setKapasiti(Number(e.target.value))}
                    className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] px-3 py-2 text-sm tabular-nums focus:border-[#0B3B2E] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#2A4239]">Guru Kelas / Tasmik</label>
                <select
                  value={guruKelasId}
                  onChange={(e) => setGuruKelasId(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] bg-white px-3 py-2 text-sm focus:border-[#0B3B2E] focus:outline-none"
                >
                  <option value="">Pilih guru...</option>
                  {teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.nama}
                    </option>
                  ))}
                </select>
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
                  className="rounded-lg bg-[#0B3B2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#114D3C]"
                >
                  Simpan Kelas
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
