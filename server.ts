import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';

dotenv.config();

type RoleKey = 'ADMIN' | 'TEACHER' | 'STUDENT';
type JenisBacaanKey = 'Iqra' | 'Al-Quran' | 'Hafazan';
type TahapPenguasaanKey = 'Cemerlang' | 'Baik' | 'Sederhana' | 'Perlu Bimbingan';
type StatusSemakanKey = 'Disahkan' | 'Perlu Semakan' | 'Ulang Bacaan';
type GredKey = 'A' | 'B' | 'C' | 'D';
type HomeStatusKey = 'Menunggu Semakan Guru' | 'Disemak Guru' | 'Perlu Semakan';

interface HashedPasscode {
  salt: string;
  hash: string;
}

interface ServerSchoolSettings {
  namaSekolah: string;
  kodSekolah: string;
  alamat?: string;
  daerah?: string;
  negeri?: string;
  namaGuruBesar?: string;
  namaPenyelarasTasmik?: string;
  tunjukDataDemonstrasi: boolean;
  targetAyatMingguan: number;
}

interface ServerAcademicSession {
  id: string;
  namaSesi: string;
  tahun: number;
  tarikhMula: string;
  tarikhTamat: string;
  aktif: boolean;
}

interface ServerSchoolClass {
  id: string;
  namaKelas: string;
  tahun: number;
  aliran?: string;
  guruKelasId?: string;
  sessionId: string;
  kapasiti?: number;
  aktif: boolean;
}

interface ServerTeacherProfile {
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
}

interface ServerStudentProfile {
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
}

interface ServerTasmikRecord {
  id: string;
  studentId: string;
  studentName: string;
  studentUid?: string;
  teacherId: string;
  teacherUid: string;
  classId: string;
  sessionId: string;
  tarikh: string;
  jenisBacaan: JenisBacaanKey;
  tahapIqra?: string;
  juzuk: number;
  surah: string;
  ayatMula: number;
  ayatTamat: number;
  mukaSuratMula?: number;
  mukaSuratTamat?: number;
  tahapPenguasaan: TahapPenguasaanKey;
  skorTajwid: number;
  skorKelancaran: number;
  skorMakhraj: number;
  catatanGuru?: string;
  statusSemakan: StatusSemakanKey;
  createdAt?: string;
  updatedAt?: string;
}

interface ServerEvaluation {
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
  gredKeseluruhan: GredKey;
  ulasan?: string;
  cadanganTindakan?: string;
  createdAt?: string;
  updatedAt?: string;
}

interface ServerHomeReading {
  id: string;
  studentId?: string;
  studentName: string;
  studentUid: string;
  className?: string;
  tarikh: string;
  jenisBacaan: JenisBacaanKey;
  tahapIqra?: string;
  juzuk: number;
  surah: string;
  ayatMula: number;
  ayatTamat: number;
  tempohMinit: number;
  catatanMurid?: string;
  statusSemakan: HomeStatusKey;
  ulasanGuru?: string;
  disemakOlehNama?: string;
  createdAt: string;
  updatedAt: string;
}

interface ServerAuditLog {
  id: string;
  actorUid: string;
  actorName: string;
  actorRole: RoleKey;
  action: string;
  entityType: string;
  entityId: string;
  summary: string;
  createdAt: string;
}

interface ServerSchoolStore {
  schoolSettings: ServerSchoolSettings;
  academicSessions: ServerAcademicSession[];
  classes: ServerSchoolClass[];
  teachers: ServerTeacherProfile[];
  students: ServerStudentProfile[];
  tasmikRecords: ServerTasmikRecord[];
  evaluations: ServerEvaluation[];
  homeReadings: ServerHomeReading[];
  auditLogs: ServerAuditLog[];
}

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DATA_DIR = path.resolve(__dirname, '.data');
const HOME_READINGS_LEGACY_FILE = path.resolve(DATA_DIR, 'home-readings.json');
const SCHOOL_STORE_FILE = path.resolve(DATA_DIR, 'tasmik-store.json');
const PASSCODES_FILE = path.resolve(DATA_DIR, 'passcodes.json');
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Ephemeral fallback signing key when SESSION_SECRET is not provided in env
const SESSION_SIGNING_KEY =
  process.env.SESSION_SECRET && process.env.SESSION_SECRET.length >= 16
    ? process.env.SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

const VALID_ROLES: readonly RoleKey[] = ['ADMIN', 'TEACHER', 'STUDENT'];

// Persistent runtime claim store (used only if process.env passcodes are unset)
const claimedHashes: Partial<Record<RoleKey, HashedPasscode>> = {};
let claimedLocked = false;

function loadClaimedPasscodes() {
  try {
    if (!fs.existsSync(PASSCODES_FILE)) return;
    const parsed = JSON.parse(fs.readFileSync(PASSCODES_FILE, 'utf8')) as Partial<
      Record<RoleKey, HashedPasscode>
    >;
    if (
      parsed.ADMIN?.salt &&
      parsed.ADMIN?.hash &&
      parsed.TEACHER?.salt &&
      parsed.TEACHER?.hash &&
      parsed.STUDENT?.salt &&
      parsed.STUDENT?.hash
    ) {
      claimedHashes.ADMIN = parsed.ADMIN;
      claimedHashes.TEACHER = parsed.TEACHER;
      claimedHashes.STUDENT = parsed.STUDENT;
      claimedLocked = true;
    }
  } catch {
    // Ignore unreadable passcodes file
  }
}

function saveClaimedPasscodes() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = path.resolve(DATA_DIR, 'passcodes.tmp.json');
  fs.writeFileSync(tmpFile, JSON.stringify(claimedHashes, null, 2), 'utf8');
  fs.renameSync(tmpFile, PASSCODES_FILE);
}

loadClaimedPasscodes();

// In-memory rate limit tracker per IP
const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function getEnvPasscode(role: RoleKey): string {
  if (role === 'ADMIN') return (process.env.TASMIK_PASSCODE_ADMIN || '').trim();
  if (role === 'TEACHER') return (process.env.TASMIK_PASSCODE_TEACHER || '').trim();
  return (process.env.TASMIK_PASSCODE_STUDENT || '').trim();
}

function hasAnyEnvPasscode(): boolean {
  return (
    getEnvPasscode('ADMIN').length > 0 &&
    getEnvPasscode('TEACHER').length > 0 &&
    getEnvPasscode('STUDENT').length > 0
  );
}

function hashPasscode(passcode: string): HashedPasscode {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(passcode, salt, 64).toString('hex');
  return { salt, hash };
}

function verifyScrypt(passcode: string, stored: HashedPasscode): boolean {
  const derived = crypto.scryptSync(passcode, stored.salt, 64);
  const expected = Buffer.from(stored.hash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function verifyEnvSecret(input: string, envSecret: string): boolean {
  const inputDigest = crypto.createHash('sha256').update(input).digest();
  const expectedDigest = crypto.createHash('sha256').update(envSecret).digest();
  return crypto.timingSafeEqual(inputDigest, expectedDigest);
}

function signSessionToken(role: RoleKey): string {
  const payload = {
    role,
    iat: Date.now(),
    exp: Date.now() + 8 * 60 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto
    .createHmac('sha256', SESSION_SIGNING_KEY)
    .update(encoded)
    .digest('base64url');
  return `${encoded}.${sig}`;
}

function verifySessionToken(token: string): { role: RoleKey } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac('sha256', SESSION_SIGNING_KEY)
    .update(encoded)
    .digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as {
      role?: string;
      exp?: number;
    };
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    if (!parsed.role || !VALID_ROLES.includes(parsed.role as RoleKey)) return null;
    return { role: parsed.role as RoleKey };
  } catch {
    return null;
  }
}

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const entry = loginAttempts.get(ip);
  if (!entry || now > entry.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 5 * 60 * 1000 });
    return true;
  }
  if (entry.count >= 15) return false;
  entry.count += 1;
  return true;
}

function createInitialStore(): ServerSchoolStore {
  let legacyHomeReadings: ServerHomeReading[] = [];
  try {
    if (fs.existsSync(HOME_READINGS_LEGACY_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(HOME_READINGS_LEGACY_FILE, 'utf8'));
      if (Array.isArray(parsed)) {
        legacyHomeReadings = parsed as ServerHomeReading[];
      }
    }
  } catch {
    legacyHomeReadings = [];
  }

  return {
    schoolSettings: {
      namaSekolah: 'SK Sri Pulai Perdana',
      kodSekolah: 'JBA1137',
      alamat: 'Jalan Pulai Perdana 2, Taman Sri Pulai Perdana, 81300 Skudai, Johor',
      daerah: 'Kulai',
      negeri: 'Johor',
      namaGuruBesar: '',
      namaPenyelarasTasmik: '',
      tunjukDataDemonstrasi: false,
      targetAyatMingguan: 25,
    },
    academicSessions: [
      {
        id: 'sesi-2027',
        namaSesi: 'Sesi Akademik 2027',
        tahun: 2027,
        tarikhMula: '2027-01-11',
        tarikhTamat: '2027-11-19',
        aktif: true,
      },
    ],
    classes: [
      { id: 'kelas-1-is', namaKelas: '1 Ibnu Sina', tahun: 1, aliran: 'Perdana', guruKelasId: '', sessionId: 'sesi-2027', kapasiti: 35, aktif: true },
      { id: 'kelas-2-af', namaKelas: '2 Al-Farabi', tahun: 2, aliran: 'Perdana', guruKelasId: '', sessionId: 'sesi-2027', kapasiti: 35, aktif: true },
      { id: 'kelas-3-ak', namaKelas: '3 Al-Khawarizmi', tahun: 3, aliran: 'Perdana', guruKelasId: '', sessionId: 'sesi-2027', kapasiti: 35, aktif: true },
      { id: 'kelas-4-ab', namaKelas: '4 Al-Biruni', tahun: 4, aliran: 'Perdana', guruKelasId: '', sessionId: 'sesi-2027', kapasiti: 35, aktif: true },
      { id: 'kelas-5-ag', namaKelas: '5 Al-Ghazali', tahun: 5, aliran: 'Perdana', guruKelasId: '', sessionId: 'sesi-2027', kapasiti: 35, aktif: true },
      { id: 'kelas-6-ai', namaKelas: '6 Al-Idrisi', tahun: 6, aliran: 'Perdana', guruKelasId: '', sessionId: 'sesi-2027', kapasiti: 35, aktif: true },
    ],
    teachers: [],
    students: [],
    tasmikRecords: [],
    evaluations: [],
    homeReadings: legacyHomeReadings,
    auditLogs: [],
  };
}

function loadSchoolStore(): ServerSchoolStore {
  const defaults = createInitialStore();
  try {
    if (fs.existsSync(SCHOOL_STORE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(SCHOOL_STORE_FILE, 'utf8')) as Partial<ServerSchoolStore>;
      return {
        schoolSettings: { ...defaults.schoolSettings, ...(parsed.schoolSettings || {}), tunjukDataDemonstrasi: false },
        academicSessions: Array.isArray(parsed.academicSessions) && parsed.academicSessions.length > 0 ? parsed.academicSessions : defaults.academicSessions,
        classes: Array.isArray(parsed.classes) ? parsed.classes : defaults.classes,
        teachers: Array.isArray(parsed.teachers) ? parsed.teachers : [],
        students: Array.isArray(parsed.students) ? parsed.students : [],
        tasmikRecords: Array.isArray(parsed.tasmikRecords) ? parsed.tasmikRecords : [],
        evaluations: Array.isArray(parsed.evaluations) ? parsed.evaluations : [],
        homeReadings: Array.isArray(parsed.homeReadings) ? parsed.homeReadings : defaults.homeReadings,
        auditLogs: Array.isArray(parsed.auditLogs) ? parsed.auditLogs : [],
      };
    }
  } catch {
    // Fall back cleanly if file is unreadable
  }
  return defaults;
}

function saveSchoolStore(store: ServerSchoolStore) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = path.resolve(DATA_DIR, 'tasmik-store.tmp.json');
  fs.writeFileSync(tmpFile, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpFile, SCHOOL_STORE_FILE);
}

let schoolStore: ServerSchoolStore = loadSchoolStore();

function requireBearerRole(req: express.Request): { role: RoleKey } | null {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : '';
  return token ? verifySessionToken(token) : null;
}

function clampString(val: unknown, max: number): string {
  return typeof val === 'string' ? val.trim().slice(0, max) : '';
}

function clampIntValue(val: unknown, min: number, max: number): number {
  const n = typeof val === 'number' ? val : Number(val);
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, Math.round(n)));
}

function makeServerId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${crypto.randomBytes(3).toString('hex')}`;
}

function recordAudit(role: RoleKey, action: string, entityType: string, entityId: string, summary: string) {
  const actorName = role === 'ADMIN' ? 'Pentadbir e-Tasmik' : role === 'TEACHER' ? 'Guru Tasmik' : 'Murid';
  const entry: ServerAuditLog = {
    id: makeServerId('audit'),
    actorUid: `passcode-${role.toLowerCase()}`,
    actorName,
    actorRole: role,
    action: action.slice(0, 80),
    entityType: entityType.slice(0, 60),
    entityId: entityId.slice(0, 64),
    summary: summary.slice(0, 300),
    createdAt: new Date().toISOString(),
  };
  schoolStore.auditLogs = [entry, ...schoolStore.auditLogs.slice(0, 199)];
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '32kb' }));

  app.get('/api/auth/passcode-status', (_req, res) => {
    const envConfigured = hasAnyEnvPasscode();
    res.json({
      configured: envConfigured || claimedLocked,
      envConfigured,
    });
  });

  app.post('/api/auth/setup-passcodes', (req, res) => {
    if (hasAnyEnvPasscode() || claimedLocked) {
      res.status(403).json({
        error: 'Kata laluan peranan telah ditetapkan dan dikunci.',
      });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const adminPasscode = typeof body.adminPasscode === 'string' ? body.adminPasscode.trim() : '';
    const teacherPasscode =
      typeof body.teacherPasscode === 'string' ? body.teacherPasscode.trim() : '';
    const studentPasscode =
      typeof body.studentPasscode === 'string' ? body.studentPasscode.trim() : '';

    if (
      adminPasscode.length < 4 ||
      adminPasscode.length > 128 ||
      teacherPasscode.length < 4 ||
      teacherPasscode.length > 128 ||
      studentPasscode.length < 4 ||
      studentPasscode.length > 128
    ) {
      res.status(400).json({
        error: 'Setiap kata laluan peranan mesti antara 4 hingga 128 aksara.',
      });
      return;
    }

    claimedHashes.ADMIN = hashPasscode(adminPasscode);
    claimedHashes.TEACHER = hashPasscode(teacherPasscode);
    claimedHashes.STUDENT = hashPasscode(studentPasscode);
    claimedLocked = true;
    saveClaimedPasscodes();

    res.json({ ok: true, configured: true });
  });

  app.post('/api/auth/login-passcode', (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(clientIp)) {
      res.status(429).json({
        error: 'Terlalu banyak percubaan log masuk. Sila cuba lagi selepas beberapa minit.',
      });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const roleRaw = typeof body.role === 'string' ? body.role.trim().toUpperCase() : '';
    const passcode = typeof body.passcode === 'string' ? body.passcode.trim() : '';

    if (!VALID_ROLES.includes(roleRaw as RoleKey) || !passcode || passcode.length > 128) {
      res.status(400).json({ error: 'Peranan atau kata laluan tidak sah.' });
      return;
    }

    const role = roleRaw as RoleKey;
    const envSecret = getEnvPasscode(role);
    let verified = false;

    if (envSecret.length > 0) {
      verified = verifyEnvSecret(passcode, envSecret);
    } else if (claimedLocked && claimedHashes[role]) {
      verified = verifyScrypt(passcode, claimedHashes[role]!);
    } else {
      res.status(409).json({
        error: 'Kata laluan peranan belum ditetapkan lagi.',
      });
      return;
    }

    if (!verified) {
      res.status(401).json({ error: 'Kata laluan tidak tepat.' });
      return;
    }

    const token = signSessionToken(role);
    res.json({ token, role });
  });

  app.get('/api/auth/session', (req, res) => {
    const verified = requireBearerRole(req);
    if (!verified) {
      res.status(401).json({ valid: false });
      return;
    }
    res.json({ valid: true, role: verified.role });
  });

  // ------------------------------------------------------------------
  // Shared Persistent School Data Snapshot
  // ------------------------------------------------------------------
  app.get('/api/school-data', (req, res) => {
    const session = requireBearerRole(req);
    if (!session) {
      res.status(401).json({ error: 'Sila log masuk terlebih dahulu.' });
      return;
    }

    if (session.role === 'STUDENT') {
      res.json({
        schoolSettings: schoolStore.schoolSettings,
        academicSessions: schoolStore.academicSessions,
        classes: schoolStore.classes,
        teachers: [],
        students: schoolStore.students.map((st) => ({
          id: st.id,
          nama: st.nama,
          kodMurid: st.kodMurid,
          classId: st.classId,
          namaKelas: st.namaKelas,
          tahun: st.tahun,
          jantina: st.jantina,
          tahapSemasa: st.tahapSemasa,
          juzukSemasa: st.juzukSemasa,
          surahSemasa: st.surahSemasa,
          ayatSemasa: st.ayatSemasa,
          aktif: st.aktif,
        })),
        tasmikRecords: schoolStore.tasmikRecords,
        evaluations: schoolStore.evaluations,
        homeReadings: schoolStore.homeReadings,
        auditLogs: [],
      });
      return;
    }

    res.json({
      schoolSettings: schoolStore.schoolSettings,
      academicSessions: schoolStore.academicSessions,
      classes: schoolStore.classes,
      teachers: schoolStore.teachers,
      students: schoolStore.students,
      tasmikRecords: schoolStore.tasmikRecords,
      evaluations: schoolStore.evaluations,
      homeReadings: schoolStore.homeReadings,
      auditLogs: session.role === 'ADMIN' ? schoolStore.auditLogs : [],
    });
  });

  // ------------------------------------------------------------------
  // Students CRUD (Shared across Teachers & Admin)
  // ------------------------------------------------------------------
  app.post('/api/school-data/students', (req, res) => {
    const session = requireBearerRole(req);
    if (!session) {
      res.status(401).json({ error: 'Sila log masuk terlebih dahulu.' });
      return;
    }
    if (session.role !== 'ADMIN' && session.role !== 'TEACHER') {
      res.status(403).json({ error: 'Hanya Guru Tasmik atau Pentadbir dibenarkan mendaftar murid.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const nama = clampString(body.nama, 120);
    const kodMurid = clampString(body.kodMurid, 30);
    const classId = clampString(body.classId, 64);
    if (!nama || !kodMurid || !classId) {
      res.status(400).json({ error: 'Sila lengkapkan nama murid, kod murid dan kelas.' });
      return;
    }

    const matchedClass = schoolStore.classes.find((c) => c.id === classId);
    const item: ServerStudentProfile = {
      id: makeServerId('murid'),
      nama,
      kodMurid,
      classId,
      namaKelas: clampString(body.namaKelas, 80) || matchedClass?.namaKelas || '',
      tahun: clampIntValue(body.tahun ?? matchedClass?.tahun ?? 1, 1, 6),
      jantina: body.jantina === 'P' ? 'P' : 'L',
      guruTasmikId: clampString(body.guruTasmikId, 64),
      namaPenjaga: clampString(body.namaPenjaga, 120),
      telefonPenjaga: clampString(body.telefonPenjaga, 30),
      tahapSemasa: clampString(body.tahapSemasa, 40) || 'Iqra 1',
      juzukSemasa: clampIntValue(body.juzukSemasa, 0, 30),
      surahSemasa: clampString(body.surahSemasa, 80) || 'Al-Fatihah',
      ayatSemasa: clampIntValue(body.ayatSemasa, 0, 300),
      aktif: body.aktif !== false,
    };

    schoolStore.students = [...schoolStore.students, item];
    recordAudit(session.role, 'TAMBAH_MURID', 'StudentProfile', item.id, `Mendaftarkan murid ${item.nama} (${item.namaKelas}).`);
    saveSchoolStore(schoolStore);
    res.status(201).json({ item });
  });

  app.patch('/api/school-data/students/:id', (req, res) => {
    const session = requireBearerRole(req);
    if (!session) {
      res.status(401).json({ error: 'Sila log masuk terlebih dahulu.' });
      return;
    }
    if (session.role !== 'ADMIN' && session.role !== 'TEACHER') {
      res.status(403).json({ error: 'Akses ditolak.' });
      return;
    }

    const id = clampString(req.params.id, 64);
    const idx = schoolStore.students.findIndex((s) => s.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Profil murid tidak ditemui.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const existing = schoolStore.students[idx];
    const updated: ServerStudentProfile = {
      ...existing,
      ...(body.nama !== undefined ? { nama: clampString(body.nama, 120) || existing.nama } : {}),
      ...(body.kodMurid !== undefined ? { kodMurid: clampString(body.kodMurid, 30) || existing.kodMurid } : {}),
      ...(body.classId !== undefined ? { classId: clampString(body.classId, 64) || existing.classId } : {}),
      ...(body.namaKelas !== undefined ? { namaKelas: clampString(body.namaKelas, 80) } : {}),
      ...(body.tahun !== undefined ? { tahun: clampIntValue(body.tahun, 1, 6) } : {}),
      ...(body.jantina !== undefined ? { jantina: body.jantina === 'P' ? 'P' : 'L' } : {}),
      ...(body.guruTasmikId !== undefined ? { guruTasmikId: clampString(body.guruTasmikId, 64) } : {}),
      ...(body.namaPenjaga !== undefined ? { namaPenjaga: clampString(body.namaPenjaga, 120) } : {}),
      ...(body.telefonPenjaga !== undefined ? { telefonPenjaga: clampString(body.telefonPenjaga, 30) } : {}),
      ...(body.tahapSemasa !== undefined ? { tahapSemasa: clampString(body.tahapSemasa, 40) } : {}),
      ...(body.juzukSemasa !== undefined ? { juzukSemasa: clampIntValue(body.juzukSemasa, 0, 30) } : {}),
      ...(body.surahSemasa !== undefined ? { surahSemasa: clampString(body.surahSemasa, 80) } : {}),
      ...(body.ayatSemasa !== undefined ? { ayatSemasa: clampIntValue(body.ayatSemasa, 0, 300) } : {}),
      ...(body.aktif !== undefined ? { aktif: Boolean(body.aktif) } : {}),
    };

    schoolStore.students[idx] = updated;
    recordAudit(session.role, 'KEMASKINI_MURID', 'StudentProfile', id, `Mengemas kini profil murid ${updated.nama}.`);
    saveSchoolStore(schoolStore);
    res.json({ item: updated });
  });

  app.delete('/api/school-data/students/:id', (req, res) => {
    const session = requireBearerRole(req);
    if (!session) {
      res.status(401).json({ error: 'Sila log masuk terlebih dahulu.' });
      return;
    }
    if (session.role !== 'ADMIN') {
      res.status(403).json({ error: 'Hanya Pentadbir dibenarkan memadam profil murid.' });
      return;
    }
    const id = clampString(req.params.id, 64);
    schoolStore.students = schoolStore.students.filter((s) => s.id !== id);
    recordAudit(session.role, 'PADAM_MURID', 'StudentProfile', id, `Memadam profil murid ${id}.`);
    saveSchoolStore(schoolStore);
    res.json({ ok: true });
  });

  // ------------------------------------------------------------------
  // Teachers CRUD (Admin only)
  // ------------------------------------------------------------------
  app.post('/api/school-data/teachers', (req, res) => {
    const session = requireBearerRole(req);
    if (!session) {
      res.status(401).json({ error: 'Sila log masuk terlebih dahulu.' });
      return;
    }
    if (session.role !== 'ADMIN') {
      res.status(403).json({ error: 'Hanya Pentadbir dibenarkan menambah guru.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const nama = clampString(body.nama, 120);
    const kodGuru = clampString(body.kodGuru, 30);
    const emel = clampString(body.emel, 160);
    if (!nama || !kodGuru || !emel) {
      res.status(400).json({ error: 'Sila lengkapkan nama, kod guru dan emel.' });
      return;
    }

    const kelasIds = Array.isArray(body.kelasIds)
      ? body.kelasIds.map((x) => clampString(x, 64)).filter(Boolean).slice(0, 10)
      : [];

    const item: ServerTeacherProfile = {
      id: makeServerId('guru'),
      nama,
      kodGuru,
      emel,
      noTelefon: clampString(body.noTelefon, 30),
      jawatan: clampString(body.jawatan, 80) || 'Guru Pendidikan Islam',
      kepakaran: clampString(body.kepakaran, 120),
      kelasIds,
      aktif: body.aktif !== false,
    };
    schoolStore.teachers = [...schoolStore.teachers, item];
    recordAudit(session.role, 'TAMBAH_GURU', 'TeacherProfile', item.id, `Mendaftarkan guru tasmik ${item.nama}.`);
    saveSchoolStore(schoolStore);
    res.status(201).json({ item });
  });

  app.patch('/api/school-data/teachers/:id', (req, res) => {
    const session = requireBearerRole(req);
    if (!session) {
      res.status(401).json({ error: 'Sila log masuk terlebih dahulu.' });
      return;
    }
    if (session.role !== 'ADMIN') {
      res.status(403).json({ error: 'Hanya Pentadbir dibenarkan mengemas kini guru.' });
      return;
    }
    const id = clampString(req.params.id, 64);
    const idx = schoolStore.teachers.findIndex((t) => t.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Profil guru tidak ditemui.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const existing = schoolStore.teachers[idx];
    const updated: ServerTeacherProfile = {
      ...existing,
      ...(body.nama !== undefined ? { nama: clampString(body.nama, 120) || existing.nama } : {}),
      ...(body.kodGuru !== undefined ? { kodGuru: clampString(body.kodGuru, 30) || existing.kodGuru } : {}),
      ...(body.emel !== undefined ? { emel: clampString(body.emel, 160) || existing.emel } : {}),
      ...(body.noTelefon !== undefined ? { noTelefon: clampString(body.noTelefon, 30) } : {}),
      ...(body.jawatan !== undefined ? { jawatan: clampString(body.jawatan, 80) } : {}),
      ...(body.kepakaran !== undefined ? { kepakaran: clampString(body.kepakaran, 120) } : {}),
      ...(Array.isArray(body.kelasIds)
        ? { kelasIds: body.kelasIds.map((x) => clampString(x, 64)).filter(Boolean).slice(0, 10) }
        : {}),
      ...(body.aktif !== undefined ? { aktif: Boolean(body.aktif) } : {}),
    };
    schoolStore.teachers[idx] = updated;
    recordAudit(session.role, 'KEMASKINI_GURU', 'TeacherProfile', id, `Mengemas kini profil guru ${updated.nama}.`);
    saveSchoolStore(schoolStore);
    res.json({ item: updated });
  });

  app.delete('/api/school-data/teachers/:id', (req, res) => {
    const session = requireBearerRole(req);
    if (!session) {
      res.status(401).json({ error: 'Sila log masuk terlebih dahulu.' });
      return;
    }
    if (session.role !== 'ADMIN') {
      res.status(403).json({ error: 'Hanya Pentadbir dibenarkan memadam guru.' });
      return;
    }
    const id = clampString(req.params.id, 64);
    schoolStore.teachers = schoolStore.teachers.filter((t) => t.id !== id);
    recordAudit(session.role, 'PADAM_GURU', 'TeacherProfile', id, `Memadam profil guru ${id}.`);
    saveSchoolStore(schoolStore);
    res.json({ ok: true });
  });

  // ------------------------------------------------------------------
  // Classes CRUD (Admin only)
  // ------------------------------------------------------------------
  app.post('/api/school-data/classes', (req, res) => {
    const session = requireBearerRole(req);
    if (!session) {
      res.status(401).json({ error: 'Sila log masuk terlebih dahulu.' });
      return;
    }
    if (session.role !== 'ADMIN') {
      res.status(403).json({ error: 'Hanya Pentadbir dibenarkan menambah kelas.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const namaKelas = clampString(body.namaKelas, 80);
    const sessionId = clampString(body.sessionId, 64) || schoolStore.academicSessions[0]?.id || 'sesi-2027';
    if (!namaKelas) {
      res.status(400).json({ error: 'Nama kelas diperlukan.' });
      return;
    }
    const item: ServerSchoolClass = {
      id: makeServerId('kelas'),
      namaKelas,
      tahun: clampIntValue(body.tahun, 1, 6),
      aliran: clampString(body.aliran, 60) || 'Perdana',
      guruKelasId: clampString(body.guruKelasId, 64),
      sessionId,
      kapasiti: clampIntValue(body.kapasiti ?? 35, 1, 100),
      aktif: body.aktif !== false,
    };
    schoolStore.classes = [...schoolStore.classes, item];
    recordAudit(session.role, 'TAMBAH_KELAS', 'SchoolClass', item.id, `Menambah kelas baharu ${item.namaKelas}.`);
    saveSchoolStore(schoolStore);
    res.status(201).json({ item });
  });

  app.patch('/api/school-data/classes/:id', (req, res) => {
    const session = requireBearerRole(req);
    if (!session) {
      res.status(401).json({ error: 'Sila log masuk terlebih dahulu.' });
      return;
    }
    if (session.role !== 'ADMIN') {
      res.status(403).json({ error: 'Hanya Pentadbir dibenarkan mengemas kini kelas.' });
      return;
    }
    const id = clampString(req.params.id, 64);
    const idx = schoolStore.classes.findIndex((c) => c.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Kelas tidak ditemui.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const existing = schoolStore.classes[idx];
    const updated: ServerSchoolClass = {
      ...existing,
      ...(body.namaKelas !== undefined ? { namaKelas: clampString(body.namaKelas, 80) || existing.namaKelas } : {}),
      ...(body.tahun !== undefined ? { tahun: clampIntValue(body.tahun, 1, 6) } : {}),
      ...(body.aliran !== undefined ? { aliran: clampString(body.aliran, 60) } : {}),
      ...(body.guruKelasId !== undefined ? { guruKelasId: clampString(body.guruKelasId, 64) } : {}),
      ...(body.kapasiti !== undefined ? { kapasiti: clampIntValue(body.kapasiti, 1, 100) } : {}),
      ...(body.aktif !== undefined ? { aktif: Boolean(body.aktif) } : {}),
    };
    schoolStore.classes[idx] = updated;
    recordAudit(session.role, 'KEMASKINI_KELAS', 'SchoolClass', id, `Mengemas kini kelas ${updated.namaKelas}.`);
    saveSchoolStore(schoolStore);
    res.json({ item: updated });
  });

  app.delete('/api/school-data/classes/:id', (req, res) => {
    const session = requireBearerRole(req);
    if (!session) {
      res.status(401).json({ error: 'Sila log masuk terlebih dahulu.' });
      return;
    }
    if (session.role !== 'ADMIN') {
      res.status(403).json({ error: 'Hanya Pentadbir dibenarkan memadam kelas.' });
      return;
    }
    const id = clampString(req.params.id, 64);
    schoolStore.classes = schoolStore.classes.filter((c) => c.id !== id);
    recordAudit(session.role, 'PADAM_KELAS', 'SchoolClass', id, `Memadam kelas ${id}.`);
    saveSchoolStore(schoolStore);
    res.json({ ok: true });
  });

  // ------------------------------------------------------------------
  // Academic Sessions (Admin only)
  // ------------------------------------------------------------------
  app.post('/api/school-data/sessions', (req, res) => {
    const session = requireBearerRole(req);
    if (!session) {
      res.status(401).json({ error: 'Sila log masuk terlebih dahulu.' });
      return;
    }
    if (session.role !== 'ADMIN') {
      res.status(403).json({ error: 'Hanya Pentadbir dibenarkan menambah sesi akademik.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const namaSesi = clampString(body.namaSesi, 100);
    const tarikhMula = clampString(body.tarikhMula, 20);
    const tarikhTamat = clampString(body.tarikhTamat, 20);
    if (!namaSesi || tarikhMula.length < 8 || tarikhTamat.length < 8) {
      res.status(400).json({ error: 'Sila lengkapkan maklumat sesi akademik.' });
      return;
    }
    const item: ServerAcademicSession = {
      id: makeServerId('sesi'),
      namaSesi,
      tahun: clampIntValue(body.tahun, 2020, 2100),
      tarikhMula,
      tarikhTamat,
      aktif: Boolean(body.aktif),
    };
    schoolStore.academicSessions = [...schoolStore.academicSessions, item];
    recordAudit(session.role, 'TAMBAH_SESI', 'AcademicSession', item.id, `Mencipta sesi ${item.namaSesi}.`);
    saveSchoolStore(schoolStore);
    res.status(201).json({ item });
  });

  app.post('/api/school-data/sessions/:id/activate', (req, res) => {
    const session = requireBearerRole(req);
    if (!session) {
      res.status(401).json({ error: 'Sila log masuk terlebih dahulu.' });
      return;
    }
    if (session.role !== 'ADMIN') {
      res.status(403).json({ error: 'Hanya Pentadbir dibenarkan mengaktifkan sesi akademik.' });
      return;
    }
    const id = clampString(req.params.id, 64);
    schoolStore.academicSessions = schoolStore.academicSessions.map((s) => ({
      ...s,
      aktif: s.id === id,
    }));
    recordAudit(session.role, 'AKTIF_SESI', 'AcademicSession', id, `Mengaktifkan sesi akademik ${id}.`);
    saveSchoolStore(schoolStore);
    res.json({ academicSessions: schoolStore.academicSessions });
  });

  app.delete('/api/school-data/sessions/:id', (req, res) => {
    const session = requireBearerRole(req);
    if (!session) {
      res.status(401).json({ error: 'Sila log masuk terlebih dahulu.' });
      return;
    }
    if (session.role !== 'ADMIN') {
      res.status(403).json({ error: 'Hanya Pentadbir dibenarkan memadam sesi akademik.' });
      return;
    }
    const id = clampString(req.params.id, 64);
    schoolStore.academicSessions = schoolStore.academicSessions.filter((s) => s.id !== id);
    recordAudit(session.role, 'PADAM_SESI', 'AcademicSession', id, `Memadam sesi akademik ${id}.`);
    saveSchoolStore(schoolStore);
    res.json({ ok: true });
  });

  // ------------------------------------------------------------------
  // Tasmik Records CRUD (Shared across Teachers & Admin)
  // ------------------------------------------------------------------
  app.post('/api/school-data/tasmik-records', (req, res) => {
    const session = requireBearerRole(req);
    if (!session) {
      res.status(401).json({ error: 'Sila log masuk terlebih dahulu.' });
      return;
    }
    if (session.role !== 'ADMIN' && session.role !== 'TEACHER') {
      res.status(403).json({ error: 'Hanya Guru Tasmik atau Pentadbir dibenarkan merekod tasmik.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const studentId = clampString(body.studentId, 64);
    const studentName = clampString(body.studentName, 120);
    const surah = clampString(body.surah, 80);
    const tarikh = clampString(body.tarikh, 20);
    const jenisRaw = clampString(body.jenisBacaan, 20);
    const tahapRaw = clampString(body.tahapPenguasaan, 30);
    const statusRaw = clampString(body.statusSemakan, 30);

    const validJenis: JenisBacaanKey[] = ['Iqra', 'Al-Quran', 'Hafazan'];
    const validTahap: TahapPenguasaanKey[] = ['Cemerlang', 'Baik', 'Sederhana', 'Perlu Bimbingan'];
    const validStatus: StatusSemakanKey[] = ['Disahkan', 'Perlu Semakan', 'Ulang Bacaan'];

    if (
      !studentId ||
      !studentName ||
      !surah ||
      tarikh.length < 8 ||
      !validJenis.includes(jenisRaw as JenisBacaanKey) ||
      !validTahap.includes(tahapRaw as TahapPenguasaanKey) ||
      !validStatus.includes(statusRaw as StatusSemakanKey)
    ) {
      res.status(400).json({ error: 'Maklumat rekod tasmik tidak lengkap atau tidak sah.' });
      return;
    }

    const nowIso = new Date().toISOString();
    const ayatMula = clampIntValue(body.ayatMula, 0, 300);
    const ayatTamat = Math.max(ayatMula, clampIntValue(body.ayatTamat, 0, 300));
    const mukaSuratMula = clampIntValue(body.mukaSuratMula ?? 0, 0, 700);
    const mukaSuratTamat = Math.max(mukaSuratMula, clampIntValue(body.mukaSuratTamat ?? 0, 0, 700));
    const jenisBacaan = jenisRaw as JenisBacaanKey;
    const tahapIqra = jenisBacaan === 'Iqra' ? clampString(body.tahapIqra, 30) || 'Iqra 1' : undefined;
    const juzuk = jenisBacaan === 'Iqra' ? 0 : clampIntValue(body.juzuk, 0, 30);

    const item: ServerTasmikRecord = {
      id: makeServerId('rec'),
      studentId,
      studentName,
      ...(body.studentUid ? { studentUid: clampString(body.studentUid, 128) } : {}),
      teacherId: clampString(body.teacherId, 64) || 'guru-tasmik',
      teacherUid: `passcode-${session.role.toLowerCase()}`,
      classId: clampString(body.classId, 64),
      sessionId: clampString(body.sessionId, 64) || schoolStore.academicSessions[0]?.id || 'sesi-2027',
      tarikh,
      jenisBacaan,
      ...(tahapIqra ? { tahapIqra } : {}),
      juzuk,
      surah,
      ayatMula,
      ayatTamat,
      mukaSuratMula,
      mukaSuratTamat,
      tahapPenguasaan: tahapRaw as TahapPenguasaanKey,
      skorTajwid: clampIntValue(body.skorTajwid, 0, 100),
      skorKelancaran: clampIntValue(body.skorKelancaran, 0, 100),
      skorMakhraj: clampIntValue(body.skorMakhraj, 0, 100),
      catatanGuru: clampString(body.catatanGuru, 500),
      statusSemakan: statusRaw as StatusSemakanKey,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    schoolStore.tasmikRecords = [item, ...schoolStore.tasmikRecords];

    let updatedStudent: ServerStudentProfile | undefined;
    schoolStore.students = schoolStore.students.map((st) => {
      if (st.id !== item.studentId) return st;
      updatedStudent = {
        ...st,
        tahapSemasa: item.jenisBacaan === 'Iqra' ? item.tahapIqra || 'Iqra 1' : 'Al-Quran',
        juzukSemasa: item.juzuk,
        surahSemasa: item.surah,
        ayatSemasa: item.ayatTamat,
      };
      return updatedStudent;
    });

    recordAudit(
      session.role,
      'TAMBAH_TASMIK',
      'TasmikRecord',
      item.id,
      `Merekodkan tasmik ${item.studentName} (${item.surah} Ayat ${item.ayatMula}–${item.ayatTamat}).`
    );
    saveSchoolStore(schoolStore);
    res.status(201).json({ item, student: updatedStudent });
  });

  app.patch('/api/school-data/tasmik-records/:id', (req, res) => {
    const session = requireBearerRole(req);
    if (!session) {
      res.status(401).json({ error: 'Sila log masuk terlebih dahulu.' });
      return;
    }
    if (session.role !== 'ADMIN' && session.role !== 'TEACHER') {
      res.status(403).json({ error: 'Akses ditolak.' });
      return;
    }
    const id = clampString(req.params.id, 64);
    const idx = schoolStore.tasmikRecords.findIndex((r) => r.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Rekod tasmik tidak ditemui.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const existing = schoolStore.tasmikRecords[idx];
    const validStatus: StatusSemakanKey[] = ['Disahkan', 'Perlu Semakan', 'Ulang Bacaan'];
    const validTahap: TahapPenguasaanKey[] = ['Cemerlang', 'Baik', 'Sederhana', 'Perlu Bimbingan'];

    const updated: ServerTasmikRecord = {
      ...existing,
      ...(body.tarikh !== undefined ? { tarikh: clampString(body.tarikh, 20) } : {}),
      ...(body.surah !== undefined ? { surah: clampString(body.surah, 80) } : {}),
      ...(body.ayatMula !== undefined ? { ayatMula: clampIntValue(body.ayatMula, 0, 300) } : {}),
      ...(body.ayatTamat !== undefined ? { ayatTamat: clampIntValue(body.ayatTamat, 0, 300) } : {}),
      ...(body.tahapPenguasaan !== undefined && validTahap.includes(body.tahapPenguasaan as TahapPenguasaanKey)
        ? { tahapPenguasaan: body.tahapPenguasaan as TahapPenguasaanKey }
        : {}),
      ...(body.skorTajwid !== undefined ? { skorTajwid: clampIntValue(body.skorTajwid, 0, 100) } : {}),
      ...(body.skorKelancaran !== undefined ? { skorKelancaran: clampIntValue(body.skorKelancaran, 0, 100) } : {}),
      ...(body.skorMakhraj !== undefined ? { skorMakhraj: clampIntValue(body.skorMakhraj, 0, 100) } : {}),
      ...(body.catatanGuru !== undefined ? { catatanGuru: clampString(body.catatanGuru, 500) } : {}),
      ...(body.statusSemakan !== undefined && validStatus.includes(body.statusSemakan as StatusSemakanKey)
        ? { statusSemakan: body.statusSemakan as StatusSemakanKey }
        : {}),
      updatedAt: new Date().toISOString(),
    };

    schoolStore.tasmikRecords[idx] = updated;
    recordAudit(session.role, 'KEMASKINI_TASMIK', 'TasmikRecord', id, `Mengemas kini rekod tasmik ${id}.`);
    saveSchoolStore(schoolStore);
    res.json({ item: updated });
  });

  app.delete('/api/school-data/tasmik-records/:id', (req, res) => {
    const session = requireBearerRole(req);
    if (!session) {
      res.status(401).json({ error: 'Sila log masuk terlebih dahulu.' });
      return;
    }
    if (session.role !== 'ADMIN') {
      res.status(403).json({ error: 'Hanya Pentadbir dibenarkan memadam rekod tasmik.' });
      return;
    }
    const id = clampString(req.params.id, 64);
    schoolStore.tasmikRecords = schoolStore.tasmikRecords.filter((r) => r.id !== id);
    recordAudit(session.role, 'PADAM_TASMIK', 'TasmikRecord', id, `Memadam rekod tasmik ${id}.`);
    saveSchoolStore(schoolStore);
    res.json({ ok: true });
  });

  // ------------------------------------------------------------------
  // Evaluations CRUD (Shared across Teachers & Admin)
  // ------------------------------------------------------------------
  app.post('/api/school-data/evaluations', (req, res) => {
    const session = requireBearerRole(req);
    if (!session) {
      res.status(401).json({ error: 'Sila log masuk terlebih dahulu.' });
      return;
    }
    if (session.role !== 'ADMIN' && session.role !== 'TEACHER') {
      res.status(403).json({ error: 'Akses ditolak.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const studentId = clampString(body.studentId, 64);
    const studentName = clampString(body.studentName, 120);
    const tarikh = clampString(body.tarikh, 20);
    const tempohPenilaian = clampString(body.tempohPenilaian, 80);
    const gredRaw = clampString(body.gredKeseluruhan, 5);
    const validGrades: GredKey[] = ['A', 'B', 'C', 'D'];
    if (!studentId || !studentName || tarikh.length < 8 || !tempohPenilaian || !validGrades.includes(gredRaw as GredKey)) {
      res.status(400).json({ error: 'Maklumat penilaian tidak lengkap.' });
      return;
    }

    const nowIso = new Date().toISOString();
    const item: ServerEvaluation = {
      id: makeServerId('eval'),
      studentId,
      studentName,
      ...(body.studentUid ? { studentUid: clampString(body.studentUid, 128) } : {}),
      teacherId: clampString(body.teacherId, 64) || 'guru-tasmik',
      teacherUid: `passcode-${session.role.toLowerCase()}`,
      classId: clampString(body.classId, 64),
      sessionId: clampString(body.sessionId, 64) || schoolStore.academicSessions[0]?.id || 'sesi-2027',
      tarikh,
      tempohPenilaian,
      markahTajwid: clampIntValue(body.markahTajwid, 0, 100),
      markahFasahah: clampIntValue(body.markahFasahah, 0, 100),
      markahKelancaran: clampIntValue(body.markahKelancaran, 0, 100),
      markahAdab: clampIntValue(body.markahAdab, 0, 100),
      gredKeseluruhan: gredRaw as GredKey,
      ulasan: clampString(body.ulasan, 500),
      cadanganTindakan: clampString(body.cadanganTindakan, 300),
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    schoolStore.evaluations = [item, ...schoolStore.evaluations];
    recordAudit(
      session.role,
      'TAMBAH_PENILAIAN',
      'ReadingEvaluation',
      item.id,
      `Menilai bacaan ${item.studentName} (${item.tempohPenilaian} · Gred ${item.gredKeseluruhan}).`
    );
    saveSchoolStore(schoolStore);
    res.status(201).json({ item });
  });

  app.delete('/api/school-data/evaluations/:id', (req, res) => {
    const session = requireBearerRole(req);
    if (!session) {
      res.status(401).json({ error: 'Sila log masuk terlebih dahulu.' });
      return;
    }
    if (session.role !== 'ADMIN') {
      res.status(403).json({ error: 'Hanya Pentadbir dibenarkan memadam penilaian.' });
      return;
    }
    const id = clampString(req.params.id, 64);
    schoolStore.evaluations = schoolStore.evaluations.filter((e) => e.id !== id);
    recordAudit(session.role, 'PADAM_PENILAIAN', 'ReadingEvaluation', id, `Memadam penilaian ${id}.`);
    saveSchoolStore(schoolStore);
    res.json({ ok: true });
  });

  // ------------------------------------------------------------------
  // School Settings (Admin only)
  // ------------------------------------------------------------------
  app.patch('/api/school-data/settings', (req, res) => {
    const session = requireBearerRole(req);
    if (!session) {
      res.status(401).json({ error: 'Sila log masuk terlebih dahulu.' });
      return;
    }
    if (session.role !== 'ADMIN') {
      res.status(403).json({ error: 'Hanya Pentadbir dibenarkan mengubah tetapan sekolah.' });
      return;
    }
    const body = req.body as Record<string, unknown>;
    const existing = schoolStore.schoolSettings;
    schoolStore.schoolSettings = {
      ...existing,
      namaSekolah: clampString(body.namaSekolah, 140) || existing.namaSekolah,
      kodSekolah: clampString(body.kodSekolah, 20) || existing.kodSekolah,
      ...(body.alamat !== undefined ? { alamat: clampString(body.alamat, 240) } : {}),
      ...(body.daerah !== undefined ? { daerah: clampString(body.daerah, 80) } : {}),
      ...(body.negeri !== undefined ? { negeri: clampString(body.negeri, 80) } : {}),
      ...(body.namaGuruBesar !== undefined ? { namaGuruBesar: clampString(body.namaGuruBesar, 120) } : {}),
      ...(body.namaPenyelarasTasmik !== undefined
        ? { namaPenyelarasTasmik: clampString(body.namaPenyelarasTasmik, 120) }
        : {}),
      tunjukDataDemonstrasi: false,
      targetAyatMingguan: clampIntValue(body.targetAyatMingguan ?? existing.targetAyatMingguan, 1, 500),
    };
    recordAudit(
      session.role,
      'KEMASKINI_TETAPAN',
      'SchoolSettings',
      'main',
      `Mengemas kini tetapan ${schoolStore.schoolSettings.namaSekolah}.`
    );
    saveSchoolStore(schoolStore);
    res.json({ schoolSettings: schoolStore.schoolSettings });
  });

  // ------------------------------------------------------------------
  // Cross-device Home Reading Logs API (unified in schoolStore)
  // ------------------------------------------------------------------
  app.get('/api/home-readings', (req, res) => {
    const session = requireBearerRole(req);
    if (!session) {
      res.status(401).json({ error: 'Sila log masuk terlebih dahulu.' });
      return;
    }
    res.json({ items: schoolStore.homeReadings });
  });

  app.post('/api/home-readings', (req, res) => {
    const session = requireBearerRole(req);
    if (!session) {
      res.status(401).json({ error: 'Sila log masuk terlebih dahulu.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const studentName = clampString(body.studentName, 120);
    const surah = clampString(body.surah, 80);
    const tarikh = clampString(body.tarikh, 20);
    const jenisRaw = clampString(body.jenisBacaan, 20);

    if (
      !studentName ||
      !surah ||
      tarikh.length < 8 ||
      (jenisRaw !== 'Iqra' && jenisRaw !== 'Al-Quran' && jenisRaw !== 'Hafazan')
    ) {
      res.status(400).json({ error: 'Sila lengkapkan nama murid, tarikh, jenis bacaan dan surah.' });
      return;
    }

    const nowIso = new Date().toISOString();
    const ayatMula = clampIntValue(body.ayatMula, 0, 300);
    const ayatTamat = Math.max(ayatMula, clampIntValue(body.ayatTamat, 0, 300));
    const item: ServerHomeReading = {
      id: makeServerId('hr'),
      studentId: clampString(body.studentId, 64) || undefined,
      studentName,
      studentUid: clampString(body.studentUid, 128) || 'passcode-student',
      className: clampString(body.className, 80) || undefined,
      tarikh,
      jenisBacaan: jenisRaw as JenisBacaanKey,
      tahapIqra: jenisRaw === 'Iqra' ? clampString(body.tahapIqra, 30) || 'Iqra 1' : undefined,
      juzuk: jenisRaw === 'Iqra' ? 0 : clampIntValue(body.juzuk, 1, 30),
      surah,
      ayatMula,
      ayatTamat,
      tempohMinit: clampIntValue(body.tempohMinit, 1, 240),
      catatanMurid: clampString(body.catatanMurid, 500) || undefined,
      statusSemakan: 'Menunggu Semakan Guru',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    schoolStore.homeReadings = [item, ...schoolStore.homeReadings].slice(0, 500);
    saveSchoolStore(schoolStore);
    res.status(201).json({ item });
  });

  app.patch('/api/home-readings/:id', (req, res) => {
    const session = requireBearerRole(req);
    if (!session) {
      res.status(401).json({ error: 'Sila log masuk terlebih dahulu.' });
      return;
    }
    if (session.role !== 'TEACHER' && session.role !== 'ADMIN') {
      res.status(403).json({ error: 'Hanya Guru Tasmik atau Pentadbir boleh menyemak bacaan.' });
      return;
    }

    const id = clampString(req.params.id, 64);
    const idx = schoolStore.homeReadings.findIndex((x) => x.id === id);
    if (idx === -1) {
      res.status(404).json({ error: 'Rekod bacaan tidak ditemui.' });
      return;
    }

    const body = req.body as Record<string, unknown>;
    const statusRaw = clampString(body.statusSemakan, 40);
    const validStatuses: HomeStatusKey[] = [
      'Menunggu Semakan Guru',
      'Disemak Guru',
      'Perlu Semakan',
    ];
    if (!validStatuses.includes(statusRaw as HomeStatusKey)) {
      res.status(400).json({ error: 'Status semakan tidak sah.' });
      return;
    }

    const updated: ServerHomeReading = {
      ...schoolStore.homeReadings[idx],
      statusSemakan: statusRaw as HomeStatusKey,
      ulasanGuru: clampString(body.ulasanGuru, 500) || undefined,
      disemakOlehNama: clampString(body.disemakOlehNama, 120) || 'Guru Tasmik',
      updatedAt: new Date().toISOString(),
    };
    schoolStore.homeReadings[idx] = updated;
    recordAudit(session.role, 'SEMAK_BACAAN_RUMAH', 'HomeReading', id, `Menyemak bacaan di rumah (${statusRaw}).`);
    saveSchoolStore(schoolStore);
    res.json({ item: updated });
  });

  app.delete('/api/home-readings/:id', (req, res) => {
    const session = requireBearerRole(req);
    if (!session) {
      res.status(401).json({ error: 'Sila log masuk terlebih dahulu.' });
      return;
    }
    if (session.role !== 'ADMIN') {
      res.status(403).json({ error: 'Hanya Pentadbir dibenarkan memadam rekod.' });
      return;
    }
    const id = clampString(req.params.id, 64);
    schoolStore.homeReadings = schoolStore.homeReadings.filter((x) => x.id !== id);
    recordAudit(session.role, 'PADAM_BACAAN_RUMAH', 'HomeReading', id, `Memadam rekod bacaan di rumah ${id}.`);
    saveSchoolStore(schoolStore);
    res.json({ ok: true });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`SISTEM e-TASMIK server running on port ${PORT}`);
  });
}

startServer();
