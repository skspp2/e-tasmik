import React, { useMemo, useState } from 'react';
import { Edit3, Plus, Search, Trash2, X } from 'lucide-react';
import { useTasmik } from '../context/TasmikContext';
import { TeacherProfile } from '../types/tasmik';

export function TeachersPage() {
  const { teachers, classes, addTeacher, updateTeacher, deleteTeacher } = useTasmik();
  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TeacherProfile | null>(null);

  const [nama, setNama] = useState('');
  const [kodGuru, setKodGuru] = useState('');
  const [emel, setEmel] = useState('');
  const [noTelefon, setNoTelefon] = useState('');
  const [jawatan, setJawatan] = useState('Guru Pendidikan Islam');
  const [kepakaran, setKepakaran] = useState('Talaqqi & Tajwid');
  const [kelasIds, setKelasIds] = useState<string[]>([]);
  const [aktif, setAktif] = useState(true);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return teachers;
    return teachers.filter(
      (t) =>
        t.nama.toLowerCase().includes(q) ||
        t.kodGuru.toLowerCase().includes(q) ||
        t.emel.toLowerCase().includes(q)
    );
  }, [teachers, search]);

  const openCreate = () => {
    setEditing(null);
    setNama('');
    setKodGuru(`GPI-00${teachers.length + 1}`);
    setEmel('');
    setNoTelefon('');
    setJawatan('Guru Pendidikan Islam');
    setKepakaran('Talaqqi & Tajwid');
    setKelasIds([]);
    setAktif(true);
    setModalOpen(true);
  };

  const openEdit = (t: TeacherProfile) => {
    setEditing(t);
    setNama(t.nama);
    setKodGuru(t.kodGuru);
    setEmel(t.emel);
    setNoTelefon(t.noTelefon || '');
    setJawatan(t.jawatan);
    setKepakaran(t.kepakaran || '');
    setKelasIds(t.kelasIds || []);
    setAktif(t.aktif);
    setModalOpen(true);
  };

  const toggleKelas = (id: string) => {
    setKelasIds((prev) =>
      prev.includes(id) ? prev.filter((k) => k !== id) : [...prev.slice(0, 9), id]
    );
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (editing) {
      await updateTeacher(editing.id, {
        nama,
        kodGuru,
        emel,
        noTelefon,
        jawatan,
        kepakaran,
        kelasIds,
        aktif,
      });
    } else {
      await addTeacher({
        nama,
        kodGuru,
        emel,
        noTelefon,
        jawatan,
        kepakaran,
        kelasIds,
        aktif,
      });
    }
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0B3B2E]">Pengurusan Guru Tasmik</h1>
          <p className="mt-1 text-xs text-[#5E736B]">
            Senarai guru Pendidikan Islam dan guru j-QAF yang mengendalikan sesi tasmik.
          </p>
        </div>
        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B3B2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#114D3C] whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4 text-[#E6C567]" />
          <span>Tambah Guru</span>
        </button>
      </div>

      <div className="rounded-xl border border-[#DCE5E0] bg-white">
        <div className="flex items-center justify-between gap-4 border-b border-[#E7EEEA] px-6 py-4">
          <div className="relative w-full max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B8078]" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari nama guru, kod atau emel..."
              className="w-full rounded-lg border border-[#D4E0DA] bg-[#FAFDFB] py-2 pl-9 pr-3 text-xs text-[#111C18] focus:border-[#0B3B2E] focus:bg-white focus:outline-none"
            />
          </div>
          <span className="text-xs text-[#5E736B] tabular-nums whitespace-nowrap">
            {filtered.length} guru
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E7EEEA] bg-[#F8FAF9] text-xs font-medium text-[#556B63]">
              <tr>
                <th className="px-6 py-3">Kod</th>
                <th className="px-6 py-3">Nama Guru</th>
                <th className="px-6 py-3">Jawatan & Kepakaran</th>
                <th className="px-6 py-3">Kelas Tugas</th>
                <th className="px-6 py-3">Status</th>
                <th className="px-6 py-3 text-right">Tindakan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF2EF]">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-sm text-[#5E736B]">
                    Tiada rekod guru ditemui.
                  </td>
                </tr>
              ) : (
                filtered.map((t) => {
                  const classNames = t.kelasIds
                    .map((cid) => classes.find((c) => c.id === cid)?.namaKelas)
                    .filter(Boolean)
                    .join(', ');
                  return (
                    <tr key={t.id} className="hover:bg-[#FAFDFB]">
                      <td className="px-6 py-3.5 font-mono text-xs text-[#4C6159]">{t.kodGuru}</td>
                      <td className="px-6 py-3.5">
                        <p className="text-xs font-semibold text-[#0B3B2E]">{t.nama}</p>
                        <p className="text-[11px] text-[#60756D]">
                          {t.emel} {t.noTelefon ? `· ${t.noTelefon}` : ''}
                        </p>
                      </td>
                      <td className="px-6 py-3.5 text-xs text-[#2B433A]">
                        <p className="font-medium">{t.jawatan}</p>
                        <p className="text-[11px] text-[#60756D]">{t.kepakaran || '-'}</p>
                      </td>
                      <td className="px-6 py-3.5 text-xs text-[#2B433A]">
                        {classNames || 'Belum ditetapkan'}
                      </td>
                      <td className="px-6 py-3.5 text-xs font-medium">
                        <span className={t.aktif ? 'text-[#156C47]' : 'text-red-700'}>
                          {t.aktif ? 'Aktif' : 'Tidak Aktif'}
                        </span>
                      </td>
                      <td className="px-6 py-3.5 text-right">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => openEdit(t)}
                            aria-label={`Edit ${t.nama}`}
                            className="rounded-md border border-[#DCE5E0] p-1.5 text-[#0B3B2E] hover:bg-[#F3F7F5]"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => deleteTeacher(t.id)}
                            aria-label={`Padam ${t.nama}`}
                            className="rounded-md border border-[#DCE5E0] p-1.5 text-red-700 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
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
                {editing ? 'Kemaskini Maklumat Guru' : 'Tambah Guru Baharu'}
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
                  <label className="block text-xs font-medium text-[#2A4239]">Nama Penuh</label>
                  <input
                    type="text"
                    required
                    value={nama}
                    onChange={(e) => setNama(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] px-3 py-2 text-sm focus:border-[#0B3B2E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#2A4239]">Kod Guru</label>
                  <input
                    type="text"
                    required
                    value={kodGuru}
                    onChange={(e) => setKodGuru(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] px-3 py-2 text-sm font-mono focus:border-[#0B3B2E] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[#2A4239]">Emel</label>
                  <input
                    type="email"
                    required
                    value={emel}
                    onChange={(e) => setEmel(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] px-3 py-2 text-sm focus:border-[#0B3B2E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#2A4239]">No. Telefon</label>
                  <input
                    type="text"
                    value={noTelefon}
                    onChange={(e) => setNoTelefon(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] px-3 py-2 text-sm focus:border-[#0B3B2E] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-medium text-[#2A4239]">Jawatan</label>
                  <input
                    type="text"
                    required
                    value={jawatan}
                    onChange={(e) => setJawatan(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] px-3 py-2 text-sm focus:border-[#0B3B2E] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#2A4239]">Kepakaran</label>
                  <input
                    type="text"
                    value={kepakaran}
                    onChange={(e) => setKepakaran(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] px-3 py-2 text-sm focus:border-[#0B3B2E] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#2A4239]">Kelas Seliaan</label>
                <div className="mt-2 flex flex-wrap gap-2">
                  {classes.map((cls) => {
                    const checked = kelasIds.includes(cls.id);
                    return (
                      <button
                        key={cls.id}
                        type="button"
                        onClick={() => toggleKelas(cls.id)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                          checked
                            ? 'border-[#0B3B2E] bg-[#0B3B2E] text-white'
                            : 'border-[#D4E0DA] bg-white text-[#2B433A] hover:bg-[#F3F7F5]'
                        }`}
                      >
                        {cls.namaKelas}
                      </button>
                    );
                  })}
                </div>
              </div>

              <label className="flex items-center gap-2 text-xs font-medium text-[#2A4239]">
                <input
                  type="checkbox"
                  checked={aktif}
                  onChange={(e) => setAktif(e.target.checked)}
                  className="h-4 w-4 rounded border-[#D4E0DA] accent-[#0B3B2E]"
                />
                <span>Status Guru Aktif</span>
              </label>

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
                  Simpan Guru
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
