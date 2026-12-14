export enum Role {
  ADMIN = 'ADMIN',
  TEACHER = 'TEACHER',
  STUDENT = 'STUDENT',
}

export type JenisBacaan = 'Iqra' | 'Al-Quran' | 'Hafazan';
export type TahapPenguasaan = 'Cemerlang' | 'Baik' | 'Sederhana' | 'Perlu Bimbingan';
export type StatusSemakan = 'Disahkan' | 'Perlu Semakan' | 'Ulang Bacaan';
export type GredPenilaian = 'A' | 'B' | 'C' | 'D';

export const BLUEPRINT_LIMITS = {
  ID_MAX: 64,
  NAME_MAX: 120,
  EMAIL_MAX: 160,
  SCHOOL_NAME_MAX: 140,
  CODE_MAX: 30,
  PHONE_MAX: 30,
  SURAH_MAX: 80,
  NOTES_MAX: 500,
  ACTION_MAX: 300,
  CLASSES_LIST_MAX: 10,
} as const;

export interface UserAccount {
  uid: string;
  nama: string;
  emel: string;
  role: Role;
  aktif: boolean;
  teacherId?: string;
  studentId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SchoolSettings {
  namaSekolah: string;
  kodSekolah: string;
  alamat?: string;
  daerah?: string;
  negeri?: string;
  namaGuruBesar?: string;
  namaPenyelarasTasmik?: string;
  tunjukDataDemonstrasi: boolean;
  targetAyatMingguan: number;
  updatedAt?: unknown;
  updatedBy?: string;
}

export interface AcademicSession {
  id: string;
  namaSesi: string;
  tahun: number;
  tarikhMula: string;
  tarikhTamat: string;
  aktif: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface SchoolClass {
  id: string;
  namaKelas: string;
  tahun: number;
  aliran?: string;
  guruKelasId?: string;
  sessionId: string;
  kapasiti?: number;
  aktif: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TeacherProfile {
  id: string;
  nama: string;
  kodGuru: string;
  emel: string;
  noTelefon?: string;
  jawatan: string;
  kepakaran?: string;
  kelasIds: string[];
  aktif: boolean;
  uid?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface StudentProfile {
  id: string;
  nama: string;
  kodMurid: string;
  classId: string;
  namaKelas?: string;
  tahun: number;
  jantina: 'L' | 'P';
  guruTasmikId?: string;
  namaPenjaga?: string;
  telefonPenjaga?: string;
  tahapSemasa: string;
  juzukSemasa: number;
  surahSemasa: string;
  ayatSemasa: number;
  uid?: string;
  aktif: boolean;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface TasmikRecord {
  id: string;
  studentId: string;
  studentName: string;
  studentUid?: string;
  teacherId: string;
  teacherUid: string;
  classId: string;
  sessionId: string;
  tarikh: string;
  jenisBacaan: JenisBacaan;
  tahapIqra?: string;
  juzuk: number;
  surah: string;
  ayatMula: number;
  ayatTamat: number;
  mukaSuratMula?: number;
  mukaSuratTamat?: number;
  tahapPenguasaan: TahapPenguasaan;
  skorTajwid: number;
  skorKelancaran: number;
  skorMakhraj: number;
  catatanGuru?: string;
  statusSemakan: StatusSemakan;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface ReadingEvaluation {
  id: string;
  studentId: string;
  studentName: string;
  studentUid?: string;
  teacherId: string;
  teacherUid: string;
  classId: string;
  sessionId: string;
  tarikh: string;
  tempohPenilaian: string;
  markahTajwid: number;
  markahFasahah: number;
  markahKelancaran: number;
  markahAdab: number;
  gredKeseluruhan: GredPenilaian;
  ulasan?: string;
  cadanganTindakan?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type HomeReadingStatus = 'Menunggu Semakan Guru' | 'Disemak Guru' | 'Perlu Semakan';

export interface HomeReading {
  id: string;
  studentId?: string;
  studentName: string;
  studentUid: string;
  className?: string;
  tarikh: string;
  jenisBacaan: JenisBacaan;
  tahapIqra?: string;
  juzuk: number;
  surah: string;
  ayatMula: number;
  ayatTamat: number;
  tempohMinit: number;
  catatanMurid?: string;
  statusSemakan: HomeReadingStatus;
  ulasanGuru?: string;
  disemakOlehNama?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AuditLog {
  id: string;
  actorUid: string;
  actorName: string;
  actorRole: Role;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  createdAt?: unknown;
}

export interface ToastMessage {
  id: string;
  message: string;
  type: 'success' | 'info' | 'error';
}
