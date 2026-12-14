import React, { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Check,
  Clock,
  Home,
  MessageSquare,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useTasmik } from '../context/TasmikContext';
import { HomeReading, HomeReadingStatus, Role, StatusSemakan } from '../types/tasmik';

interface TasmikRecordsPageProps {
  onQuickAddTasmik: (studentId?: string) => void;
}

function homeStatusColor(status: HomeReadingStatus): string {
  if (status === 'Disemak Guru') return 'text-[#156C47]';
  if (status === 'Perlu Semakan') return 'text-red-700';
  return 'text-[#9A7417]';
}

export function TasmikRecordsPage({ onQuickAddTasmik }: TasmikRecordsPageProps) {
  const {
    currentUser,
    tasmikRecords,
    homeReadings,
    classes,
    students,
    firebaseReady,
    updateTasmikRecord,
    deleteTasmikRecord,
    reviewHomeReading,
    deleteHomeReading,
    refreshHomeReadings,
  } = useTasmik();

  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') === 'rumah' ? 'rumah' : 'guru';
  const [activeTab, setActiveTab] = useState<'guru' | 'rumah'>(initialTab);

  const role = currentUser?.role || Role.STUDENT;
  const [search, setSearch] = useState('');
  const [jenisFilter, setJenisFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [homeStatusFilter, setHomeStatusFilter] = useState('ALL');

  const [reviewingItem, setReviewingItem] = useState<HomeReading | null>(null);
  const [reviewStatus, setReviewStatus] = useState<HomeReadingStatus>('Disemak Guru');
  const [reviewNotes, setReviewNotes] = useState<string>('');
  const [savingReview, setSavingReview] = useState<boolean>(false);
  const [refreshingHome, setRefreshingHome] = useState<boolean>(false);

  const myStudent = useMemo(
    () => students.find((s) => s.uid === currentUser?.uid || s.id === currentUser?.studentId),
    [students, currentUser]
  );

  const switchTab = (tab: 'guru' | 'rumah') => {
    setActiveTab(tab);
    if (tab === 'rumah') {
      setSearchParams({ tab: 'rumah' });
    } else {
      setSearchParams({});
    }
  };

  const filtered = useMemo(() => {
    return tasmikRecords.filter((rec) => {
      if (role === Role.STUDENT && myStudent && rec.studentId !== myStudent.id && rec.studentUid !== currentUser?.uid) {
        return false;
      }
      if (jenisFilter !== 'ALL' && rec.jenisBacaan !== jenisFilter) return false;
      if (statusFilter !== 'ALL' && rec.statusSemakan !== statusFilter) return false;
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        rec.studentName.toLowerCase().includes(q) ||
        rec.surah.toLowerCase().includes(q) ||
        (rec.catatanGuru || '').toLowerCase().includes(q)
      );
    });
  }, [tasmikRecords, role, myStudent, currentUser?.uid, jenisFilter, statusFilter, search]);

  const filteredHomeReadings = useMemo(() => {
    return homeReadings.filter((hr) => {
      if (jenisFilter !== 'ALL' && hr.jenisBacaan !== jenisFilter) return false;
      if (homeStatusFilter !== 'ALL' && hr.statusSemakan !== homeStatusFilter) return false;
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        hr.studentName.toLowerCase().includes(q) ||
        (hr.className || '').toLowerCase().includes(q) ||
        hr.surah.toLowerCase().includes(q) ||
        (hr.catatanMurid || '').toLowerCase().includes(q) ||
        (hr.ulasanGuru || '').toLowerCase().includes(q)
      );
    });
  }, [homeReadings, jenisFilter, homeStatusFilter, search]);

  const pendingHomeCount = useMemo(
    () => homeReadings.filter((hr) => hr.statusSemakan === 'Menunggu Semakan Guru').length,
    [homeReadings]
  );

  const handleSetStatus = async (id: string, status: StatusSemakan) => {
    await updateTasmikRecord(id, { statusSemakan: status });
  };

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

  const handleRefreshHome = async () => {
    setRefreshingHome(true);
    await refreshHomeReadings();
    setRefreshingHome(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0B3B2E]">
            {role === Role.STUDENT ? 'Rekod Tasmik Saya' : 'Rekod Tasmik'}
          </h1>
          <p className="mt-1 text-xs text-[#5E736B]">
            Senarai penuh bacaan tasmik di sekolah serta rekod bacaan kendiri murid di rumah.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          {activeTab === 'rumah' && !firebaseReady && (
            <button
              type="button"
              onClick={handleRefreshHome}
              disabled={refreshingHome}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#D4E0DA] bg-white px-3.5 py-2 text-xs font-semibold text-[#0B3B2E] hover:bg-[#F3F7F5]"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshingHome ? 'animate-spin' : ''}`} />
              <span>Muat Semula</span>
            </button>
          )}
          {role !== Role.STUDENT && (
            <button
              type="button"
              onClick={() => onQuickAddTasmik()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#0B3B2E] px-4 py-2 text-xs font-semibold text-white hover:bg-[#114D3C] whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4 text-[#E6C567]" />
              <span>Tambah Rekod Tasmik</span>
            </button>
          )}
        </div>
      </div>

      {/* Segmented Tabs */}
      <div className="inline-flex rounded-xl border border-[#DCE5E0] bg-white p-1">
        <button
          type="button"
          onClick={() => switchTab('guru')}
          className={`rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
            activeTab === 'guru'
              ? 'bg-[#0B3B2E] text-white'
              : 'text-[#31473E] hover:bg-[#F3F7F5]'
          }`}
        >
          Rekod Tasmik Guru ({filtered.length})
        </button>
        <button
          type="button"
          onClick={() => switchTab('rumah')}
          className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-semibold transition-colors ${
            activeTab === 'rumah'
              ? 'bg-[#0B3B2E] text-white'
              : 'text-[#31473E] hover:bg-[#F3F7F5]'
          }`}
        >
          <Home className="h-3.5 w-3.5 text-[#C59B27]" />
          <span>
            Bacaan Murid di Rumah ({homeReadings.length}
            {pendingHomeCount > 0 ? ` · ${pendingHomeCount} Baharu` : ''})
          </span>
        </button>
      </div>

      <div className="rounded-xl border border-[#DCE5E0] bg-white">
        <div className="flex flex-col gap-3 border-b border-[#E7EEEA] px-6 py-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-full sm:w-64">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B8078]" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari murid, surah atau catatan..."
                className="w-full rounded-lg border border-[#D4E0DA] bg-[#FAFDFB] py-2 pl-9 pr-3 text-xs focus:border-[#0B3B2E] focus:bg-white focus:outline-none"
              />
            </div>

            <select
              value={jenisFilter}
              onChange={(e) => setJenisFilter(e.target.value)}
              className="rounded-lg border border-[#D4E0DA] bg-white px-3 py-2 text-xs text-[#21352D]"
            >
              <option value="ALL">Semua Jenis</option>
              <option value="Al-Quran">Al-Quran</option>
              <option value="Iqra">Iqra</option>
              <option value="Hafazan">Hafazan</option>
            </select>

            {activeTab === 'guru' ? (
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="rounded-lg border border-[#D4E0DA] bg-white px-3 py-2 text-xs text-[#21352D]"
              >
                <option value="ALL">Semua Status</option>
                <option value="Disahkan">Disahkan</option>
                <option value="Perlu Semakan">Perlu Semakan</option>
                <option value="Ulang Bacaan">Ulang Bacaan</option>
              </select>
            ) : (
              <select
                value={homeStatusFilter}
                onChange={(e) => setHomeStatusFilter(e.target.value)}
                className="rounded-lg border border-[#D4E0DA] bg-white px-3 py-2 text-xs text-[#21352D]"
              >
                <option value="ALL">Semua Status</option>
                <option value="Menunggu Semakan Guru">Menunggu Semakan Guru</option>
                <option value="Disemak Guru">Disemak Guru</option>
                <option value="Perlu Semakan">Perlu Semakan</option>
              </select>
            )}
          </div>
          <span className="text-xs text-[#5E736B] tabular-nums">
            {activeTab === 'guru' ? filtered.length : filteredHomeReadings.length} rekod
          </span>
        </div>

        {activeTab === 'guru' ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E7EEEA] bg-[#F8FAF9] text-xs font-medium text-[#556B63]">
                <tr>
                  <th className="px-6 py-3">Tarikh</th>
                  <th className="px-6 py-3">Murid & Kelas</th>
                  <th className="px-6 py-3">Bacaan & Surah</th>
                  <th className="px-6 py-3 text-right">Tajwid / Lancar / Makhraj</th>
                  <th className="px-6 py-3">Penguasaan</th>
                  <th className="px-6 py-3">Status</th>
                  {role !== Role.STUDENT && <th className="px-6 py-3 text-right">Tindakan</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF2EF]">
                {filtered.length === 0 ? (
                  <tr>
                    <td
                      colSpan={role === Role.STUDENT ? 6 : 7}
                      className="px-6 py-10 text-center text-sm text-[#5E736B]"
                    >
                      Tiada rekod tasmik ditemui.
                    </td>
                  </tr>
                ) : (
                  filtered.map((rec) => {
                    const clsName = classes.find((c) => c.id === rec.classId)?.namaKelas || '';
                    const canTeacherEdit =
                      role === Role.ADMIN ||
                      (role === Role.TEACHER && rec.statusSemakan !== 'Disahkan');
                    return (
                      <tr key={rec.id} className="hover:bg-[#FAFDFB]">
                        <td className="px-6 py-3.5 font-mono text-xs text-[#4C6159] tabular-nums whitespace-nowrap">
                          {rec.tarikh}
                        </td>
                        <td className="px-6 py-3.5">
                          <p className="text-xs font-semibold text-[#0B3B2E]">{rec.studentName}</p>
                          <p className="text-[11px] text-[#60756D]">{clsName}</p>
                        </td>
                        <td className="px-6 py-3.5 text-xs text-[#2B433A]">
                          <p className="font-medium">
                            {rec.jenisBacaan}
                            {rec.tahapIqra
                              ? ` · ${rec.tahapIqra}`
                              : rec.juzuk > 0
                              ? ` · Juzuk ${rec.juzuk}`
                              : ''}
                          </p>
                          <p className="text-[11px] text-[#60756D] tabular-nums">
                            {rec.surah} (Ayat {rec.ayatMula}–{rec.ayatTamat})
                          </p>
                        </td>
                        <td className="px-6 py-3.5 text-right font-mono text-xs text-[#2B433A] tabular-nums whitespace-nowrap">
                          {rec.skorTajwid} / {rec.skorKelancaran} / {rec.skorMakhraj}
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
                        {role !== Role.STUDENT && (
                          <td className="px-6 py-3.5 text-right">
                            <div className="inline-flex items-center gap-1.5">
                              {canTeacherEdit && rec.statusSemakan !== 'Disahkan' && (
                                <button
                                  type="button"
                                  onClick={() => handleSetStatus(rec.id, 'Disahkan')}
                                  title="Sahkan Rekod"
                                  className="rounded-md border border-[#B9D8CA] bg-[#F2F8F5] p-1.5 text-[#156C47] hover:bg-[#E1F0E9]"
                                >
                                  <Check className="h-3.5 w-3.5" />
                                </button>
                              )}
                              {canTeacherEdit && rec.statusSemakan !== 'Ulang Bacaan' && (
                                <button
                                  type="button"
                                  onClick={() => handleSetStatus(rec.id, 'Ulang Bacaan')}
                                  title="Tandakan Ulang Bacaan"
                                  className="rounded-md border border-amber-200 bg-amber-50 p-1.5 text-amber-800 hover:bg-amber-100"
                                >
                                  <RotateCcw className="h-3.5 w-3.5" />
                                </button>
                              )}
                              {role === Role.ADMIN && (
                                <button
                                  type="button"
                                  onClick={() => deleteTasmikRecord(rec.id)}
                                  title="Padam Rekod"
                                  className="rounded-md border border-[#DCE5E0] p-1.5 text-red-700 hover:bg-red-50"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>
                          </td>
                        )}
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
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
                  <th className="px-6 py-3">Catatan Murid & Ulasan Guru</th>
                  <th className="px-6 py-3">Status</th>
                  {role !== Role.STUDENT && <th className="px-6 py-3 text-right">Tindakan</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF2EF]">
                {filteredHomeReadings.length === 0 ? (
                  <tr>
                    <td
                      colSpan={role === Role.STUDENT ? 6 : 7}
                      className="px-6 py-10 text-center text-sm text-[#5E736B]"
                    >
                      Tiada rekod bacaan di rumah ditemui.
                    </td>
                  </tr>
                ) : (
                  filteredHomeReadings.map((hr) => (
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
                          {hr.tahapIqra
                            ? ` · ${hr.tahapIqra}`
                            : hr.juzuk > 0
                            ? ` · Juzuk ${hr.juzuk}`
                            : ''}
                        </p>
                        <p className="text-[11px] text-[#60756D]">
                          {hr.surah} ({hr.jenisBacaan === 'Iqra' ? 'M/S' : 'Ayat'} {hr.ayatMula}–
                          {hr.ayatTamat})
                        </p>
                      </td>
                      <td className="px-6 py-3.5 text-right font-mono text-xs text-[#2B433A] tabular-nums whitespace-nowrap">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3 w-3 text-[#60756D]" />
                          {hr.tempohMinit} min
                        </span>
                      </td>
                      <td className="px-6 py-3.5 text-xs text-[#4C6159] max-w-xs">
                        {hr.catatanMurid && <p>{hr.catatanMurid}</p>}
                        {hr.ulasanGuru && (
                          <p className="mt-1 font-medium text-[#156C47]">
                            Ulasan {hr.disemakOlehNama || 'Guru'}: {hr.ulasanGuru}
                          </p>
                        )}
                        {!hr.catatanMurid && !hr.ulasanGuru && '-'}
                      </td>
                      <td className="px-6 py-3.5 text-xs font-semibold whitespace-nowrap">
                        <span className={homeStatusColor(hr.statusSemakan)}>
                          {hr.statusSemakan}
                        </span>
                      </td>
                      {role !== Role.STUDENT && (
                        <td className="px-6 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => openReviewModal(hr)}
                              className="inline-flex items-center gap-1 rounded-md border border-[#D4E0DA] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#0B3B2E] hover:bg-[#F3F7F5]"
                            >
                              <MessageSquare className="h-3.5 w-3.5 text-[#C59B27]" />
                              <span>
                                {hr.statusSemakan === 'Menunggu Semakan Guru' ? 'Semak' : 'Ulas'}
                              </span>
                            </button>
                            {role === Role.ADMIN && (
                              <button
                                type="button"
                                onClick={() => deleteHomeReading(hr.id)}
                                title="Padam Rekod"
                                className="rounded-md border border-[#DCE5E0] p-1.5 text-red-700 hover:bg-red-50"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            )}
                          </div>
                        </td>
                      )}
                    </tr>
                  ))
                )}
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
                  placeholder="Contoh: Alhamdulillah, teruskan bacaan istiqamah di rumah."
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
