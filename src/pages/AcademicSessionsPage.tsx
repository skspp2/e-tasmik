import React, { useState } from 'react';
import { CalendarRange, CheckCircle2, Database, Plus, Trash2, X } from 'lucide-react';
import { useTasmik } from '../context/TasmikContext';

export function AcademicSessionsPage() {
  const {
    academicSessions,
    firebaseReady,
    loadingData,
    initializeSchoolStructure,
    addSession,
    activateSession,
    deleteSession,
  } = useTasmik();
  const [modalOpen, setModalOpen] = useState(false);

  const [namaSesi, setNamaSesi] = useState('Sesi Akademik 2028');
  const [tahun, setTahun] = useState(2028);
  const [tarikhMula, setTarikhMula] = useState('2028-01-10');
  const [tarikhTamat, setTarikhTamat] = useState('2028-11-17');

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await addSession({
      namaSesi,
      tahun,
      tarikhMula,
      tarikhTamat,
      aktif: false,
    });
    setModalOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0B3B2E]">Sesi Akademik</h1>
          <p className="mt-1 text-xs text-[#5E736B]">
            Urus tahun persekolahan dan tetapkan sesi akademik aktif semasa.
          </p>
        </div>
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
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B3B2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#114D3C] whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4 text-[#E6C567]" />
            <span>Tambah Sesi</span>
          </button>
        </div>
      </div>

      {academicSessions.length === 0 ? (
        <div className="rounded-xl border border-[#DCE5E0] bg-white p-10 text-center text-sm text-[#5E736B]">
          Belum ada sesi akademik didaftarkan. Klik &ldquo;Aktifkan Sesi 2027 &amp; Kelas Asas&rdquo; atau &ldquo;Tambah Sesi&rdquo; untuk bermula.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {academicSessions.map((sesi) => (
          <div
            key={sesi.id}
            className={`rounded-xl border p-6 ${
              sesi.aktif
                ? 'border-[#0B3B2E] bg-white'
                : 'border-[#DCE5E0] bg-white'
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 text-xs text-[#5E736B]">
                  <CalendarRange className="h-3.5 w-3.5 text-[#C59B27]" />
                  <span className="font-mono tabular-nums">Tahun {sesi.tahun}</span>
                  <span aria-hidden="true">·</span>
                  <span className={sesi.aktif ? 'font-semibold text-[#156C47]' : 'text-[#60756D]'}>
                    {sesi.aktif ? 'Sesi Aktif' : 'Arkib / Tidak Aktif'}
                  </span>
                </div>
                <h2 className="mt-1.5 font-display text-lg font-bold text-[#0B3B2E]">
                  {sesi.namaSesi}
                </h2>
                <p className="mt-1 font-mono text-xs text-[#4C6159] tabular-nums">
                  {sesi.tarikhMula} hingga {sesi.tarikhTamat}
                </p>
              </div>

              {!sesi.aktif && (
                <button
                  type="button"
                  onClick={() => deleteSession(sesi.id)}
                  aria-label={`Padam ${sesi.namaSesi}`}
                  className="rounded-md border border-[#DCE5E0] p-1.5 text-red-700 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="mt-5 border-t border-[#EDF2EF] pt-4">
              {sesi.aktif ? (
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#156C47]">
                  <CheckCircle2 className="h-4 w-4" />
                  Sedang Digunakan Sebagai Sesi Semasa
                </span>
              ) : (
                <button
                  type="button"
                  onClick={() => activateSession(sesi.id)}
                  className="rounded-lg border border-[#0B3B2E] px-3.5 py-2 text-xs font-semibold text-[#0B3B2E] hover:bg-[#0B3B2E] hover:text-white transition-colors"
                >
                  Aktifkan Sesi Ini
                </button>
              )}
            </div>
          </div>
        ))}
        </div>
      )}

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#06281E]/60 p-4">
          <div className="w-full max-w-md rounded-xl border border-[#DCE5E0] bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E5ECE8] px-6 py-4">
              <h2 className="font-display text-base font-bold text-[#0B3B2E]">
                Tambah Sesi Akademik Baharu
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
                <label className="block text-xs font-medium text-[#2A4239]">Nama Sesi</label>
                <input
                  type="text"
                  required
                  value={namaSesi}
                  onChange={(e) => setNamaSesi(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#2A4239]">Tahun</label>
                <input
                  type="number"
                  min={2020}
                  max={2100}
                  value={tahun}
                  onChange={(e) => setTahun(Number(e.target.value))}
                  className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] px-3 py-2 text-sm tabular-nums"
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#2A4239]">Tarikh Mula</label>
                  <input
                    type="date"
                    required
                    value={tarikhMula}
                    onChange={(e) => setTarikhMula(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#2A4239]">Tarikh Tamat</label>
                  <input
                    type="date"
                    required
                    value={tarikhTamat}
                    onChange={(e) => setTarikhTamat(e.target.value)}
                    className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] px-3 py-2 text-sm"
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
                  className="rounded-lg bg-[#0B3B2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#114D3C]"
                >
                  Simpan Sesi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
