import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Clock,
  Database,
  GraduationCap,
  Home,
  MessageSquare,
  Plus,
  RefreshCw,
  Send,
  Users,
  X,
} from 'lucide-react';
import { useTasmik } from '../context/TasmikContext';
import { IQRA_LEVELS, SURAH_LIST } from '../data/schoolDefaults';
import { HomeReading, HomeReadingStatus, JenisBacaan, Role } from '../types/tasmik';

interface DashboardPageProps {
  onQuickAddTasmik: (studentId?: string) => void;
}

function homeStatusColor(status: HomeReadingStatus): string {
  if (status === 'Disemak Guru') return 'text-[#156C47]';
  if (status === 'Perlu Semakan') return 'text-red-700';
  return 'text-[#9A7417]';
}

export function DashboardPage({ onQuickAddTasmik }: DashboardPageProps) {
  const {
    currentUser,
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
    initializeSchoolStructure,
    refreshData,
    addHomeReading,
    reviewHomeReading,
    refreshHomeReadings,
  } = useTasmik();

  const navigate = useNavigate();
  const role = currentUser?.role || Role.STUDENT;
  const activeSession = academicSessions.find((s) => s.aktif);

  const myStudent = useMemo(() => {
    if (role !== Role.STUDENT) return undefined;
    return (
      students.find((s) => s.uid === currentUser?.uid || s.id === currentUser?.studentId) ||
      students[0]
    );
  }, [role, students, currentUser]);

  // Student Home Reading Form State
  const todayStr = new Date().toISOString().slice(0, 10);
  const [selectedStudentId, setSelectedStudentId] = useState<string>('');
  const [studentNameInput, setStudentNameInput] = useState<string>('');
  const [classNameInput, setClassNameInput] = useState<string>('');
  const [tarikh, setTarikh] = useState<string>(todayStr);
  const [jenisBacaan, setJenisBacaan] = useState<JenisBacaan>('Al-Quran');
  const [tahapIqra, setTahapIqra] = useState<string>('Iqra 1');
  const [juzuk, setJuzuk] = useState<number>(1);
  const [surah, setSurah] = useState<string>('Al-Fatihah');
  const [ayatMula, setAyatMula] = useState<number>(1);
  const [ayatTamat, setAyatTamat] = useState<number>(7);
  const [tempohMinit, setTempohMinit] = useState<number>(15);
  const [catatanMurid, setCatatanMurid] = useState<string>('');
  const [savingHome, setSavingHome] = useState<boolean>(false);

  // Sync student prefill when profile loads
  useEffect(() => {
    if (role !== Role.STUDENT) return;
    if (myStudent && !selectedStudentId && !studentNameInput) {
      setSelectedStudentId(myStudent.id);
      setStudentNameInput(myStudent.nama);
      setClassNameInput(myStudent.namaKelas || '');
      if (myStudent.tahapSemasa.startsWith('Iqra')) {
        setJenisBacaan('Iqra');
        setTahapIqra(myStudent.tahapSemasa);
      } else {
        setJenisBacaan('Al-Quran');
        setJuzuk(myStudent.juzukSemasa || 1);
      }
      if (myStudent.surahSemasa) {
        setSurah(myStudent.surahSemasa);
      }
    }
  }, [role, myStudent, selectedStudentId, studentNameInput]);

  const handleSelectStudentProfile = (id: string) => {
    setSelectedStudentId(id);
    if (id === '__CUSTOM__') {
      setStudentNameInput('');
      setClassNameInput('');
      return;
    }
    const found = students.find((s) => s.id === id);
    if (found) {
      setStudentNameInput(found.nama);
      setClassNameInput(found.namaKelas || '');
      if (found.surahSemasa) setSurah(found.surahSemasa);
    }
  };

  const handleSubmitHomeReading = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingHome(true);
    const resolvedStudent =
      selectedStudentId && selectedStudentId !== '__CUSTOM__'
        ? students.find((s) => s.id === selectedStudentId)
        : undefined;
    const ok = await addHomeReading({
      studentId: resolvedStudent?.id,
      studentName: studentNameInput.trim() || resolvedStudent?.nama || currentUser?.nama || 'Murid',
      className: classNameInput.trim() || resolvedStudent?.namaKelas || undefined,
      tarikh,
      jenisBacaan,
      tahapIqra: jenisBacaan === 'Iqra' ? tahapIqra : undefined,
      juzuk: jenisBacaan === 'Iqra' ? 0 : juzuk,
      surah,
      ayatMula,
      ayatTamat,
      tempohMinit,
      catatanMurid: catatanMurid.trim() || undefined,
    });
    setSavingHome(false);
    if (ok) {
      setCatatanMurid('');
    }
  };

  // Teacher/Admin Home Reading Review Modal State
  const [reviewingItem, setReviewingItem] = useState<HomeReading | null>(null);
  const [reviewStatus, setReviewStatus] = useState<HomeReadingStatus>('Disemak Guru');
  const [reviewNotes, setReviewNotes] = useState<string>('');
  const [savingReview, setSavingReview] = useState<boolean>(false);
  const [refreshingHome, setRefreshingHome] = useState<boolean>(false);

  const openReviewModal = (item: HomeReading) => {
    setReviewingItem(item);
    setReviewStatus(item.statusSemakan === 'Perlu Semakan' ? 'Perlu Semakan' : 'Disemak Guru');
    setReviewNotes(item.ulasanGuru || '');
  };

  const handleSaveReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewingItem) return;
    setSavingReview(true);
    const ok = await reviewHomeReading(reviewingItem.id, reviewStatus, reviewNotes);
    setSavingReview(false);
    if (ok) {
      setReviewingItem(null);
    }
  };

  const handleManualRefreshHome = async () => {
    setRefreshingHome(true);
    await refreshHomeReadings();
    setRefreshingHome(false);
  };

  const scopedRecords = useMemo(() => {
    if (role === Role.STUDENT && myStudent) {
      return tasmikRecords.filter((r) => r.studentId === myStudent.id || r.studentUid === currentUser?.uid);
    }
    return tasmikRecords;
  }, [role, tasmikRecords, myStudent, currentUser?.uid]);

  const scopedEvaluations = useMemo(() => {
    if (role === Role.STUDENT && myStudent) {
      return evaluations.filter((e) => e.studentId === myStudent.id || e.studentUid === currentUser?.uid);
    }
    return evaluations;
  }, [role, evaluations, myStudent, currentUser?.uid]);

  const pendingHomeReadings = useMemo(
    () => homeReadings.filter((hr) => hr.statusSemakan === 'Menunggu Semakan Guru'),
    [homeReadings]
  );

  const stats = useMemo(() => {
    const activeStudents = students.filter((s) => s.aktif);
    const alQuranCount = activeStudents.filter((s) => s.tahapSemasa === 'Al-Quran').length;
    const iqraCount = activeStudents.length - alQuranCount;
    const avgScore =
      scopedRecords.length > 0
        ? Math.round(
            scopedRecords.reduce(
              (acc, r) => acc + (r.skorTajwid + r.skorKelancaran + r.skorMakhraj) / 3,
              0
            ) / scopedRecords.length
          )
        : 0;
    const needsGuidance = scopedRecords.filter(
      (r) => r.tahapPenguasaan === 'Perlu Bimbingan' || r.statusSemakan === 'Ulang Bacaan'
    );
    return {
      totalStudents: activeStudents.length,
      totalTeachers: teachers.filter((t) => t.aktif).length,
      alQuranCount,
      iqraCount,
      totalRecords: scopedRecords.length,
      avgScore,
      needsGuidance,
    };
  }, [students, teachers, scopedRecords]);

  // Student Dashboard View
  if (role === Role.STUDENT) {
    const latestEval = scopedEvaluations[0];
    return (
      <div className="space-y-8">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium text-[#5E736B]">
              {schoolSettings.namaSekolah} · {activeSession?.namaSesi || 'Sesi Semasa'}
            </p>
            <h1 className="mt-1 font-display text-2xl font-bold text-[#0B3B2E]">
              Assalamualaikum, {myStudent?.nama || currentUser?.nama}
            </h1>
          </div>
          <button
            type="button"
            onClick={() => navigate('/sejarah-tasmik')}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#D4E0DA] bg-white px-4 py-2 text-xs font-semibold text-[#0B3B2E] hover:bg-[#F3F7F5] whitespace-nowrap shrink-0"
          >
            <span>Lihat Sejarah Penuh</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Primary KPI Strip */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-[#DCE5E0] bg-white p-5">
            <p className="text-xs font-medium text-[#5D736B]">Tahap Semasa</p>
            <p className="mt-2 font-display text-2xl font-bold text-[#0B3B2E]">
              {myStudent?.tahapSemasa || 'Belum Direkod'}
            </p>
            <p className="mt-1 text-xs text-[#60756D]">
              {myStudent?.namaKelas || 'Kelas belum ditetapkan'}
            </p>
          </div>

          <div className="rounded-xl border border-[#DCE5E0] bg-white p-5">
            <p className="text-xs font-medium text-[#5D736B]">Surah & Ayat Terkini</p>
            <p className="mt-2 font-display text-2xl font-bold text-[#0B3B2E] truncate">
              {myStudent?.surahSemasa || '-'}
            </p>
            <p className="mt-1 text-xs text-[#60756D] tabular-nums">
              {myStudent?.juzukSemasa ? `Juzuk ${myStudent.juzukSemasa} · ` : ''}
              Ayat {myStudent?.ayatSemasa ?? 0}
            </p>
          </div>

          <div className="rounded-xl border border-[#DCE5E0] bg-white p-5">
            <p className="text-xs font-medium text-[#5D736B]">Purata Skor Bacaan</p>
            <p className="mt-2 font-mono text-2xl font-bold text-[#0B3B2E] tabular-nums">
              {stats.avgScore}%
            </p>
            <p className="mt-1 text-xs text-[#60756D] tabular-nums">
              Berdasarkan {stats.totalRecords} sesi tasmik
            </p>
          </div>

          <div className="rounded-xl border border-[#DCE5E0] bg-white p-5">
            <p className="text-xs font-medium text-[#5D736B]">Penilaian Terkini</p>
            <p className="mt-2 font-display text-2xl font-bold text-[#0B3B2E] tabular-nums">
              {latestEval ? `Gred ${latestEval.gredKeseluruhan}` : 'Tiada'}
            </p>
            <p className="mt-1 text-xs text-[#60756D]">
              {latestEval ? latestEval.tempohPenilaian : 'Menunggu penilaian guru'}
            </p>
          </div>
        </div>

        {/* Home Reading Recorder + History (Cross-Device Sync) */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="rounded-xl border border-[#DCE5E0] bg-white lg:col-span-7">
            <div className="flex items-center justify-between border-b border-[#E7EEEA] px-6 py-4">
              <div className="flex items-center gap-2.5">
                <Home className="h-4 w-4 text-[#C59B27]" />
                <div>
                  <h2 className="font-display text-base font-bold text-[#0B3B2E]">
                    Rekod Bacaan di Rumah
                  </h2>
                  <p className="text-[11px] text-[#5E736B]">
                    Simpan bacaan kendiri di rumah untuk disemak oleh guru pada peranti guru.
                  </p>
                </div>
              </div>
            </div>

            <form onSubmit={handleSubmitHomeReading} className="space-y-4 p-6">
              {students.length > 0 && (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#233830]">
                    Pilih Profil Murid
                  </label>
                  <select
                    value={selectedStudentId || '__CUSTOM__'}
                    onChange={(e) => handleSelectStudentProfile(e.target.value)}
                    className="min-h-[44px] w-full rounded-lg border border-[#D4E0DA] bg-[#FAFDFB] px-3 py-2 text-sm text-[#0B3B2E] focus:border-[#0B3B2E] focus:bg-white focus:outline-none"
                  >
                    {students.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.nama} {s.namaKelas ? `(${s.namaKelas})` : ''}
                      </option>
                    ))}
                    <option value="__CUSTOM__">Masukkan nama murid secara manual...</option>
                  </select>
                </div>
              )}

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#233830]">
                    Nama Murid
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={120}
                    value={studentNameInput}
                    onChange={(e) => setStudentNameInput(e.target.value)}
                    placeholder="Contoh: Muhammad Aiman bin Ali"
                    className="min-h-[44px] w-full rounded-lg border border-[#D4E0DA] bg-[#FAFDFB] px-3 py-2 text-sm text-[#0B3B2E] focus:border-[#0B3B2E] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#233830]">
                    Kelas
                  </label>
                  <input
                    type="text"
                    maxLength={80}
                    value={classNameInput}
                    onChange={(e) => setClassNameInput(e.target.value)}
                    placeholder="Contoh: 4 Al-Farabi"
                    className="min-h-[44px] w-full rounded-lg border border-[#D4E0DA] bg-[#FAFDFB] px-3 py-2 text-sm text-[#0B3B2E] focus:border-[#0B3B2E] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#233830]">
                    Tarikh Bacaan
                  </label>
                  <input
                    type="date"
                    required
                    value={tarikh}
                    onChange={(e) => setTarikh(e.target.value)}
                    className="min-h-[44px] w-full rounded-lg border border-[#D4E0DA] bg-[#FAFDFB] px-3 py-2 font-mono text-sm text-[#0B3B2E] focus:border-[#0B3B2E] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#233830]">
                    Jenis Bacaan
                  </label>
                  <select
                    value={jenisBacaan}
                    onChange={(e) => setJenisBacaan(e.target.value as JenisBacaan)}
                    className="min-h-[44px] w-full rounded-lg border border-[#D4E0DA] bg-[#FAFDFB] px-3 py-2 text-sm text-[#0B3B2E] focus:border-[#0B3B2E] focus:bg-white focus:outline-none"
                  >
                    <option value="Al-Quran">Al-Quran</option>
                    <option value="Iqra">Iqra</option>
                    <option value="Hafazan">Hafazan</option>
                  </select>
                </div>
                {jenisBacaan === 'Iqra' ? (
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-[#233830]">
                      Tahap Iqra
                    </label>
                    <select
                      value={tahapIqra}
                      onChange={(e) => setTahapIqra(e.target.value)}
                      className="min-h-[44px] w-full rounded-lg border border-[#D4E0DA] bg-[#FAFDFB] px-3 py-2 text-sm text-[#0B3B2E] focus:border-[#0B3B2E] focus:bg-white focus:outline-none"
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
                    <label className="mb-1.5 block text-xs font-semibold text-[#233830]">
                      Juzuk (1–30)
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={juzuk}
                      onChange={(e) => setJuzuk(Number(e.target.value))}
                      className="min-h-[44px] w-full rounded-lg border border-[#D4E0DA] bg-[#FAFDFB] px-3 py-2 font-mono text-sm text-[#0B3B2E] tabular-nums focus:border-[#0B3B2E] focus:bg-white focus:outline-none"
                    />
                  </div>
                )}
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold text-[#233830]">
                    {jenisBacaan === 'Iqra' ? 'Surah / Bahagian' : 'Surah'}
                  </label>
                  <select
                    value={surah}
                    onChange={(e) => setSurah(e.target.value)}
                    className="min-h-[44px] w-full rounded-lg border border-[#D4E0DA] bg-[#FAFDFB] px-3 py-2 text-sm text-[#0B3B2E] focus:border-[#0B3B2E] focus:bg-white focus:outline-none"
                  >
                    {SURAH_LIST.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#233830]">
                    {jenisBacaan === 'Iqra' ? 'Muka Surat Mula' : 'Ayat Mula'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={300}
                    value={ayatMula}
                    onChange={(e) => setAyatMula(Number(e.target.value))}
                    className="min-h-[44px] w-full rounded-lg border border-[#D4E0DA] bg-[#FAFDFB] px-3 py-2 font-mono text-sm text-[#0B3B2E] tabular-nums focus:border-[#0B3B2E] focus:bg-white focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#233830]">
                    {jenisBacaan === 'Iqra' ? 'Muka Surat Tamat' : 'Ayat Tamat'}
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={300}
                    value={ayatTamat}
                    onChange={(e) => setAyatTamat(Number(e.target.value))}
                    className="min-h-[44px] w-full rounded-lg border border-[#D4E0DA] bg-[#FAFDFB] px-3 py-2 font-mono text-sm text-[#0B3B2E] tabular-nums focus:border-[#0B3B2E] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[#233830]">
                    Tempoh Bacaan (Minit)
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={240}
                    value={tempohMinit}
                    onChange={(e) => setTempohMinit(Number(e.target.value))}
                    className="min-h-[44px] w-full rounded-lg border border-[#D4E0DA] bg-[#FAFDFB] px-3 py-2 font-mono text-sm text-[#0B3B2E] tabular-nums focus:border-[#0B3B2E] focus:bg-white focus:outline-none"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1.5 block text-xs font-semibold text-[#233830]">
                    Catatan Murid / Ibu Bapa (Pilihan)
                  </label>
                  <input
                    type="text"
                    maxLength={500}
                    value={catatanMurid}
                    onChange={(e) => setCatatanMurid(e.target.value)}
                    placeholder="Contoh: Disemak oleh ibu selepas solat Maghrib"
                    className="min-h-[44px] w-full rounded-lg border border-[#D4E0DA] bg-[#FAFDFB] px-3 py-2 text-sm text-[#0B3B2E] focus:border-[#0B3B2E] focus:bg-white focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-3 pt-1 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-[#5E736B]">
                  Rekod akan dihantar terus untuk semakan guru tasmik.
                </p>
                <button
                  type="submit"
                  disabled={savingHome}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg bg-[#0B3B2E] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#114D3C] disabled:opacity-60 whitespace-nowrap"
                >
                  <Send className="h-4 w-4 text-[#E6C567]" />
                  <span>{savingHome ? 'Menyimpan...' : 'Simpan Bacaan di Rumah'}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Student Home Reading List */}
          <div className="rounded-xl border border-[#DCE5E0] bg-white lg:col-span-5 flex flex-col">
            <div className="flex items-center justify-between border-b border-[#E7EEEA] px-6 py-4">
              <div>
                <h2 className="font-display text-base font-bold text-[#0B3B2E]">
                  Rekod Bacaan di Rumah Saya
                </h2>
                <p className="text-[11px] text-[#5E736B] tabular-nums">
                  {homeReadings.length} rekod dihantar
                </p>
              </div>
              {!firebaseReady && (
                <button
                  type="button"
                  onClick={handleManualRefreshHome}
                  disabled={refreshingHome}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#D4E0DA] bg-white px-3 py-1.5 text-xs font-semibold text-[#0B3B2E] hover:bg-[#F3F7F5]"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${refreshingHome ? 'animate-spin' : ''}`} />
                  <span>Segarkan</span>
                </button>
              )}
            </div>

            {homeReadings.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center p-8 text-center">
                <BookOpen className="h-7 w-7 text-[#9CB2A9]" />
                <p className="mt-2 text-sm font-medium text-[#0B3B2E]">
                  Belum ada rekod bacaan di rumah
                </p>
                <p className="mt-1 text-xs text-[#5E736B]">
                  Isi borang di sebelah untuk merekod bacaan harian anda bersama keluarga.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-[#EDF2EF] max-h-[520px] overflow-y-auto">
                {homeReadings.slice(0, 10).map((hr) => (
                  <div key={hr.id} className="px-6 py-4 space-y-1.5">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-sm font-semibold text-[#0B3B2E]">{hr.studentName}</p>
                        <p className="text-xs text-[#5E736B] tabular-nums">
                          {hr.tarikh} · {hr.jenisBacaan}
                          {hr.tahapIqra ? ` (${hr.tahapIqra})` : hr.juzuk > 0 ? ` · Juzuk ${hr.juzuk}` : ''}
                        </p>
                      </div>
                      <span className={`text-xs font-semibold whitespace-nowrap ${homeStatusColor(hr.statusSemakan)}`}>
                        {hr.statusSemakan}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-[#21352D] tabular-nums">
                      {hr.surah} ({hr.jenisBacaan === 'Iqra' ? 'M/S' : 'Ayat'} {hr.ayatMula}–{hr.ayatTamat}) ·{' '}
                      <span className="text-[#5E736B]">{hr.tempohMinit} minit</span>
                    </p>
                    {hr.catatanMurid && (
                      <p className="text-xs text-[#4C6159]">Catatan: {hr.catatanMurid}</p>
                    )}
                    {hr.ulasanGuru && (
                      <div className="rounded-lg border border-[#DCE5E0] bg-[#F7FAF8] px-3 py-2 text-xs text-[#0B3B2E]">
                        <span className="font-semibold">
                          Ulasan {hr.disemakOlehNama || 'Guru'}:
                        </span>{' '}
                        {hr.ulasanGuru}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Recent Records */}
        <div className="rounded-xl border border-[#DCE5E0] bg-white">
          <div className="flex items-center justify-between border-b border-[#E7EEEA] px-6 py-4">
            <h2 className="font-display text-base font-bold text-[#0B3B2E]">
              Rekod Tasmik Sekolah Terkini Anda
            </h2>
            <button
              type="button"
              onClick={() => navigate('/rekod-tasmik')}
              className="text-xs font-semibold text-[#0B3B2E] hover:underline"
            >
              Semua Rekod
            </button>
          </div>
          {scopedRecords.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#5E736B]">
              Belum ada rekod tasmik dipaparkan untuk akaun anda.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[#E7EEEA] bg-[#F8FAF9] text-xs font-medium text-[#556B63]">
                  <tr>
                    <th className="px-6 py-3">Tarikh</th>
                    <th className="px-6 py-3">Bacaan</th>
                    <th className="px-6 py-3">Surah & Ayat</th>
                    <th className="px-6 py-3 text-right">Tajwid</th>
                    <th className="px-6 py-3 text-right">Kelancaran</th>
                    <th className="px-6 py-3">Penguasaan</th>
                    <th className="px-6 py-3">Catatan Guru</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EDF2EF]">
                  {scopedRecords.slice(0, 6).map((rec) => (
                    <tr key={rec.id} className="hover:bg-[#FAFDFB]">
                      <td className="px-6 py-3.5 font-mono text-xs text-[#4C6159] tabular-nums whitespace-nowrap">
                        {rec.tarikh}
                      </td>
                      <td className="px-6 py-3.5 text-xs font-medium text-[#0B3B2E]">
                        {rec.jenisBacaan}
                        {rec.tahapIqra ? ` · ${rec.tahapIqra}` : rec.juzuk > 0 ? ` · Juzuk ${rec.juzuk}` : ''}
                      </td>
                      <td className="px-6 py-3.5 text-xs text-[#243B32] tabular-nums">
                        {rec.surah} ({rec.ayatMula}–{rec.ayatTamat})
                      </td>
                      <td className="px-6 py-3.5 text-right font-mono text-xs tabular-nums">
                        {rec.skorTajwid}%
                      </td>
                      <td className="px-6 py-3.5 text-right font-mono text-xs tabular-nums">
                        {rec.skorKelancaran}%
                      </td>
                      <td className="px-6 py-3.5 text-xs font-medium text-[#0B3B2E]">
                        {rec.tahapPenguasaan}
                      </td>
                      <td className="px-6 py-3.5 text-xs text-[#556B63] max-w-xs truncate">
                        {rec.catatanGuru || '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Admin & Teacher Dashboard View
  return (
    <div className="space-y-8">
      {/* Header Row */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-xs font-medium text-[#5E736B]">
            {schoolSettings.namaSekolah} · {activeSession?.namaSesi || 'Tiada Sesi Aktif'}
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#0B3B2E]">
            {role === Role.ADMIN ? 'Ringkasan Pengurusan e-Tasmik' : 'Dashboard Guru Tasmik'}
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {role === Role.ADMIN && firebaseReady && academicSessions.length === 0 && (
            <button
              type="button"
              onClick={initializeSchoolStructure}
              disabled={loadingData}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#C59B27] bg-[#FBF6E8] px-4 py-2 text-xs font-semibold text-[#6B4F0D] hover:bg-[#F5E9C8] disabled:opacity-50 whitespace-nowrap"
            >
              <Database className="h-3.5 w-3.5" />
              <span>{loadingData ? 'Mengaktifkan...' : 'Aktifkan Sesi 2027 & Kelas Asas'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => refreshData()}
            disabled={loadingData}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg border border-[#D4E0DA] bg-white px-4 py-2 text-xs font-semibold text-[#0B3B2E] hover:bg-[#F3F7F5] disabled:opacity-50 whitespace-nowrap"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin' : ''}`} />
            <span>Segarkan Data</span>
          </button>
          <button
            type="button"
            onClick={() => onQuickAddTasmik()}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-[#0B3B2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#114D3C] whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5 text-[#E6C567]" />
            <span>Rekod Tasmik Baharu</span>
          </button>
        </div>
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-[#DCE5E0] bg-white p-5">
          <div className="flex items-center justify-between text-[#5D736B]">
            <span className="text-xs font-medium">Murid Aktif</span>
            <GraduationCap className="h-4 w-4 text-[#C59B27]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-[#0B3B2E] tabular-nums">
            {stats.totalStudents}
          </p>
          <p className="mt-1 text-xs text-[#60756D] tabular-nums">
            Al-Quran {stats.alQuranCount} · Iqra {stats.iqraCount}
          </p>
        </div>

        <div className="rounded-xl border border-[#DCE5E0] bg-white p-5">
          <div className="flex items-center justify-between text-[#5D736B]">
            <span className="text-xs font-medium">Sesi Tasmik Direkod</span>
            <ClipboardList className="h-4 w-4 text-[#C59B27]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-[#0B3B2E] tabular-nums">
            {stats.totalRecords}
          </p>
          <p className="mt-1 text-xs text-[#60756D] tabular-nums">
            Merangkumi {classes.length} kelas aktif
          </p>
        </div>

        <div className="rounded-xl border border-[#DCE5E0] bg-white p-5">
          <div className="flex items-center justify-between text-[#5D736B]">
            <span className="text-xs font-medium">Purata Skor Penguasaan</span>
            <Award className="h-4 w-4 text-[#C59B27]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-[#0B3B2E] tabular-nums">
            {stats.avgScore}%
          </p>
          <p className="mt-1 text-xs text-[#60756D]">
            Tajwid, kelancaran & makhraj
          </p>
        </div>

        <div className="rounded-xl border border-[#DCE5E0] bg-white p-5">
          <div className="flex items-center justify-between text-[#5D736B]">
            <span className="text-xs font-medium">
              {role === Role.ADMIN ? 'Guru Tasmik Aktif' : 'Bacaan Rumah Menunggu'}
            </span>
            <Users className="h-4 w-4 text-[#C59B27]" />
          </div>
          <p className="mt-2 font-mono text-2xl font-bold text-[#0B3B2E] tabular-nums">
            {role === Role.ADMIN ? stats.totalTeachers : pendingHomeReadings.length}
          </p>
          <p className="mt-1 text-xs text-[#60756D] tabular-nums">
            {role === Role.ADMIN
              ? `${pendingHomeReadings.length} bacaan rumah menunggu semakan`
              : `${homeReadings.length} jumlah rekod bacaan di rumah`}
          </p>
        </div>
      </div>

      {/* Main Split: Class Mastery & Attention Queue */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="rounded-xl border border-[#DCE5E0] bg-white lg:col-span-2">
          <div className="flex items-center justify-between border-b border-[#E7EEEA] px-6 py-4">
            <h2 className="font-display text-base font-bold text-[#0B3B2E]">
              Pencapaian Mengikut Kelas
            </h2>
            <button
              type="button"
              onClick={() => navigate('/kelas')}
              className="text-xs font-semibold text-[#0B3B2E] hover:underline"
            >
              Urus Kelas
            </button>
          </div>
          {classes.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#5E736B]">
              Tiada kelas didaftarkan lagi.
            </div>
          ) : (
            <div className="divide-y divide-[#EDF2EF]">
              {classes.map((cls) => {
                const clsStudents = students.filter((s) => s.classId === cls.id);
                const clsQuran = clsStudents.filter((s) => s.tahapSemasa === 'Al-Quran').length;
                const pct = clsStudents.length > 0 ? Math.round((clsQuran / clsStudents.length) * 100) : 0;
                const guru = teachers.find((t) => t.id === cls.guruKelasId);
                return (
                  <div key={cls.id} className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0B3B2E]">{cls.namaKelas}</p>
                      <p className="text-xs text-[#5E736B]">
                        Tahun {cls.tahun} · {guru?.nama || 'Guru belum ditetapkan'} ·{' '}
                        <span className="tabular-nums">{clsStudents.length} murid</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-4 sm:w-64">
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-[#E9F0EC]">
                        <div
                          className="h-full rounded-full bg-[#0B3B2E]"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <span className="w-24 text-right font-mono text-xs text-[#2B433A] tabular-nums">
                        {pct}% Al-Quran
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="rounded-xl border border-[#DCE5E0] bg-white">
          <div className="flex items-center justify-between border-b border-[#E7EEEA] px-6 py-4">
            <h2 className="font-display text-base font-bold text-[#0B3B2E]">
              Tindakan Susulan
            </h2>
            <span className="font-mono text-xs text-[#5E736B] tabular-nums">
              {stats.needsGuidance.length} kes
            </span>
          </div>
          {stats.needsGuidance.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-8 text-center">
              <CheckCircle2 className="h-7 w-7 text-[#156C47]" />
              <p className="mt-2 text-sm font-medium text-[#0B3B2E]">Tiada kes tertunggak</p>
              <p className="mt-1 text-xs text-[#5E736B]">
                Semua bacaan terkini berada pada tahap baik atau cemerlang.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-[#EDF2EF]">
              {stats.needsGuidance.slice(0, 5).map((rec) => (
                <div key={rec.id} className="px-6 py-4">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-[#0B3B2E]">{rec.studentName}</p>
                    <span className="inline-flex items-center gap-1 text-xs font-medium text-amber-800 whitespace-nowrap">
                      <AlertCircle className="h-3.5 w-3.5" />
                      {rec.statusSemakan}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-[#5E736B]">
                    {rec.surah} (Ayat {rec.ayatMula}–{rec.ayatTamat}) · {rec.tarikh}
                  </p>
                  {rec.catatanGuru && (
                    <p className="mt-1.5 text-xs text-[#31473E] line-clamp-2">{rec.catatanGuru}</p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Cross-Device Home Reading Review Queue */}
      <div className="rounded-xl border border-[#DCE5E0] bg-white">
        <div className="flex flex-col gap-3 border-b border-[#E7EEEA] px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <Home className="h-4 w-4 text-[#C59B27]" />
            <div>
              <h2 className="font-display text-base font-bold text-[#0B3B2E]">
                Bacaan Murid di Rumah
              </h2>
              <p className="text-xs text-[#5E736B] tabular-nums">
                {pendingHomeReadings.length} menunggu semakan · {homeReadings.length} jumlah rekod daripada peranti murid
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {!firebaseReady && (
              <button
                type="button"
                onClick={handleManualRefreshHome}
                disabled={refreshingHome}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#D4E0DA] bg-white px-3 py-1.5 text-xs font-semibold text-[#0B3B2E] hover:bg-[#F3F7F5]"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${refreshingHome ? 'animate-spin' : ''}`} />
                <span>Muat Semula</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => navigate('/rekod-tasmik?tab=rumah')}
              className="inline-flex min-h-[38px] items-center gap-1 text-xs font-semibold text-[#0B3B2E] hover:underline"
            >
              <span>Lihat Semua</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {homeReadings.length === 0 ? (
          <div className="p-8 text-center text-sm text-[#5E736B]">
            Belum ada bacaan di rumah dihantar oleh murid setakat ini.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E7EEEA] bg-[#F8FAF9] text-xs font-medium text-[#556B63]">
                <tr>
                  <th className="px-6 py-3">Tarikh</th>
                  <th className="px-6 py-3">Murid & Kelas</th>
                  <th className="px-6 py-3">Bacaan & Surah</th>
                  <th className="px-6 py-3 text-right">Tempoh</th>
                  <th className="px-6 py-3">Catatan / Ulasan</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3 text-right">Semakan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF2EF]">
                {homeReadings.slice(0, 6).map((hr) => (
                  <tr key={hr.id} className="hover:bg-[#FAFDFB]">
                    <td className="px-6 py-3.5 font-mono text-xs text-[#4C6159] tabular-nums whitespace-nowrap">
                      {hr.tarikh}
                    </td>
                    <td className="px-6 py-3.5">
                      <p className="text-xs font-semibold text-[#0B3B2E]">{hr.studentName}</p>
                      <p className="text-[11px] text-[#60756D]">{hr.className || '-'}</p>
                    </td>
                    <td className="px-6 py-3.5 text-xs text-[#2B433A] tabular-nums">
                      <p className="font-medium">
                        {hr.jenisBacaan}
                        {hr.tahapIqra ? ` · ${hr.tahapIqra}` : hr.juzuk > 0 ? ` · Juzuk ${hr.juzuk}` : ''}
                      </p>
                      <p className="text-[11px] text-[#60756D]">
                        {hr.surah} ({hr.jenisBacaan === 'Iqra' ? 'M/S' : 'Ayat'} {hr.ayatMula}–{hr.ayatTamat})
                      </p>
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono text-xs text-[#2B433A] tabular-nums whitespace-nowrap">
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3 w-3 text-[#60756D]" />
                        {hr.tempohMinit} min
                      </span>
                    </td>
                    <td className="px-6 py-3.5 text-xs text-[#4C6159] max-w-xs">
                      {hr.catatanMurid && <p className="truncate">{hr.catatanMurid}</p>}
                      {hr.ulasanGuru && (
                        <p className="mt-0.5 text-[11px] font-medium text-[#156C47] truncate">
                          Ulasan: {hr.ulasanGuru}
                        </p>
                      )}
                      {!hr.catatanMurid && !hr.ulasanGuru && '-'}
                    </td>
                    <td className="px-6 py-3.5 text-xs font-semibold whitespace-nowrap">
                      <span className={homeStatusColor(hr.statusSemakan)}>{hr.statusSemakan}</span>
                    </td>
                    <td className="px-6 py-3.5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openReviewModal(hr)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#D4E0DA] bg-white px-3 py-1.5 text-xs font-semibold text-[#0B3B2E] hover:bg-[#F3F7F5]"
                      >
                        <MessageSquare className="h-3.5 w-3.5 text-[#C59B27]" />
                        <span>{hr.statusSemakan === 'Menunggu Semakan Guru' ? 'Semak' : 'Kemas Kini'}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Recent Tasmik Log Table */}
      <div className="rounded-xl border border-[#DCE5E0] bg-white">
        <div className="flex items-center justify-between border-b border-[#E7EEEA] px-6 py-4">
          <div className="flex items-center gap-2">
            <BookOpen className="h-4 w-4 text-[#C59B27]" />
            <h2 className="font-display text-base font-bold text-[#0B3B2E]">
              Aktiviti Tasmik Terkini
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/rekod-tasmik')}
            className="text-xs font-semibold text-[#0B3B2E] hover:underline"
          >
            Lihat Semua Rekod
          </button>
        </div>

        {scopedRecords.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm font-medium text-[#0B3B2E]">Belum ada rekod tasmik direkodkan</p>
            <p className="mt-1 text-xs text-[#5E736B]">
              {students.length === 0
                ? 'Mulakan dengan mendaftarkan murid di menu Pengurusan Murid sebelum merekod bacaan tasmik.'
                : 'Klik butang di bawah untuk merekod sesi bacaan tasmik pertama.'}
            </p>
            <button
              type="button"
              onClick={() => (students.length === 0 ? navigate('/murid') : onQuickAddTasmik())}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-[#0B3B2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#114D3C]"
            >
              <Plus className="h-3.5 w-3.5 text-[#E6C567]" />
              <span>{students.length === 0 ? 'Daftar Murid Sekarang' : 'Tambah Rekod Pertama'}</span>
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E7EEEA] bg-[#F8FAF9] text-xs font-medium text-[#556B63]">
                <tr>
                  <th className="px-6 py-3">Tarikh</th>
                  <th className="px-6 py-3">Nama Murid</th>
                  <th className="px-6 py-3">Tahap / Surah</th>
                  <th className="px-6 py-3 text-right">Tajwid</th>
                  <th className="px-6 py-3 text-right">Kelancaran</th>
                  <th className="px-6 py-3">Penguasaan</th>
                  <th className="px-6 py-3">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF2EF]">
                {scopedRecords.slice(0, 7).map((rec) => (
                  <tr key={rec.id} className="hover:bg-[#FAFDFB]">
                    <td className="px-6 py-3.5 font-mono text-xs text-[#4C6159] tabular-nums whitespace-nowrap">
                      {rec.tarikh}
                    </td>
                    <td className="px-6 py-3.5 text-xs font-semibold text-[#0B3B2E]">
                      {rec.studentName}
                    </td>
                    <td className="px-6 py-3.5 text-xs text-[#2B433A] tabular-nums">
                      {rec.jenisBacaan === 'Iqra'
                        ? `${rec.tahapIqra || 'Iqra'} · ${rec.surah}`
                        : `${rec.surah} (${rec.ayatMula}–${rec.ayatTamat})`}
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono text-xs tabular-nums">
                      {rec.skorTajwid}%
                    </td>
                    <td className="px-6 py-3.5 text-right font-mono text-xs tabular-nums">
                      {rec.skorKelancaran}%
                    </td>
                    <td className="px-6 py-3.5 text-xs font-medium text-[#0B3B2E]">
                      {rec.tahapPenguasaan}
                    </td>
                    <td className="px-6 py-3.5 text-xs font-medium">
                      <span
                        className={
                          rec.statusSemakan === 'Disahkan'
                            ? 'text-[#156C47]'
                            : rec.statusSemakan === 'Ulang Bacaan'
                            ? 'text-red-700'
                            : 'text-[#9A7417]'
                        }
                      >
                        {rec.statusSemakan}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Teacher Review Modal */}
      {reviewingItem && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#06281E]/60 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-[#D4E0DA] bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E7EEEA] px-6 py-4">
              <div>
                <h3 className="font-display text-base font-bold text-[#0B3B2E]">
                  Semakan Bacaan di Rumah
                </h3>
                <p className="text-xs text-[#5E736B]">
                  {reviewingItem.studentName}
                  {reviewingItem.className ? ` · ${reviewingItem.className}` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setReviewingItem(null)}
                className="rounded-lg p-1.5 text-[#5E736B] hover:bg-[#F3F7F5]"
                aria-label="Tutup"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveReview} className="space-y-4 p-6">
              <div className="rounded-xl border border-[#DCE5E0] bg-[#F8FAF9] p-4 space-y-1 text-xs text-[#2B433A]">
                <p className="font-semibold text-[#0B3B2E] tabular-nums">
                  {reviewingItem.surah} ({reviewingItem.jenisBacaan === 'Iqra' ? 'M/S' : 'Ayat'}{' '}
                  {reviewingItem.ayatMula}–{reviewingItem.ayatTamat}) · {reviewingItem.tempohMinit} minit
                </p>
                <p className="text-[#5E736B] tabular-nums">
                  Tarikh: {reviewingItem.tarikh} · {reviewingItem.jenisBacaan}
                  {reviewingItem.tahapIqra
                    ? ` (${reviewingItem.tahapIqra})`
                    : reviewingItem.juzuk > 0
                    ? ` · Juzuk ${reviewingItem.juzuk}`
                    : ''}
                </p>
                {reviewingItem.catatanMurid && (
                  <p className="pt-1 text-[#21352D]">Catatan Murid: {reviewingItem.catatanMurid}</p>
                )}
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#233830]">
                  Status Semakan Guru
                </label>
                <select
                  value={reviewStatus}
                  onChange={(e) => setReviewStatus(e.target.value as HomeReadingStatus)}
                  className="min-h-[44px] w-full rounded-lg border border-[#D4E0DA] bg-[#FAFDFB] px-3 py-2 text-sm text-[#0B3B2E] focus:border-[#0B3B2E] focus:bg-white focus:outline-none"
                >
                  <option value="Disemak Guru">Disemak Guru</option>
                  <option value="Perlu Semakan">Perlu Semakan / Ulang Bacaan</option>
                  <option value="Menunggu Semakan Guru">Menunggu Semakan Guru</option>
                </select>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-[#233830]">
                  Ulasan Guru Tasmik
                </label>
                <textarea
                  rows={3}
                  maxLength={500}
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  placeholder="Contoh: Alhamdulillah, teruskan bacaan istiqamah di rumah. Perhatikan panjang mad asli."
                  className="w-full rounded-lg border border-[#D4E0DA] bg-[#FAFDFB] px-3 py-2 text-sm text-[#0B3B2E] focus:border-[#0B3B2E] focus:bg-white focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setReviewingItem(null)}
                  className="min-h-[44px] rounded-lg border border-[#D4E0DA] bg-white px-4 py-2 text-xs font-semibold text-[#2B433A] hover:bg-[#F3F7F5]"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingReview}
                  className="min-h-[44px] rounded-lg bg-[#0B3B2E] px-5 py-2 text-xs font-semibold text-white hover:bg-[#114D3C] disabled:opacity-60"
                >
                  {savingReview ? 'Menyimpan...' : 'Simpan Semakan'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
