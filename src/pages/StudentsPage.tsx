import React, { useMemo, useState } from 'react';
import { BookOpen, Edit3, Plus, Search, Trash2, X } from 'lucide-react';
import { useTasmik } from '../context/TasmikContext';
import { IQRA_LEVELS, SURAH_LIST } from '../data/schoolDefaults';
import { Role, StudentProfile } from '../types/tasmik';

interface StudentsPageProps {
  onQuickAddTasmik: (studentId?: string) => void;
}

export function StudentsPage({ onQuickAddTasmik }: StudentsPageProps) {
  const {
    currentUser,
    firebaseReady,
    students,
    classes,
    teachers,
    addStudent,
    updateStudent,
    deleteStudent,
  } = useTasmik();

  const role = currentUser?.role || Role.STUDENT;
  const [search, setSearch] = useState('');
  const [classFilter, setClassFilter] = useState('ALL');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<StudentProfile | null>(null);

  const [nama, setNama] = useState('');
  const [kodMurid, setKodMurid] = useState('');
  const [classId, setClassId] = useState(classes[0]?.id || '');
  const [jantina, setJantina] = useState<'L' | 'P'>('L');
  const [guruTasmikId, setGuruTasmikId] = useState(teachers[0]?.id || '');
  const [namaPenjaga, setNamaPenjaga] = useState('');
  const [telefonPenjaga, setTelefonPenjaga] = useState('');
  const [tahapSemasa, setTahapSemasa] = useState('Iqra 1');
  const [juzukSemasa, setJuzukSemasa] = useState(0);
  const [surahSemasa, setSurahSemasa] = useState('Al-Fatihah');
  const [ayatSemasa, setAyatSemasa] = useState(1);

  const filtered = useMemo(() => {
    return students.filter((s) => {
      if (classFilter !== 'ALL' && s.classId !== classFilter) return false;
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        s.nama.toLowerCase().includes(q) ||
        s.kodMurid.toLowerCase().includes(q) ||
        (s.namaKelas || '').toLowerCase().includes(q)
      );
    });
  }, [students, classFilter, search]);

  // Student Profile View
  if (role === Role.STUDENT) {
    const myProfile =
      students.find((s) => s.uid === currentUser?.uid || s.id === currentUser?.studentId) ||
      students[0];

    return (
      <div className="space-y-6">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0B3B2E]">Profil Murid Saya</h1>
          <p className="mt-1 text-xs text-[#5E736B]">
            Maklumat peribadi, kelas, dan tahap kemajuan bacaan al-Quran semasa.
          </p>
        </div>

        {!myProfile ? (
          <div className="rounded-xl border border-[#DCE5E0] bg-white p-8 text-center text-sm text-[#5E736B]">
            Profil murid belum dipautkan ke akaun anda. Sila hubungi Penyelaras Tasmik sekolah.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-xl border border-[#DCE5E0] bg-white p-6 space-y-4">
              <h2 className="font-display text-base font-bold text-[#0B3B2E]">Maklumat Asas</h2>
              <dl className="divide-y divide-[#EDF2EF] text-sm">
                <div className="flex justify-between py-2.5">
                  <dt className="text-[#5E736B]">Nama Penuh</dt>
                  <dd className="font-semibold text-[#0B3B2E]">{myProfile.nama}</dd>
                </div>
                <div className="flex justify-between py-2.5">
                  <dt className="text-[#5E736B]">Kod Murid</dt>
                  <dd className="font-mono text-xs text-[#2B433A]">{myProfile.kodMurid}</dd>
                </div>
                <div className="flex justify-between py-2.5">
                  <dt className="text-[#5E736B]">Kelas</dt>
                  <dd className="font-medium text-[#0B3B2E]">
                    {myProfile.namaKelas || `Tahun ${myProfile.tahun}`}
                  </dd>
                </div>
                <div className="flex justify-between py-2.5">
                  <dt className="text-[#5E736B]">Penjaga</dt>
                  <dd className="text-[#2B433A]">{myProfile.namaPenjaga || '-'}</dd>
                </div>
              </dl>
            </div>

            <div className="rounded-xl border border-[#DCE5E0] bg-white p-6 space-y-4">
              <h2 className="font-display text-base font-bold text-[#0B3B2E]">Pencapaian Semasa</h2>
              <dl className="divide-y divide-[#EDF2EF] text-sm">
                <div className="flex justify-between py-2.5">
                  <dt className="text-[#5E736B]">Tahap Bacaan</dt>
                  <dd className="font-semibold text-[#0B3B2E]">{myProfile.tahapSemasa}</dd>
                </div>
                <div className="flex justify-between py-2.5">
                  <dt className="text-[#5E736B]">Juzuk Semasa</dt>
                  <dd className="font-mono text-[#0B3B2E] tabular-nums">
                    {myProfile.juzukSemasa > 0 ? `Juzuk ${myProfile.juzukSemasa}` : 'Peringkat Iqra'}
                  </dd>
                </div>
                <div className="flex justify-between py-2.5">
                  <dt className="text-[#5E736B]">Surah Terkini</dt>
                  <dd className="font-medium text-[#0B3B2E]">{myProfile.surahSemasa}</dd>
                </div>
                <div className="flex justify-between py-2.5">
                  <dt className="text-[#5E736B]">Ayat Terakhir</dt>
                  <dd className="font-mono text-[#0B3B2E] tabular-nums">Ayat {myProfile.ayatSemasa}</dd>
                </div>
              </dl>
            </div>
          </div>
        )}
      </div>
    );
  }

  const openCreate = () => {
    setEditing(null);
    setNama('');
    setKodMurid(`SPP-27${String(students.length + 1).padStart(3, '0')}`);
    setClassId(classes[0]?.id || '');
    setJantina('L');
    setGuruTasmikId(teachers[0]?.id || '');
    setNamaPenjaga('');
    setTelefonPenjaga('');
    setTahapSemasa('Iqra 1');
    setJuzukSemasa(0);
    setSurahSemasa('Al-Fatihah');
    setAyatSemasa(1);
    setModalOpen(true);
  };

  const openEdit = (st: StudentProfile) => {
    setEditing(st);
    setNama(st.nama);
    setKodMurid(st.kodMurid);
    setClassId(st.classId);
    setJantina(st.jantina);
    setGuruTasmikId(st.guruTasmikId || '');
    setNamaPenjaga(st.namaPenjaga || '');
    setTelefonPenjaga(st.telefonPenjaga || '');
    setTahapSemasa(st.tahapSemasa);
    setJuzukSemasa(st.juzukSemasa);
    setSurahSemasa(st.surahSemasa);
    setAyatSemasa(st.ayatSemasa);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cls = classes.find((c) => c.id === classId);
    const payload = {
      nama,
      kodMurid,
      classId,
      namaKelas: cls?.namaKelas || '',
      tahun: cls?.tahun || 1,
      jantina,
      guruTasmikId,
      namaPenjaga,
      telefonPenjaga,
      tahapSemasa,
      juzukSemasa: tahapSemasa === 'Al-Quran' ? Math.max(1, juzukSemasa) : 0,
      surahSemasa,
      ayatSemasa,
      aktif: true,
    };
    if (editing) {
      await updateStudent(editing.id, payload);
    } else {
      await addStudent(payload);
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0B3B2E]">
            {role === Role.TEACHER ? 'Murid Seliaan Tasmik' : 'Pengurusan Murid'}
          </h1>
          <p className="mt-1 text-xs text-[#5E736B]">
            Pantau tahap bacaan Iqra dan al-Quran setiap murid serta rekod sesi tasmik baharu.
          </p>
        </div>
        {(role === Role.ADMIN || role === Role.TEACHER) && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B3B2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#114D3C] whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4 text-[#E6C567]" />
            <span>Tambah Murid</span>
          </button>
        )}
      </div>

      <div className="rounded-xl border border-[#DCE5E0] bg-white">
        <div className="flex flex-col gap-3 border-b border-[#E7EEEA] px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-1 flex-wrap items-center gap-3">
            <div className="relative w-full max-w-xs">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B8078]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama murid atau kod..."
                className="w-full rounded-lg border border-[#D4E0DA] bg-[#FAFDFB] py-2 pl-9 pr-3 text-xs focus:border-[#0B3B2E] focus:bg-white focus:outline-none"
              />
            </div>

            <select
              value={classFilter}
              onChange={(e) => setClassFilter(e.target.value)}
              className="rounded-lg border border-[#D4E0DA] bg-white px-3 py-2 text-xs text-[#21352D] focus:border-[#0B3B2E] focus:outline-none"
            >
              <option value="ALL">Semua Kelas</option>
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.namaKelas}
                </option>
              ))}
            </select>
          </div>
          <span className="text-xs text-[#5E736B] tabular-nums">{filtered.length} murid</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E7EEEA] bg-[#F8FAF9] text-xs font-medium text-[#556B63]">
              <tr>
                <th className="px-6 py-3">Kod</th>
                <th className="px-6 py-3">Nama Murid</th>
                <th className="px-6 py-3">Kelas</th>
                <th className="px-6 py-3">Tahap Semasa</th>
                <th className="px-6 py-3">Surah & Ayat</th>
                <th className="px-6 py-3 text-right">Tindakan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF2EF]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-sm text-[#5E736B]">
                    {students.length === 0
                      ? 'Belum ada murid didaftarkan lagi. Klik "Tambah Murid" untuk mula mendaftar murid Sesi 2027.'
                      : 'Tiada murid ditemui bagi tapisan semasa.'}
                  </td>
                </tr>
              ) : (
                filtered.map((st) => (
                  <tr key={st.id} className="hover:bg-[#FAFDFB]">
                    <td className="px-6 py-3.5 font-mono text-xs text-[#4C6159]">{st.kodMurid}</td>
                    <td className="px-6 py-3.5">
                      <p className="text-xs font-semibold text-[#0B3B2E]">{st.nama}</p>
                      <p className="text-[11px] text-[#60756D]">
                        Penjaga: {st.namaPenjaga || '-'}
                      </p>
                    </td>
                    <td className="px-6 py-3.5 text-xs text-[#2B433A]">
                      {st.namaKelas || `Tahun ${st.tahun}`}
                    </td>
                    <td className="px-6 py-3.5 text-xs font-medium text-[#0B3B2E]">
                      {st.tahapSemasa}
                      {st.juzukSemasa > 0 ? ` · Juzuk ${st.juzukSemasa}` : ''}
                    </td>
                    <td className="px-6 py-3.5 text-xs text-[#2B433A] tabular-nums">
                      {st.surahSemasa} (Ayat {st.ayatSemasa})
                    </td>
                    <td className="px-6 py-3.5 text-right">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onQuickAddTasmik(st.id)}
                          className="inline-flex items-center gap-1 rounded-md bg-[#0B3B2E] px-2.5 py-1.5 text-[11px] font-semibold text-white hover:bg-[#114D3C] whitespace-nowrap"
                        >
                          <BookOpen className="h-3 w-3 text-[#E6C567]" />
                          <span>Tasmik</span>
                        </button>
                        {(role === Role.ADMIN || (!firebaseReady && role === Role.TEACHER)) && (
                          <button
                            type="button"
                            onClick={() => openEdit(st)}
                            aria-label={`Edit ${st.nama}`}
                            className="rounded-md border border-[#DCE5E0] p-1.5 text-[#0B3B2E] hover:bg-[#F3F7F5]"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                        )}
                        {role === Role.ADMIN && (
                          <button
                            type="button"
                            onClick={() => deleteStudent(st.id)}
                            aria-label={`Padam ${st.nama}`}
                            className="rounded-md border border-[#DCE5E0] p-1.5 text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#06281E]/60 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-xl border border-[#DCE5E0] bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E5ECE8] px-6 py-4">
              <h2 className="font-display text-base font-bold text-[#0B3B2E]">
                {editing ? 'Kemaskini Profil Murid' : 'Daftar Murid Baharu'}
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
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-[#2A4239]">Nama Murid</label>
                  <input
                    type="text"
                    required
                    value={nama}
                    onChange={(e) => setNama(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] px-3 py-2 text-sm focus:border-[#0B3B2E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#2A4239]">Kod Murid</label>
                  <input
                    type="text"
                    required
                    value={kodMurid}
                    onChange={(e) => setKodMurid(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] px-3 py-2 font-mono text-sm focus:border-[#0B3B2E] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="block text-xs font-medium text-[#2A4239]">Kelas</label>
                  <select
                    value={classId}
                    onChange={(e) => setClassId(e.target.value)}
                    required
                    className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] bg-white px-3 py-2 text-sm focus:border-[#0B3B2E] focus:outline-none"
                  >
                    {classes.length === 0 && <option value="">Tiada kelas didaftarkan</option>}
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.namaKelas}
                      </option>
                    ))}
                  </select>
                  {classes.length === 0 && (
                    <p className="mt-1 text-[11px] text-[#9A7417]">
                      Sila aktifkan sesi &amp; kelas terlebih dahulu di menu Pengurusan Kelas.
                    </p>
                  )}
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#2A4239]">Jantina</label>
                  <select
                    value={jantina}
                    onChange={(e) => setJantina(e.target.value as 'L' | 'P')}
                    className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] bg-white px-3 py-2 text-sm focus:border-[#0B3B2E] focus:outline-none"
                  >
                    <option value="L">Lelaki</option>
                    <option value="P">Perempuan</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#2A4239]">Guru Tasmik</label>
                  <select
                    value={guruTasmikId}
                    onChange={(e) => setGuruTasmikId(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] bg-white px-3 py-2 text-sm focus:border-[#0B3B2E] focus:outline-none"
                  >
                    {teachers.length === 0 && <option value="">Belum ditetapkan</option>}
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.nama}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[#2A4239]">Nama Penjaga</label>
                  <input
                    type="text"
                    value={namaPenjaga}
                    onChange={(e) => setNamaPenjaga(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] px-3 py-2 text-sm focus:border-[#0B3B2E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#2A4239]">Telefon Penjaga</label>
                  <input
                    type="text"
                    value={telefonPenjaga}
                    onChange={(e) => setTelefonPenjaga(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] px-3 py-2 text-sm focus:border-[#0B3B2E] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                <div>
                  <label className="block text-xs font-medium text-[#2A4239]">Tahap</label>
                  <select
                    value={tahapSemasa}
                    onChange={(e) => setTahapSemasa(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] bg-white px-3 py-2 text-sm focus:border-[#0B3B2E] focus:outline-none"
                  >
                    {IQRA_LEVELS.map((l) => (
                      <option key={l} value={l}>
                        {l}
                      </option>
                    ))}
                    <option value="Al-Quran">Al-Quran</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#2A4239]">Juzuk</label>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    value={juzukSemasa}
                    onChange={(e) => setJuzukSemasa(Number(e.target.value))}
                    className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] px-3 py-2 text-sm tabular-nums focus:border-[#0B3B2E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#2A4239]">Surah</label>
                  <select
                    value={surahSemasa}
                    onChange={(e) => setSurahSemasa(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] bg-white px-3 py-2 text-sm focus:border-[#0B3B2E] focus:outline-none"
                  >
                    {SURAH_LIST.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#2A4239]">Ayat</label>
                  <input
                    type="number"
                    min={1}
                    max={286}
                    value={ayatSemasa}
                    onChange={(e) => setAyatSemasa(Number(e.target.value))}
                    className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] px-3 py-2 text-sm tabular-nums focus:border-[#0B3B2E] focus:outline-none"
                  />
                </div>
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
                  disabled={classes.length === 0}
                  className="rounded-lg bg-[#0B3B2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#114D3C] disabled:opacity-50"
                >
                  Simpan Murid
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
