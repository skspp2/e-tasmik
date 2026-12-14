import React, { useEffect, useState } from 'react';
import { Database, Download, Save } from 'lucide-react';
import { useTasmik } from '../context/TasmikContext';

export function SettingsPage() {
  const {
    schoolSettings,
    academicSessions,
    classes,
    teachers,
    students,
    tasmikRecords,
    homeReadings,
    evaluations,
    firebaseReady,
    loadingData,
    updateSchoolSettings,
    initializeSchoolStructure,
  } = useTasmik();

  const [namaSekolah, setNamaSekolah] = useState(schoolSettings.namaSekolah);
  const [kodSekolah, setKodSekolah] = useState(schoolSettings.kodSekolah);
  const [alamat, setAlamat] = useState(schoolSettings.alamat || '');
  const [daerah, setDaerah] = useState(schoolSettings.daerah || '');
  const [negeri, setNegeri] = useState(schoolSettings.negeri || '');
  const [namaGuruBesar, setNamaGuruBesar] = useState(schoolSettings.namaGuruBesar || '');
  const [namaPenyelarasTasmik, setNamaPenyelarasTasmik] = useState(
    schoolSettings.namaPenyelarasTasmik || ''
  );
  const [targetAyatMingguan, setTargetAyatMingguan] = useState(
    schoolSettings.targetAyatMingguan
  );

  useEffect(() => {
    setNamaSekolah(schoolSettings.namaSekolah);
    setKodSekolah(schoolSettings.kodSekolah);
    setAlamat(schoolSettings.alamat || '');
    setDaerah(schoolSettings.daerah || '');
    setNegeri(schoolSettings.negeri || '');
    setNamaGuruBesar(schoolSettings.namaGuruBesar || '');
    setNamaPenyelarasTasmik(schoolSettings.namaPenyelarasTasmik || '');
    setTargetAyatMingguan(schoolSettings.targetAyatMingguan);
  }, [schoolSettings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSchoolSettings({
      namaSekolah,
      kodSekolah,
      alamat,
      daerah,
      negeri,
      namaGuruBesar,
      namaPenyelarasTasmik,
      targetAyatMingguan,
      tunjukDataDemonstrasi: false,
    });
  };

  const handleDownloadBackup = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      schoolSettings,
      academicSessions,
      classes,
      teachers,
      students,
      tasmikRecords,
      homeReadings,
      evaluations,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sandaran-etasmik-${schoolSettings.kodSekolah || 'sekolah'}-${new Date()
      .toISOString()
      .slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-[#0B3B2E]">Tetapan Sekolah</h1>
        <p className="mt-1 text-xs text-[#5E736B]">
          Konfigurasi profil sekolah, sasaran bacaan mingguan, dan sandaran data rasmi sekolah.
        </p>
      </div>

      <form
        onSubmit={handleSave}
        className="rounded-xl border border-[#DCE5E0] bg-white p-6 space-y-5"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="sm:col-span-2">
            <label className="block text-xs font-medium text-[#2A4239]">Nama Sekolah</label>
            <input
              type="text"
              required
              value={namaSekolah}
              onChange={(e) => setNamaSekolah(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] px-3 py-2 text-sm focus:border-[#0B3B2E] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#2A4239]">Kod Sekolah</label>
            <input
              type="text"
              required
              value={kodSekolah}
              onChange={(e) => setKodSekolah(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] px-3 py-2 font-mono text-sm focus:border-[#0B3B2E] focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#2A4239]">Alamat Sekolah</label>
          <input
            type="text"
            value={alamat}
            onChange={(e) => setAlamat(e.target.value)}
            className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] px-3 py-2 text-sm focus:border-[#0B3B2E] focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-medium text-[#2A4239]">Daerah / PPD</label>
            <input
              type="text"
              value={daerah}
              onChange={(e) => setDaerah(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] px-3 py-2 text-sm focus:border-[#0B3B2E] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#2A4239]">Negeri</label>
            <input
              type="text"
              value={negeri}
              onChange={(e) => setNegeri(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] px-3 py-2 text-sm focus:border-[#0B3B2E] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#2A4239]">
              Sasaran Ayat Mingguan
            </label>
            <input
              type="number"
              min={5}
              max={500}
              value={targetAyatMingguan}
              onChange={(e) => setTargetAyatMingguan(Number(e.target.value))}
              className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] px-3 py-2 text-sm tabular-nums focus:border-[#0B3B2E] focus:outline-none"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-medium text-[#2A4239]">Nama Guru Besar</label>
            <input
              type="text"
              value={namaGuruBesar}
              onChange={(e) => setNamaGuruBesar(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] px-3 py-2 text-sm focus:border-[#0B3B2E] focus:outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-[#2A4239]">Penyelaras e-Tasmik</label>
            <input
              type="text"
              value={namaPenyelarasTasmik}
              onChange={(e) => setNamaPenyelarasTasmik(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#D4E0DA] px-3 py-2 text-sm focus:border-[#0B3B2E] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#E5ECE8] pt-4">
          <div className="flex flex-wrap items-center gap-3">
            {firebaseReady && academicSessions.length === 0 && (
              <button
                type="button"
                onClick={initializeSchoolStructure}
                disabled={loadingData}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#C59B27] bg-[#FBF6E8] px-3.5 py-2 text-xs font-semibold text-[#6B4F0D] hover:bg-[#F5E9C8] disabled:opacity-50"
              >
                <Database className="h-3.5 w-3.5" />
                <span>Aktifkan Sesi 2027 &amp; Kelas Asas</span>
              </button>
            )}
            <button
              type="button"
              onClick={handleDownloadBackup}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4E0DA] bg-white px-3.5 py-2 text-xs font-semibold text-[#2E463D] hover:bg-[#F3F7F5]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Muat Turun Sandaran (JSON)</span>
            </button>
          </div>

          <button
            type="submit"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B3B2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#114D3C]"
          >
            <Save className="h-3.5 w-3.5 text-[#E6C567]" />
            <span>Simpan Tetapan</span>
          </button>
        </div>
      </form>
    </div>
  );
}
