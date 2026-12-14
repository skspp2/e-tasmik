import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  auth,
  BOOTSTRAP_ADMIN_EMAIL,
  db,
  handleFirestoreError,
  OperationType,
  signInWithGooglePopup,
  signOutFirebase,
  testConnection,
} from '../firebase';
import {
  DEFAULT_CLASSES,
  DEFAULT_SCHOOL_SETTINGS,
  DEFAULT_SESSIONS,
  ROLE_PROFILES,
} from '../data/schoolDefaults';
import {
  AcademicSession,
  AuditLog,
  BLUEPRINT_LIMITS,
  HomeReading,
  HomeReadingStatus,
  ReadingEvaluation,
  Role,
  SchoolClass,
  SchoolSettings,
  StudentProfile,
  TasmikRecord,
  TeacherProfile,
  ToastMessage,
  UserAccount,
} from '../types/tasmik';

function clampStr(val: string | undefined, max: number): string {
  return (val ?? '').trim().slice(0, max);
}

function clampInt(val: number | undefined, min: number, max: number): number {
  const num = Number.isFinite(val) ? Math.round(Number(val)) : min;
  return Math.max(min, Math.min(max, num));
}

function makeId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now().toString(36)}-${rand}`.replace(/[^a-zA-Z0-9_-]/g, '');
}

interface ServerSchoolSnapshot {
  schoolSettings?: SchoolSettings;
  academicSessions?: AcademicSession[];
  classes?: SchoolClass[];
  teachers?: TeacherProfile[];
  students?: StudentProfile[];
  tasmikRecords?: TasmikRecord[];
  evaluations?: ReadingEvaluation[];
  homeReadings?: HomeReading[];
  auditLogs?: AuditLog[];
}

interface TasmikContextValue {
  authReady: boolean;
  loadingData: boolean;
  firebaseReady: boolean;
  firebaseUser: User | null;
  currentUser: UserAccount | null;
  schoolSettings: SchoolSettings;
  academicSessions: AcademicSession[];
  classes: SchoolClass[];
  teachers: TeacherProfile[];
  students: StudentProfile[];
  tasmikRecords: TasmikRecord[];
  homeReadings: HomeReading[];
  evaluations: ReadingEvaluation[];
  users: UserAccount[];
  auditLogs: AuditLog[];
  toasts: ToastMessage[];
  addToast: (message: string, type?: 'success' | 'info' | 'error') => void;
  dismissToast: (id: string) => void;
  loginWithGoogle: () => Promise<void>;
  loginWithPasscode: (role: Role, passcode: string) => Promise<boolean>;
  setupInitialPasscodes: (
    adminPasscode: string,
    teacherPasscode: string,
    studentPasscode: string
  ) => Promise<boolean>;
  logout: () => Promise<void>;
  refreshData: () => Promise<void>;
  refreshHomeReadings: () => Promise<void>;
  initializeSchoolStructure: () => Promise<void>;

  // Tasmik Records
  addTasmikRecord: (input: Omit<TasmikRecord, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateTasmikRecord: (id: string, patch: Partial<TasmikRecord>) => Promise<void>;
  deleteTasmikRecord: (id: string) => Promise<void>;

  // Home Readings (Cross-Device)
  addHomeReading: (
    input: Omit<
      HomeReading,
      'id' | 'studentUid' | 'statusSemakan' | 'ulasanGuru' | 'disemakOlehNama' | 'createdAt' | 'updatedAt'
    >
  ) => Promise<boolean>;
  reviewHomeReading: (
    id: string,
    statusSemakan: HomeReadingStatus,
    ulasanGuru: string
  ) => Promise<boolean>;
  deleteHomeReading: (id: string) => Promise<void>;

  // Evaluations
  addEvaluation: (input: Omit<ReadingEvaluation, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateEvaluation: (id: string, patch: Partial<ReadingEvaluation>) => Promise<void>;
  deleteEvaluation: (id: string) => Promise<void>;

  // Students
  addStudent: (input: Omit<StudentProfile, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateStudent: (id: string, patch: Partial<StudentProfile>) => Promise<void>;
  deleteStudent: (id: string) => Promise<void>;

  // Teachers
  addTeacher: (input: Omit<TeacherProfile, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateTeacher: (id: string, patch: Partial<TeacherProfile>) => Promise<void>;
  deleteTeacher: (id: string) => Promise<void>;

  // Classes
  addClass: (input: Omit<SchoolClass, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  updateClass: (id: string, patch: Partial<SchoolClass>) => Promise<void>;
  deleteClass: (id: string) => Promise<void>;

  // Sessions
  addSession: (input: Omit<AcademicSession, 'id' | 'createdAt' | 'updatedAt'>) => Promise<void>;
  activateSession: (id: string) => Promise<void>;
  deleteSession: (id: string) => Promise<void>;

  // Users & Settings
  updateUserAccount: (uid: string, patch: Partial<UserAccount>) => Promise<void>;
  updateSchoolSettings: (patch: Partial<SchoolSettings>) => Promise<void>;
}

const TasmikContext = createContext<TasmikContextValue | null>(null);

export function TasmikProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [loadingData, setLoadingData] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [firebaseReady, setFirebaseReady] = useState(false);
  const [passcodeToken, setPasscodeToken] = useState<string | null>(null);
  const [passcodeRole, setPasscodeRole] = useState<Role | null>(null);
  const [currentUser, setCurrentUser] = useState<UserAccount | null>(null);

  // Shared application state (sourced from Firestore or shared Express school store)
  const [schoolSettings, setSchoolSettings] = useState<SchoolSettings>(DEFAULT_SCHOOL_SETTINGS);
  const [academicSessions, setAcademicSessions] = useState<AcademicSession[]>(DEFAULT_SESSIONS);
  const [classes, setClasses] = useState<SchoolClass[]>([]);
  const [teachers, setTeachers] = useState<TeacherProfile[]>([]);
  const [students, setStudents] = useState<StudentProfile[]>([]);
  const [tasmikRecords, setTasmikRecords] = useState<TasmikRecord[]>([]);
  const [homeReadings, setHomeReadings] = useState<HomeReading[]>([]);
  const [evaluations, setEvaluations] = useState<ReadingEvaluation[]>([]);
  const [users, setUsers] = useState<UserAccount[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const addToast = useCallback(
    (message: string, type: 'success' | 'info' | 'error' = 'success') => {
      const id = makeId('toast');
      setToasts((prev) => [...prev.slice(-3), { id, message, type }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 4200);
    },
    [dismissToast]
  );

  // Clean up any legacy localStorage cache from earlier preview builds
  useEffect(() => {
    try {
      localStorage.removeItem('etasmik_skspp_local_v1');
    } catch {
      // Ignore storage cleanup errors
    }
  }, []);

  const applyServerSnapshot = useCallback((data: ServerSchoolSnapshot) => {
    if (data.schoolSettings) {
      setSchoolSettings({ ...data.schoolSettings, tunjukDataDemonstrasi: false });
    }
    if (Array.isArray(data.academicSessions)) {
      setAcademicSessions(data.academicSessions);
    }
    if (Array.isArray(data.classes)) {
      setClasses(data.classes);
    }
    if (Array.isArray(data.teachers)) {
      setTeachers(data.teachers);
    }
    if (Array.isArray(data.students)) {
      setStudents(data.students);
    }
    if (Array.isArray(data.tasmikRecords)) {
      const sorted = [...data.tasmikRecords].sort((a, b) => b.tarikh.localeCompare(a.tarikh));
      setTasmikRecords(sorted);
    }
    if (Array.isArray(data.evaluations)) {
      const sorted = [...data.evaluations].sort((a, b) => b.tarikh.localeCompare(a.tarikh));
      setEvaluations(sorted);
    }
    if (Array.isArray(data.homeReadings)) {
      const sorted = [...data.homeReadings].sort((a, b) => b.tarikh.localeCompare(a.tarikh));
      setHomeReadings(sorted);
    }
    if (Array.isArray(data.auditLogs)) {
      setAuditLogs(data.auditLogs);
    }
  }, []);

  const fetchServerSchoolData = useCallback(
    async (token: string, showSpinner = false) => {
      if (showSpinner) setLoadingData(true);
      try {
        const res = await fetch('/api/school-data', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;
        const data = (await res.json()) as ServerSchoolSnapshot;
        applyServerSnapshot(data);
      } catch {
        // Non-blocking background sync error
      } finally {
        if (showSpinner) setLoadingData(false);
      }
    },
    [applyServerSnapshot]
  );

  // Sync shared server store across devices when authenticated via Role Passcode
  useEffect(() => {
    if (firebaseUser || !passcodeToken || !passcodeRole) return;
    fetchServerSchoolData(passcodeToken, true);

    const onFocus = () => {
      fetchServerSchoolData(passcodeToken);
    };
    window.addEventListener('focus', onFocus);
    const intervalId = window.setInterval(() => {
      fetchServerSchoolData(passcodeToken);
    }, 15000);
    return () => {
      window.removeEventListener('focus', onFocus);
      window.clearInterval(intervalId);
    };
  }, [firebaseUser, passcodeToken, passcodeRole, fetchServerSchoolData]);

  // Startup connection test + Firebase Auth state listener
  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setFirebaseReady(false);
        setAuthReady(true);
        return;
      }

      setLoadingData(true);
      try {
        const uid = user.uid;
        const email = clampStr(user.email ?? '', BLUEPRINT_LIMITS.EMAIL_MAX);
        const displayName = clampStr(user.displayName || email.split('@')[0] || 'Pengguna', BLUEPRINT_LIMITS.NAME_MAX);
        const isBootstrapAdmin =
          Boolean(user.emailVerified) && email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();

        const userRef = doc(db, 'users', uid);
        let profile: UserAccount | null = null;
        try {
          const snap = await getDoc(userRef);
          if (snap.exists()) {
            profile = snap.data() as UserAccount;
          }
        } catch (err) {
          handleFirestoreError(err, OperationType.GET, `users/${uid}`);
        }

        if (isBootstrapAdmin) {
          const adminRef = doc(db, 'admins', uid);
          try {
            const adminSnap = await getDoc(adminRef);
            if (!adminSnap.exists()) {
              await setDoc(adminRef, {
                uid,
                emel: email,
                nama: displayName,
                createdAt: serverTimestamp(),
              });
            }
          } catch (err) {
            handleFirestoreError(err, OperationType.WRITE, `admins/${uid}`);
          }
        }

        if (!profile) {
          const assignedRole = isBootstrapAdmin ? Role.ADMIN : Role.STUDENT;
          const newProfile: UserAccount = {
            uid,
            nama: displayName,
            emel: email,
            role: assignedRole,
            aktif: true,
          };
          try {
            await setDoc(userRef, {
              ...newProfile,
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            profile = newProfile;
          } catch (err) {
            handleFirestoreError(err, OperationType.CREATE, `users/${uid}`);
          }
        } else if (isBootstrapAdmin && profile.role !== Role.ADMIN) {
          try {
            await updateDoc(userRef, {
              role: Role.ADMIN,
              updatedAt: serverTimestamp(),
            });
            profile = { ...profile, role: Role.ADMIN };
          } catch (err) {
            handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
          }
        }

        setCurrentUser(profile);
        setFirebaseReady(true);
      } finally {
        setLoadingData(false);
        setAuthReady(true);
      }
    });
    return unsub;
  }, []);

  const fetchReferenceCollections = useCallback(async (activeUser: UserAccount) => {
    if (!auth.currentUser) return;
    setLoadingData(true);
    try {
      try {
        const settingsSnap = await getDoc(doc(db, 'schoolSettings', 'main'));
        if (settingsSnap.exists()) {
          setSchoolSettings({
            ...(settingsSnap.data() as SchoolSettings),
            tunjukDataDemonstrasi: false,
          });
        } else {
          setSchoolSettings(DEFAULT_SCHOOL_SETTINGS);
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, 'schoolSettings/main');
      }

      if (activeUser.role === Role.ADMIN) {
        try {
          const userSnap = await getDocs(query(collection(db, 'users'), limit(100)));
          setUsers(userSnap.docs.map((d) => d.data() as UserAccount));
        } catch (err) {
          handleFirestoreError(err, OperationType.LIST, 'users');
        }

        try {
          const auditSnap = await getDocs(
            query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'), limit(80))
          );
          setAuditLogs(auditSnap.docs.map((d) => d.data() as AuditLog));
        } catch (err) {
          handleFirestoreError(err, OperationType.LIST, 'auditLogs');
        }
      } else {
        setUsers([activeUser]);
        setAuditLogs([]);
      }
    } finally {
      setLoadingData(false);
    }
  }, []);

  // Live Firestore listeners across all teachers, admins, and students
  useEffect(() => {
    if (!authReady || !firebaseUser || !currentUser || !firebaseReady) return;

    fetchReferenceCollections(currentUser);

    const uid = firebaseUser.uid;
    const role = currentUser.role;

    const unsubSessions = onSnapshot(
      query(collection(db, 'academicSessions'), limit(50)),
      (snap) => {
        setAcademicSessions(snap.docs.map((d) => d.data() as AcademicSession));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'academicSessions');
      }
    );

    const unsubClasses = onSnapshot(
      query(collection(db, 'classes'), limit(100)),
      (snap) => {
        setClasses(snap.docs.map((d) => d.data() as SchoolClass));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'classes');
      }
    );

    const studentsQuery =
      role === Role.ADMIN || role === Role.TEACHER
        ? query(collection(db, 'students'), limit(200))
        : query(collection(db, 'students'), where('uid', '==', uid), limit(5));

    const unsubStudents = onSnapshot(
      studentsQuery,
      (snap) => {
        setStudents(snap.docs.map((d) => d.data() as StudentProfile));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'students');
      }
    );

    let unsubTeachers = () => {};
    if (role === Role.ADMIN || role === Role.TEACHER) {
      unsubTeachers = onSnapshot(
        query(collection(db, 'teachers'), limit(100)),
        (snap) => {
          setTeachers(snap.docs.map((d) => d.data() as TeacherProfile));
        },
        (error) => {
          handleFirestoreError(error, OperationType.LIST, 'teachers');
        }
      );
    } else {
      setTeachers([]);
    }

    const tasmikQuery =
      role === Role.ADMIN || role === Role.TEACHER
        ? query(collection(db, 'tasmikRecords'), orderBy('tarikh', 'desc'), limit(150))
        : query(collection(db, 'tasmikRecords'), where('studentUid', '==', uid), limit(100));

    const evalQuery =
      role === Role.ADMIN || role === Role.TEACHER
        ? query(collection(db, 'evaluations'), orderBy('tarikh', 'desc'), limit(100))
        : query(collection(db, 'evaluations'), where('studentUid', '==', uid), limit(50));

    const homeReadingsQuery =
      role === Role.ADMIN || role === Role.TEACHER
        ? query(collection(db, 'homeReadings'), orderBy('tarikh', 'desc'), limit(150))
        : query(collection(db, 'homeReadings'), where('studentUid', '==', uid), limit(100));

    const unsubTasmik = onSnapshot(
      tasmikQuery,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as TasmikRecord);
        list.sort((a, b) => b.tarikh.localeCompare(a.tarikh));
        setTasmikRecords(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'tasmikRecords');
      }
    );

    const unsubEval = onSnapshot(
      evalQuery,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as ReadingEvaluation);
        list.sort((a, b) => b.tarikh.localeCompare(a.tarikh));
        setEvaluations(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'evaluations');
      }
    );

    const unsubHomeReadings = onSnapshot(
      homeReadingsQuery,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as HomeReading);
        list.sort((a, b) => b.tarikh.localeCompare(a.tarikh));
        setHomeReadings(list);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'homeReadings');
      }
    );

    return () => {
      unsubSessions();
      unsubClasses();
      unsubStudents();
      unsubTeachers();
      unsubTasmik();
      unsubEval();
      unsubHomeReadings();
    };
  }, [authReady, firebaseUser, currentUser?.uid, currentUser?.role, firebaseReady, fetchReferenceCollections]);

  const refreshHomeReadings = useCallback(async () => {
    if (passcodeToken) {
      await fetchServerSchoolData(passcodeToken);
    }
  }, [passcodeToken, fetchServerSchoolData]);

  const refreshData = useCallback(async () => {
    if (firebaseReady && currentUser) {
      await fetchReferenceCollections(currentUser);
      addToast('Data pangkalan awan disegarkan.', 'info');
    } else if (passcodeToken) {
      await fetchServerSchoolData(passcodeToken, true);
      addToast('Data sekolah disegarkan daripada pelayan.', 'info');
    }
  }, [firebaseReady, currentUser, passcodeToken, fetchReferenceCollections, fetchServerSchoolData, addToast]);

  const appendAudit = useCallback(
    async (action: string, entityType: string, entityId: string, summary: string) => {
      if (!currentUser || !firebaseReady) return;
      if (currentUser.role !== Role.ADMIN && currentUser.role !== Role.TEACHER) return;
      const logId = makeId('audit');
      const entry: AuditLog = {
        id: logId,
        actorUid: currentUser.uid,
        actorName: clampStr(currentUser.nama, BLUEPRINT_LIMITS.NAME_MAX),
        actorRole: currentUser.role,
        action: clampStr(action, 80),
        entityType: clampStr(entityType, 60),
        entityId: clampStr(entityId, BLUEPRINT_LIMITS.ID_MAX),
        summary: clampStr(summary, BLUEPRINT_LIMITS.ACTION_MAX),
        createdAt: new Date().toISOString(),
      };
      try {
        await setDoc(doc(db, 'auditLogs', logId), {
          ...entry,
          createdAt: serverTimestamp(),
        });
        setAuditLogs((prev) => [entry, ...prev.slice(0, 79)]);
      } catch {
        // Non-blocking audit log write
      }
    },
    [currentUser, firebaseReady]
  );

  const loginWithGoogle = useCallback(async () => {
    try {
      setPasscodeToken(null);
      setPasscodeRole(null);
      await signInWithGooglePopup();
      addToast('Berjaya log masuk dengan akaun Google.', 'success');
    } catch (error) {
      const msg = error instanceof Error ? error.message : 'Log masuk dibatalkan.';
      if (msg.includes('unauthorized-domain')) {
        const host = typeof window !== 'undefined' ? window.location.hostname : 'domain ini';
        addToast(
          `Domain "${host}" belum dibenarkan di Firebase Console (Authentication → Settings → Authorized domains).`,
          'error'
        );
      } else if (msg.includes('popup-blocked')) {
        addToast('Tetingkap log masuk Google disekat oleh pelayar. Sila benarkan popup untuk laman ini.', 'error');
      } else {
        addToast(`Gagal log masuk: ${msg}`, 'error');
      }
    }
  }, [addToast]);

  const setupInitialPasscodes = useCallback(
    async (adminPasscode: string, teacherPasscode: string, studentPasscode: string) => {
      try {
        const res = await fetch('/api/auth/setup-passcodes', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ adminPasscode, teacherPasscode, studentPasscode }),
        });
        const data = (await res.json()) as { ok?: boolean; error?: string };
        if (!res.ok || !data.ok) {
          addToast(data.error || 'Gagal menetapkan kata laluan peranan.', 'error');
          return false;
        }
        addToast('Kata laluan peranan berjaya diaktifkan. Sila log masuk.', 'success');
        return true;
      } catch {
        addToast('Ralat sambungan pelayan semasa menetapkan kata laluan.', 'error');
        return false;
      }
    },
    [addToast]
  );

  const loginWithPasscode = useCallback(
    async (role: Role, passcode: string) => {
      try {
        const res = await fetch('/api/auth/login-passcode', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ role, passcode }),
        });
        const data = (await res.json()) as { token?: string; role?: Role; error?: string };
        if (!res.ok || !data.token || !data.role) {
          addToast(data.error || 'Kata laluan tidak sah.', 'error');
          return false;
        }

        const verifyRes = await fetch('/api/auth/session', {
          headers: { Authorization: `Bearer ${data.token}` },
        });
        if (!verifyRes.ok) {
          addToast('Sesi gagal disahkan oleh pelayan.', 'error');
          return false;
        }

        setPasscodeToken(data.token);
        setPasscodeRole(data.role);
        setCurrentUser(ROLE_PROFILES[data.role]);
        setFirebaseReady(false);
        addToast(`Berjaya log masuk sebagai ${ROLE_PROFILES[data.role].nama}.`, 'success');
        return true;
      } catch {
        addToast('Ralat sambungan pelayan semasa log masuk.', 'error');
        return false;
      }
    },
    [addToast]
  );

  const logout = useCallback(async () => {
    if (firebaseUser) {
      await signOutFirebase();
    }
    setPasscodeToken(null);
    setPasscodeRole(null);
    setCurrentUser(null);
    setStudents([]);
    setTeachers([]);
    setClasses([]);
    setTasmikRecords([]);
    setEvaluations([]);
    setHomeReadings([]);
    setAuditLogs([]);
    setFirebaseReady(false);
    addToast('Anda telah log keluar. Semua data yang disimpan kekal selamat di pelayan.', 'info');
  }, [firebaseUser, addToast]);

  const initializeSchoolStructure = useCallback(async () => {
    if (!firebaseReady || currentUser?.role !== Role.ADMIN) return;
    setLoadingData(true);
    try {
      const batch = writeBatch(db);
      batch.set(doc(db, 'schoolSettings', 'main'), {
        ...DEFAULT_SCHOOL_SETTINGS,
        tunjukDataDemonstrasi: false,
        updatedAt: serverTimestamp(),
        updatedBy: currentUser.uid,
      });

      for (const s of DEFAULT_SESSIONS) {
        batch.set(doc(db, 'academicSessions', s.id), {
          ...s,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }
      for (const c of DEFAULT_CLASSES) {
        batch.set(doc(db, 'classes', c.id), {
          ...c,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      }

      await batch.commit();
      await appendAudit(
        'INISIALISASI_STRUKTUR',
        'SchoolSettings',
        'main',
        'Mengaktifkan sesi akademik dan senarai kelas asas SK Sri Pulai Perdana.'
      );
      addToast('Sesi akademik dan senarai kelas asas berjaya diaktifkan.', 'success');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'batch_init_structure');
    } finally {
      setLoadingData(false);
    }
  }, [firebaseReady, currentUser, appendAudit, addToast]);

  // ------------------------------------------------------------------
  // CRUD: Tasmik Records
  // ------------------------------------------------------------------
  const addTasmikRecord = useCallback(
    async (input: Omit<TasmikRecord, 'id' | 'createdAt' | 'updatedAt'>) => {
      if (!currentUser) return;
      const id = makeId('rec');
      const record: TasmikRecord = {
        id,
        studentId: clampStr(input.studentId, BLUEPRINT_LIMITS.ID_MAX),
        studentName: clampStr(input.studentName, BLUEPRINT_LIMITS.NAME_MAX),
        ...(input.studentUid ? { studentUid: clampStr(input.studentUid, 128) } : {}),
        teacherId: clampStr(input.teacherId, BLUEPRINT_LIMITS.ID_MAX),
        teacherUid: firebaseReady ? currentUser.uid : clampStr(input.teacherUid || currentUser.uid, 128),
        classId: clampStr(input.classId, BLUEPRINT_LIMITS.ID_MAX),
        sessionId: clampStr(input.sessionId, BLUEPRINT_LIMITS.ID_MAX),
        tarikh: clampStr(input.tarikh, 20),
        jenisBacaan: input.jenisBacaan,
        ...(input.tahapIqra ? { tahapIqra: clampStr(input.tahapIqra, 30) } : {}),
        juzuk: clampInt(input.juzuk, 0, 30),
        surah: clampStr(input.surah, BLUEPRINT_LIMITS.SURAH_MAX),
        ayatMula: clampInt(input.ayatMula, 0, 300),
        ayatTamat: clampInt(input.ayatTamat, 0, 300),
        mukaSuratMula: clampInt(input.mukaSuratMula ?? 0, 0, 700),
        mukaSuratTamat: clampInt(input.mukaSuratTamat ?? 0, 0, 700),
        tahapPenguasaan: input.tahapPenguasaan,
        skorTajwid: clampInt(input.skorTajwid, 0, 100),
        skorKelancaran: clampInt(input.skorKelancaran, 0, 100),
        skorMakhraj: clampInt(input.skorMakhraj, 0, 100),
        catatanGuru: clampStr(input.catatanGuru, BLUEPRINT_LIMITS.NOTES_MAX),
        statusSemakan: input.statusSemakan,
      };

      const studentUpdate = {
        tahapSemasa: record.jenisBacaan === 'Iqra' ? record.tahapIqra || 'Iqra 1' : 'Al-Quran',
        juzukSemasa: record.juzuk,
        surahSemasa: record.surah,
        ayatSemasa: record.ayatTamat,
      };

      if (firebaseReady) {
        try {
          await setDoc(doc(db, 'tasmikRecords', id), {
            ...record,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await updateDoc(doc(db, 'students', record.studentId), {
            ...studentUpdate,
            updatedAt: serverTimestamp(),
          });
          await appendAudit(
            'TAMBAH_TASMIK',
            'TasmikRecord',
            id,
            `Merekodkan tasmik ${record.studentName} (${record.surah} Ayat ${record.ayatMula}–${record.ayatTamat}).`
          );
          addToast('Rekod tasmik berjaya disimpan.', 'success');
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `tasmikRecords/${id}`);
        }
        return;
      }

      if (passcodeToken) {
        try {
          const res = await fetch('/api/school-data/tasmik-records', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${passcodeToken}`,
            },
            body: JSON.stringify(record),
          });
          const data = (await res.json()) as {
            item?: TasmikRecord;
            student?: StudentProfile;
            error?: string;
          };
          if (!res.ok || !data.item) {
            addToast(data.error || 'Gagal menyimpan rekod tasmik.', 'error');
            return;
          }
          setTasmikRecords((prev) => [data.item!, ...prev]);
          if (data.student) {
            setStudents((prev) => prev.map((s) => (s.id === data.student!.id ? data.student! : s)));
          }
          addToast('Rekod tasmik berjaya disimpan dan boleh dilihat oleh guru lain.', 'success');
        } catch {
          addToast('Ralat sambungan pelayan semasa menyimpan rekod tasmik.', 'error');
        }
      }
    },
    [currentUser, firebaseReady, passcodeToken, appendAudit, addToast]
  );

  const updateTasmikRecord = useCallback(
    async (id: string, patch: Partial<TasmikRecord>) => {
      if (firebaseReady) {
        try {
          const cleanPatch: Record<string, unknown> = { updatedAt: serverTimestamp() };
          if (patch.tarikh !== undefined) cleanPatch.tarikh = clampStr(patch.tarikh, 20);
          if (patch.jenisBacaan !== undefined) cleanPatch.jenisBacaan = patch.jenisBacaan;
          if (patch.tahapIqra !== undefined) cleanPatch.tahapIqra = clampStr(patch.tahapIqra, 30);
          if (patch.juzuk !== undefined) cleanPatch.juzuk = clampInt(patch.juzuk, 0, 30);
          if (patch.surah !== undefined) cleanPatch.surah = clampStr(patch.surah, BLUEPRINT_LIMITS.SURAH_MAX);
          if (patch.ayatMula !== undefined) cleanPatch.ayatMula = clampInt(patch.ayatMula, 0, 300);
          if (patch.ayatTamat !== undefined) cleanPatch.ayatTamat = clampInt(patch.ayatTamat, 0, 300);
          if (patch.mukaSuratMula !== undefined) cleanPatch.mukaSuratMula = clampInt(patch.mukaSuratMula, 0, 700);
          if (patch.mukaSuratTamat !== undefined) cleanPatch.mukaSuratTamat = clampInt(patch.mukaSuratTamat, 0, 700);
          if (patch.tahapPenguasaan !== undefined) cleanPatch.tahapPenguasaan = patch.tahapPenguasaan;
          if (patch.skorTajwid !== undefined) cleanPatch.skorTajwid = clampInt(patch.skorTajwid, 0, 100);
          if (patch.skorKelancaran !== undefined) cleanPatch.skorKelancaran = clampInt(patch.skorKelancaran, 0, 100);
          if (patch.skorMakhraj !== undefined) cleanPatch.skorMakhraj = clampInt(patch.skorMakhraj, 0, 100);
          if (patch.catatanGuru !== undefined) cleanPatch.catatanGuru = clampStr(patch.catatanGuru, BLUEPRINT_LIMITS.NOTES_MAX);
          if (patch.statusSemakan !== undefined) cleanPatch.statusSemakan = patch.statusSemakan;

          await updateDoc(doc(db, 'tasmikRecords', id), cleanPatch);
          await appendAudit('KEMASKINI_TASMIK', 'TasmikRecord', id, `Mengemas kini rekod tasmik ${id}.`);
          addToast('Rekod tasmik berjaya dikemas kini.', 'success');
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `tasmikRecords/${id}`);
        }
        return;
      }

      if (passcodeToken) {
        try {
          const res = await fetch(`/api/school-data/tasmik-records/${encodeURIComponent(id)}`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${passcodeToken}`,
            },
            body: JSON.stringify(patch),
          });
          const data = (await res.json()) as { item?: TasmikRecord; error?: string };
          if (!res.ok || !data.item) {
            addToast(data.error || 'Gagal mengemas kini rekod tasmik.', 'error');
            return;
          }
          setTasmikRecords((prev) => prev.map((r) => (r.id === id ? data.item! : r)));
          addToast('Rekod tasmik berjaya dikemas kini.', 'success');
        } catch {
          addToast('Ralat sambungan pelayan semasa mengemas kini rekod.', 'error');
        }
      }
    },
    [firebaseReady, passcodeToken, appendAudit, addToast]
  );

  const deleteTasmikRecord = useCallback(
    async (id: string) => {
      if (firebaseReady) {
        try {
          await deleteDoc(doc(db, 'tasmikRecords', id));
          await appendAudit('PADAM_TASMIK', 'TasmikRecord', id, `Memadam rekod tasmik ${id}.`);
          addToast('Rekod tasmik dipadam.', 'info');
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `tasmikRecords/${id}`);
        }
        return;
      }

      if (passcodeToken) {
        try {
          const res = await fetch(`/api/school-data/tasmik-records/${encodeURIComponent(id)}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${passcodeToken}` },
          });
          if (!res.ok) {
            addToast('Gagal memadam rekod tasmik.', 'error');
            return;
          }
          setTasmikRecords((prev) => prev.filter((r) => r.id !== id));
          addToast('Rekod tasmik dipadam.', 'info');
        } catch {
          addToast('Ralat sambungan pelayan semasa memadam rekod.', 'error');
        }
      }
    },
    [firebaseReady, passcodeToken, appendAudit, addToast]
  );

  // ------------------------------------------------------------------
  // CRUD: Home Readings (Cross-Device Sync)
  // ------------------------------------------------------------------
  const addHomeReading = useCallback(
    async (
      input: Omit<
        HomeReading,
        'id' | 'studentUid' | 'statusSemakan' | 'ulasanGuru' | 'disemakOlehNama' | 'createdAt' | 'updatedAt'
      >
    ) => {
      if (!currentUser) return false;
      const studentName = clampStr(input.studentName, BLUEPRINT_LIMITS.NAME_MAX);
      const surah = clampStr(input.surah, BLUEPRINT_LIMITS.SURAH_MAX);
      const tarikh = clampStr(input.tarikh, 20);
      if (!studentName || !surah || tarikh.length < 8) {
        addToast('Sila lengkapkan nama murid, tarikh dan surah bacaan.', 'error');
        return false;
      }

      const ayatMula = clampInt(input.ayatMula, 0, 300);
      const ayatTamat = Math.max(ayatMula, clampInt(input.ayatTamat, 0, 300));
      const tempohMinit = clampInt(input.tempohMinit, 1, 240);
      const juzuk = input.jenisBacaan === 'Iqra' ? 0 : clampInt(input.juzuk, 1, 30);
      const tahapIqra =
        input.jenisBacaan === 'Iqra' ? clampStr(input.tahapIqra || 'Iqra 1', 30) : undefined;
      const className = clampStr(input.className, 80) || undefined;
      const studentId = clampStr(input.studentId, BLUEPRINT_LIMITS.ID_MAX) || undefined;
      const catatanMurid = clampStr(input.catatanMurid, BLUEPRINT_LIMITS.NOTES_MAX) || undefined;

      if (firebaseReady) {
        const id = makeId('hr');
        try {
          const payload: Record<string, unknown> = {
            id,
            studentName,
            studentUid: currentUser.uid,
            tarikh,
            jenisBacaan: input.jenisBacaan,
            juzuk,
            surah,
            ayatMula,
            ayatTamat,
            tempohMinit,
            statusSemakan: 'Menunggu Semakan Guru' as HomeReadingStatus,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          };
          if (studentId) payload.studentId = studentId;
          if (className) payload.className = className;
          if (tahapIqra) payload.tahapIqra = tahapIqra;
          if (catatanMurid) payload.catatanMurid = catatanMurid;

          await setDoc(doc(db, 'homeReadings', id), payload);
          addToast('Rekod bacaan di rumah berjaya disimpan untuk semakan guru.', 'success');
          return true;
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `homeReadings/${id}`);
          return false;
        }
      }

      if (passcodeToken) {
        try {
          const res = await fetch('/api/home-readings', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${passcodeToken}`,
            },
            body: JSON.stringify({
              studentId,
              studentName,
              studentUid: currentUser.uid,
              className,
              tarikh,
              jenisBacaan: input.jenisBacaan,
              tahapIqra,
              juzuk,
              surah,
              ayatMula,
              ayatTamat,
              tempohMinit,
              catatanMurid,
            }),
          });
          const data = (await res.json()) as { item?: HomeReading; error?: string };
          if (!res.ok || !data.item) {
            addToast(data.error || 'Gagal menyimpan rekod bacaan di rumah.', 'error');
            return false;
          }
          setHomeReadings((prev) => [data.item!, ...prev.filter((x) => x.id !== data.item!.id)]);
          addToast('Bacaan di rumah disimpan dan sedia dilihat pada peranti guru.', 'success');
          return true;
        } catch {
          addToast('Ralat sambungan pelayan semasa menyimpan bacaan.', 'error');
          return false;
        }
      }

      addToast('Sila log masuk terlebih dahulu untuk menyimpan bacaan.', 'error');
      return false;
    },
    [currentUser, firebaseReady, passcodeToken, addToast]
  );

  const reviewHomeReading = useCallback(
    async (id: string, statusSemakan: HomeReadingStatus, ulasanGuru: string) => {
      if (!currentUser || (currentUser.role !== Role.ADMIN && currentUser.role !== Role.TEACHER)) {
        addToast('Hanya guru atau pentadbir boleh menyemak bacaan murid.', 'error');
        return false;
      }

      const cleanUlasan = clampStr(ulasanGuru, BLUEPRINT_LIMITS.NOTES_MAX);
      const reviewerName = clampStr(currentUser.nama, BLUEPRINT_LIMITS.NAME_MAX) || 'Guru Tasmik';

      if (firebaseReady) {
        try {
          await updateDoc(doc(db, 'homeReadings', id), {
            statusSemakan,
            ulasanGuru: cleanUlasan,
            disemakOlehNama: reviewerName,
            updatedAt: serverTimestamp(),
          });
          await appendAudit(
            'SEMAK_BACAAN_RUMAH',
            'HomeReading',
            id,
            `Menyemak bacaan di rumah (${statusSemakan}).`
          );
          addToast('Semakan bacaan di rumah berjaya disimpan.', 'success');
          return true;
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `homeReadings/${id}`);
          return false;
        }
      }

      if (passcodeToken) {
        try {
          const res = await fetch(`/api/home-readings/${encodeURIComponent(id)}`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${passcodeToken}`,
            },
            body: JSON.stringify({
              statusSemakan,
              ulasanGuru: cleanUlasan,
              disemakOlehNama: reviewerName,
            }),
          });
          const data = (await res.json()) as { item?: HomeReading; error?: string };
          if (!res.ok || !data.item) {
            addToast(data.error || 'Gagal menyimpan semakan bacaan.', 'error');
            return false;
          }
          setHomeReadings((prev) => prev.map((x) => (x.id === id ? data.item! : x)));
          addToast('Semakan bacaan di rumah berjaya disimpan.', 'success');
          return true;
        } catch {
          addToast('Ralat sambungan pelayan semasa menyemak bacaan.', 'error');
          return false;
        }
      }

      return false;
    },
    [currentUser, firebaseReady, passcodeToken, appendAudit, addToast]
  );

  const deleteHomeReading = useCallback(
    async (id: string) => {
      if (currentUser?.role !== Role.ADMIN) return;
      if (firebaseReady) {
        try {
          await deleteDoc(doc(db, 'homeReadings', id));
          await appendAudit('PADAM_BACAAN_RUMAH', 'HomeReading', id, `Memadam rekod bacaan di rumah ${id}.`);
          addToast('Rekod bacaan di rumah dipadam.', 'info');
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `homeReadings/${id}`);
        }
        return;
      }

      if (passcodeToken) {
        try {
          const res = await fetch(`/api/home-readings/${encodeURIComponent(id)}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${passcodeToken}` },
          });
          if (!res.ok) {
            addToast('Gagal memadam rekod bacaan di rumah.', 'error');
            return;
          }
          setHomeReadings((prev) => prev.filter((x) => x.id !== id));
          addToast('Rekod bacaan di rumah dipadam.', 'info');
        } catch {
          addToast('Ralat sambungan pelayan semasa memadam rekod.', 'error');
        }
      }
    },
    [currentUser?.role, firebaseReady, passcodeToken, appendAudit, addToast]
  );

  // ------------------------------------------------------------------
  // CRUD: Evaluations
  // ------------------------------------------------------------------
  const addEvaluation = useCallback(
    async (input: Omit<ReadingEvaluation, 'id' | 'createdAt' | 'updatedAt'>) => {
      if (!currentUser) return;
      const id = makeId('eval');
      const payload: ReadingEvaluation = {
        id,
        studentId: clampStr(input.studentId, BLUEPRINT_LIMITS.ID_MAX),
        studentName: clampStr(input.studentName, BLUEPRINT_LIMITS.NAME_MAX),
        ...(input.studentUid ? { studentUid: clampStr(input.studentUid, 128) } : {}),
        teacherId: clampStr(input.teacherId, BLUEPRINT_LIMITS.ID_MAX),
        teacherUid: firebaseReady ? currentUser.uid : clampStr(input.teacherUid || currentUser.uid, 128),
        classId: clampStr(input.classId, BLUEPRINT_LIMITS.ID_MAX),
        sessionId: clampStr(input.sessionId, BLUEPRINT_LIMITS.ID_MAX),
        tarikh: clampStr(input.tarikh, 20),
        tempohPenilaian: clampStr(input.tempohPenilaian, 80),
        markahTajwid: clampInt(input.markahTajwid, 0, 100),
        markahFasahah: clampInt(input.markahFasahah, 0, 100),
        markahKelancaran: clampInt(input.markahKelancaran, 0, 100),
        markahAdab: clampInt(input.markahAdab, 0, 100),
        gredKeseluruhan: input.gredKeseluruhan,
        ulasan: clampStr(input.ulasan, BLUEPRINT_LIMITS.NOTES_MAX),
        cadanganTindakan: clampStr(input.cadanganTindakan, BLUEPRINT_LIMITS.ACTION_MAX),
      };

      if (firebaseReady) {
        try {
          await setDoc(doc(db, 'evaluations', id), {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await appendAudit(
            'TAMBAH_PENILAIAN',
            'ReadingEvaluation',
            id,
            `Menilai bacaan ${payload.studentName} (${payload.tempohPenilaian} · Gred ${payload.gredKeseluruhan}).`
          );
          addToast('Penilaian bacaan berjaya disimpan.', 'success');
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `evaluations/${id}`);
        }
        return;
      }

      if (passcodeToken) {
        try {
          const res = await fetch('/api/school-data/evaluations', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${passcodeToken}`,
            },
            body: JSON.stringify(payload),
          });
          const data = (await res.json()) as { item?: ReadingEvaluation; error?: string };
          if (!res.ok || !data.item) {
            addToast(data.error || 'Gagal menyimpan penilaian bacaan.', 'error');
            return;
          }
          setEvaluations((prev) => [data.item!, ...prev]);
          addToast('Penilaian bacaan berjaya disimpan.', 'success');
        } catch {
          addToast('Ralat sambungan pelayan semasa menyimpan penilaian.', 'error');
        }
      }
    },
    [currentUser, firebaseReady, passcodeToken, appendAudit, addToast]
  );

  const updateEvaluation = useCallback(
    async (id: string, patch: Partial<ReadingEvaluation>) => {
      if (!firebaseReady) return;
      try {
        const cleanPatch: Record<string, unknown> = { updatedAt: serverTimestamp() };
        if (patch.tarikh !== undefined) cleanPatch.tarikh = clampStr(patch.tarikh, 20);
        if (patch.tempohPenilaian !== undefined) cleanPatch.tempohPenilaian = clampStr(patch.tempohPenilaian, 80);
        if (patch.markahTajwid !== undefined) cleanPatch.markahTajwid = clampInt(patch.markahTajwid, 0, 100);
        if (patch.markahFasahah !== undefined) cleanPatch.markahFasahah = clampInt(patch.markahFasahah, 0, 100);
        if (patch.markahKelancaran !== undefined) cleanPatch.markahKelancaran = clampInt(patch.markahKelancaran, 0, 100);
        if (patch.markahAdab !== undefined) cleanPatch.markahAdab = clampInt(patch.markahAdab, 0, 100);
        if (patch.gredKeseluruhan !== undefined) cleanPatch.gredKeseluruhan = patch.gredKeseluruhan;
        if (patch.ulasan !== undefined) cleanPatch.ulasan = clampStr(patch.ulasan, BLUEPRINT_LIMITS.NOTES_MAX);
        if (patch.cadanganTindakan !== undefined) cleanPatch.cadanganTindakan = clampStr(patch.cadanganTindakan, BLUEPRINT_LIMITS.ACTION_MAX);

        await updateDoc(doc(db, 'evaluations', id), cleanPatch);
        await appendAudit('KEMASKINI_PENILAIAN', 'ReadingEvaluation', id, `Mengemas kini penilaian ${id}.`);
        addToast('Penilaian bacaan dikemas kini.', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `evaluations/${id}`);
      }
    },
    [firebaseReady, appendAudit, addToast]
  );

  const deleteEvaluation = useCallback(
    async (id: string) => {
      if (firebaseReady) {
        try {
          await deleteDoc(doc(db, 'evaluations', id));
          await appendAudit('PADAM_PENILAIAN', 'ReadingEvaluation', id, `Memadam penilaian ${id}.`);
          addToast('Penilaian dipadam.', 'info');
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `evaluations/${id}`);
        }
        return;
      }

      if (passcodeToken) {
        try {
          const res = await fetch(`/api/school-data/evaluations/${encodeURIComponent(id)}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${passcodeToken}` },
          });
          if (!res.ok) {
            addToast('Gagal memadam penilaian.', 'error');
            return;
          }
          setEvaluations((prev) => prev.filter((e) => e.id !== id));
          addToast('Penilaian dipadam.', 'info');
        } catch {
          addToast('Ralat sambungan pelayan semasa memadam penilaian.', 'error');
        }
      }
    },
    [firebaseReady, passcodeToken, appendAudit, addToast]
  );

  // ------------------------------------------------------------------
  // CRUD: Students
  // ------------------------------------------------------------------
  const addStudent = useCallback(
    async (input: Omit<StudentProfile, 'id' | 'createdAt' | 'updatedAt'>) => {
      const id = makeId('murid');
      const payload: StudentProfile = {
        id,
        nama: clampStr(input.nama, BLUEPRINT_LIMITS.NAME_MAX),
        kodMurid: clampStr(input.kodMurid, BLUEPRINT_LIMITS.CODE_MAX),
        classId: clampStr(input.classId, BLUEPRINT_LIMITS.ID_MAX),
        namaKelas: clampStr(input.namaKelas, 80),
        tahun: clampInt(input.tahun, 1, 6),
        jantina: input.jantina,
        guruTasmikId: clampStr(input.guruTasmikId, BLUEPRINT_LIMITS.ID_MAX),
        namaPenjaga: clampStr(input.namaPenjaga, BLUEPRINT_LIMITS.NAME_MAX),
        telefonPenjaga: clampStr(input.telefonPenjaga, BLUEPRINT_LIMITS.PHONE_MAX),
        tahapSemasa: clampStr(input.tahapSemasa, 40),
        juzukSemasa: clampInt(input.juzukSemasa, 0, 30),
        surahSemasa: clampStr(input.surahSemasa, BLUEPRINT_LIMITS.SURAH_MAX),
        ayatSemasa: clampInt(input.ayatSemasa, 0, 300),
        ...(input.uid ? { uid: clampStr(input.uid, 128) } : {}),
        aktif: input.aktif,
      };
      if (firebaseReady) {
        try {
          await setDoc(doc(db, 'students', id), {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await appendAudit('TAMBAH_MURID', 'StudentProfile', id, `Mendaftarkan murid ${payload.nama} (${payload.namaKelas}).`);
          addToast(`Murid ${payload.nama} berjaya ditambah.`, 'success');
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `students/${id}`);
        }
        return;
      }

      if (passcodeToken) {
        try {
          const res = await fetch('/api/school-data/students', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${passcodeToken}`,
            },
            body: JSON.stringify(payload),
          });
          const data = (await res.json()) as { item?: StudentProfile; error?: string };
          if (!res.ok || !data.item) {
            addToast(data.error || 'Gagal mendaftar murid.', 'error');
            return;
          }
          setStudents((prev) => [...prev, data.item!]);
          addToast(`Murid ${data.item.nama} berjaya disimpan dan boleh dilihat oleh semua guru.`, 'success');
        } catch {
          addToast('Ralat sambungan pelayan semasa mendaftar murid.', 'error');
        }
      }
    },
    [firebaseReady, passcodeToken, appendAudit, addToast]
  );

  const updateStudent = useCallback(
    async (id: string, patch: Partial<StudentProfile>) => {
      if (firebaseReady) {
        try {
          const cleanPatch: Record<string, unknown> = { updatedAt: serverTimestamp() };
          if (patch.nama !== undefined) cleanPatch.nama = clampStr(patch.nama, BLUEPRINT_LIMITS.NAME_MAX);
          if (patch.kodMurid !== undefined) cleanPatch.kodMurid = clampStr(patch.kodMurid, BLUEPRINT_LIMITS.CODE_MAX);
          if (patch.classId !== undefined) cleanPatch.classId = clampStr(patch.classId, BLUEPRINT_LIMITS.ID_MAX);
          if (patch.namaKelas !== undefined) cleanPatch.namaKelas = clampStr(patch.namaKelas, 80);
          if (patch.tahun !== undefined) cleanPatch.tahun = clampInt(patch.tahun, 1, 6);
          if (patch.jantina !== undefined) cleanPatch.jantina = patch.jantina;
          if (patch.guruTasmikId !== undefined) cleanPatch.guruTasmikId = clampStr(patch.guruTasmikId, BLUEPRINT_LIMITS.ID_MAX);
          if (patch.namaPenjaga !== undefined) cleanPatch.namaPenjaga = clampStr(patch.namaPenjaga, BLUEPRINT_LIMITS.NAME_MAX);
          if (patch.telefonPenjaga !== undefined) cleanPatch.telefonPenjaga = clampStr(patch.telefonPenjaga, BLUEPRINT_LIMITS.PHONE_MAX);
          if (patch.tahapSemasa !== undefined) cleanPatch.tahapSemasa = clampStr(patch.tahapSemasa, 40);
          if (patch.juzukSemasa !== undefined) cleanPatch.juzukSemasa = clampInt(patch.juzukSemasa, 0, 30);
          if (patch.surahSemasa !== undefined) cleanPatch.surahSemasa = clampStr(patch.surahSemasa, BLUEPRINT_LIMITS.SURAH_MAX);
          if (patch.ayatSemasa !== undefined) cleanPatch.ayatSemasa = clampInt(patch.ayatSemasa, 0, 300);
          if (patch.uid !== undefined) cleanPatch.uid = clampStr(patch.uid, 128);
          if (patch.aktif !== undefined) cleanPatch.aktif = patch.aktif;

          await updateDoc(doc(db, 'students', id), cleanPatch);
          await appendAudit('KEMASKINI_MURID', 'StudentProfile', id, `Mengemas kini maklumat murid ${id}.`);
          addToast('Profil murid berjaya dikemas kini.', 'success');
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `students/${id}`);
        }
        return;
      }

      if (passcodeToken) {
        try {
          const res = await fetch(`/api/school-data/students/${encodeURIComponent(id)}`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${passcodeToken}`,
            },
            body: JSON.stringify(patch),
          });
          const data = (await res.json()) as { item?: StudentProfile; error?: string };
          if (!res.ok || !data.item) {
            addToast(data.error || 'Gagal mengemas kini murid.', 'error');
            return;
          }
          setStudents((prev) => prev.map((s) => (s.id === id ? data.item! : s)));
          addToast('Profil murid berjaya dikemas kini.', 'success');
        } catch {
          addToast('Ralat sambungan pelayan semasa mengemas kini murid.', 'error');
        }
      }
    },
    [firebaseReady, passcodeToken, appendAudit, addToast]
  );

  const deleteStudent = useCallback(
    async (id: string) => {
      if (firebaseReady) {
        try {
          await deleteDoc(doc(db, 'students', id));
          await appendAudit('PADAM_MURID', 'StudentProfile', id, `Memadam profil murid ${id}.`);
          addToast('Profil murid dipadam.', 'info');
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `students/${id}`);
        }
        return;
      }

      if (passcodeToken) {
        try {
          const res = await fetch(`/api/school-data/students/${encodeURIComponent(id)}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${passcodeToken}` },
          });
          if (!res.ok) {
            addToast('Gagal memadam profil murid.', 'error');
            return;
          }
          setStudents((prev) => prev.filter((s) => s.id !== id));
          addToast('Profil murid dipadam.', 'info');
        } catch {
          addToast('Ralat sambungan pelayan semasa memadam murid.', 'error');
        }
      }
    },
    [firebaseReady, passcodeToken, appendAudit, addToast]
  );

  // ------------------------------------------------------------------
  // CRUD: Teachers
  // ------------------------------------------------------------------
  const addTeacher = useCallback(
    async (input: Omit<TeacherProfile, 'id' | 'createdAt' | 'updatedAt'>) => {
      const id = makeId('guru');
      const payload: TeacherProfile = {
        id,
        nama: clampStr(input.nama, BLUEPRINT_LIMITS.NAME_MAX),
        kodGuru: clampStr(input.kodGuru, BLUEPRINT_LIMITS.CODE_MAX),
        emel: clampStr(input.emel, BLUEPRINT_LIMITS.EMAIL_MAX),
        noTelefon: clampStr(input.noTelefon, BLUEPRINT_LIMITS.PHONE_MAX),
        jawatan: clampStr(input.jawatan, 80),
        kepakaran: clampStr(input.kepakaran, 120),
        kelasIds: input.kelasIds.slice(0, BLUEPRINT_LIMITS.CLASSES_LIST_MAX),
        aktif: input.aktif,
        ...(input.uid ? { uid: clampStr(input.uid, 128) } : {}),
      };
      if (firebaseReady) {
        try {
          await setDoc(doc(db, 'teachers', id), {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await appendAudit('TAMBAH_GURU', 'TeacherProfile', id, `Mendaftarkan guru tasmik ${payload.nama}.`);
          addToast(`Guru ${payload.nama} berjaya ditambah.`, 'success');
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `teachers/${id}`);
        }
        return;
      }

      if (passcodeToken) {
        try {
          const res = await fetch('/api/school-data/teachers', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${passcodeToken}`,
            },
            body: JSON.stringify(payload),
          });
          const data = (await res.json()) as { item?: TeacherProfile; error?: string };
          if (!res.ok || !data.item) {
            addToast(data.error || 'Gagal menambah guru.', 'error');
            return;
          }
          setTeachers((prev) => [...prev, data.item!]);
          addToast(`Guru ${data.item.nama} berjaya ditambah.`, 'success');
        } catch {
          addToast('Ralat sambungan pelayan semasa menambah guru.', 'error');
        }
      }
    },
    [firebaseReady, passcodeToken, appendAudit, addToast]
  );

  const updateTeacher = useCallback(
    async (id: string, patch: Partial<TeacherProfile>) => {
      if (firebaseReady) {
        try {
          const cleanPatch: Record<string, unknown> = { updatedAt: serverTimestamp() };
          if (patch.nama !== undefined) cleanPatch.nama = clampStr(patch.nama, BLUEPRINT_LIMITS.NAME_MAX);
          if (patch.kodGuru !== undefined) cleanPatch.kodGuru = clampStr(patch.kodGuru, BLUEPRINT_LIMITS.CODE_MAX);
          if (patch.emel !== undefined) cleanPatch.emel = clampStr(patch.emel, BLUEPRINT_LIMITS.EMAIL_MAX);
          if (patch.noTelefon !== undefined) cleanPatch.noTelefon = clampStr(patch.noTelefon, BLUEPRINT_LIMITS.PHONE_MAX);
          if (patch.jawatan !== undefined) cleanPatch.jawatan = clampStr(patch.jawatan, 80);
          if (patch.kepakaran !== undefined) cleanPatch.kepakaran = clampStr(patch.kepakaran, 120);
          if (patch.kelasIds !== undefined) cleanPatch.kelasIds = patch.kelasIds.slice(0, BLUEPRINT_LIMITS.CLASSES_LIST_MAX);
          if (patch.aktif !== undefined) cleanPatch.aktif = patch.aktif;
          if (patch.uid !== undefined) cleanPatch.uid = clampStr(patch.uid, 128);

          await updateDoc(doc(db, 'teachers', id), cleanPatch);
          await appendAudit('KEMASKINI_GURU', 'TeacherProfile', id, `Mengemas kini profil guru ${id}.`);
          addToast('Maklumat guru berjaya dikemas kini.', 'success');
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `teachers/${id}`);
        }
        return;
      }

      if (passcodeToken) {
        try {
          const res = await fetch(`/api/school-data/teachers/${encodeURIComponent(id)}`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${passcodeToken}`,
            },
            body: JSON.stringify(patch),
          });
          const data = (await res.json()) as { item?: TeacherProfile; error?: string };
          if (!res.ok || !data.item) {
            addToast(data.error || 'Gagal mengemas kini maklumat guru.', 'error');
            return;
          }
          setTeachers((prev) => prev.map((t) => (t.id === id ? data.item! : t)));
          addToast('Maklumat guru berjaya dikemas kini.', 'success');
        } catch {
          addToast('Ralat sambungan pelayan semasa mengemas kini guru.', 'error');
        }
      }
    },
    [firebaseReady, passcodeToken, appendAudit, addToast]
  );

  const deleteTeacher = useCallback(
    async (id: string) => {
      if (firebaseReady) {
        try {
          await deleteDoc(doc(db, 'teachers', id));
          await appendAudit('PADAM_GURU', 'TeacherProfile', id, `Memadam profil guru ${id}.`);
          addToast('Profil guru dipadam.', 'info');
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `teachers/${id}`);
        }
        return;
      }

      if (passcodeToken) {
        try {
          const res = await fetch(`/api/school-data/teachers/${encodeURIComponent(id)}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${passcodeToken}` },
          });
          if (!res.ok) {
            addToast('Gagal memadam profil guru.', 'error');
            return;
          }
          setTeachers((prev) => prev.filter((t) => t.id !== id));
          addToast('Profil guru dipadam.', 'info');
        } catch {
          addToast('Ralat sambungan pelayan semasa memadam guru.', 'error');
        }
      }
    },
    [firebaseReady, passcodeToken, appendAudit, addToast]
  );

  // ------------------------------------------------------------------
  // CRUD: Classes
  // ------------------------------------------------------------------
  const addClass = useCallback(
    async (input: Omit<SchoolClass, 'id' | 'createdAt' | 'updatedAt'>) => {
      const id = makeId('kelas');
      const payload: SchoolClass = {
        id,
        namaKelas: clampStr(input.namaKelas, 80),
        tahun: clampInt(input.tahun, 1, 6),
        aliran: clampStr(input.aliran || 'Perdana', 60),
        guruKelasId: clampStr(input.guruKelasId, BLUEPRINT_LIMITS.ID_MAX),
        sessionId: clampStr(input.sessionId, BLUEPRINT_LIMITS.ID_MAX),
        kapasiti: clampInt(input.kapasiti ?? 35, 1, 100),
        aktif: input.aktif,
      };
      if (firebaseReady) {
        try {
          await setDoc(doc(db, 'classes', id), {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await appendAudit('TAMBAH_KELAS', 'SchoolClass', id, `Menambah kelas baharu ${payload.namaKelas}.`);
          addToast(`Kelas ${payload.namaKelas} berjaya ditambah.`, 'success');
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `classes/${id}`);
        }
        return;
      }

      if (passcodeToken) {
        try {
          const res = await fetch('/api/school-data/classes', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${passcodeToken}`,
            },
            body: JSON.stringify(payload),
          });
          const data = (await res.json()) as { item?: SchoolClass; error?: string };
          if (!res.ok || !data.item) {
            addToast(data.error || 'Gagal menambah kelas.', 'error');
            return;
          }
          setClasses((prev) => [...prev, data.item!]);
          addToast(`Kelas ${data.item.namaKelas} berjaya ditambah.`, 'success');
        } catch {
          addToast('Ralat sambungan pelayan semasa menambah kelas.', 'error');
        }
      }
    },
    [firebaseReady, passcodeToken, appendAudit, addToast]
  );

  const updateClass = useCallback(
    async (id: string, patch: Partial<SchoolClass>) => {
      if (firebaseReady) {
        try {
          const cleanPatch: Record<string, unknown> = { updatedAt: serverTimestamp() };
          if (patch.namaKelas !== undefined) cleanPatch.namaKelas = clampStr(patch.namaKelas, 80);
          if (patch.tahun !== undefined) cleanPatch.tahun = clampInt(patch.tahun, 1, 6);
          if (patch.aliran !== undefined) cleanPatch.aliran = clampStr(patch.aliran, 60);
          if (patch.guruKelasId !== undefined) cleanPatch.guruKelasId = clampStr(patch.guruKelasId, BLUEPRINT_LIMITS.ID_MAX);
          if (patch.sessionId !== undefined) cleanPatch.sessionId = clampStr(patch.sessionId, BLUEPRINT_LIMITS.ID_MAX);
          if (patch.kapasiti !== undefined) cleanPatch.kapasiti = clampInt(patch.kapasiti, 1, 100);
          if (patch.aktif !== undefined) cleanPatch.aktif = patch.aktif;

          await updateDoc(doc(db, 'classes', id), cleanPatch);
          await appendAudit('KEMASKINI_KELAS', 'SchoolClass', id, `Mengemas kini maklumat kelas ${id}.`);
          addToast('Maklumat kelas dikemas kini.', 'success');
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `classes/${id}`);
        }
        return;
      }

      if (passcodeToken) {
        try {
          const res = await fetch(`/api/school-data/classes/${encodeURIComponent(id)}`, {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${passcodeToken}`,
            },
            body: JSON.stringify(patch),
          });
          const data = (await res.json()) as { item?: SchoolClass; error?: string };
          if (!res.ok || !data.item) {
            addToast(data.error || 'Gagal mengemas kini kelas.', 'error');
            return;
          }
          setClasses((prev) => prev.map((c) => (c.id === id ? data.item! : c)));
          addToast('Maklumat kelas dikemas kini.', 'success');
        } catch {
          addToast('Ralat sambungan pelayan semasa mengemas kini kelas.', 'error');
        }
      }
    },
    [firebaseReady, passcodeToken, appendAudit, addToast]
  );

  const deleteClass = useCallback(
    async (id: string) => {
      if (firebaseReady) {
        try {
          await deleteDoc(doc(db, 'classes', id));
          await appendAudit('PADAM_KELAS', 'SchoolClass', id, `Memadam kelas ${id}.`);
          addToast('Kelas dipadam.', 'info');
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `classes/${id}`);
        }
        return;
      }

      if (passcodeToken) {
        try {
          const res = await fetch(`/api/school-data/classes/${encodeURIComponent(id)}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${passcodeToken}` },
          });
          if (!res.ok) {
            addToast('Gagal memadam kelas.', 'error');
            return;
          }
          setClasses((prev) => prev.filter((c) => c.id !== id));
          addToast('Kelas dipadam.', 'info');
        } catch {
          addToast('Ralat sambungan pelayan semasa memadam kelas.', 'error');
        }
      }
    },
    [firebaseReady, passcodeToken, appendAudit, addToast]
  );

  // ------------------------------------------------------------------
  // CRUD: Academic Sessions
  // ------------------------------------------------------------------
  const addSession = useCallback(
    async (input: Omit<AcademicSession, 'id' | 'createdAt' | 'updatedAt'>) => {
      const id = makeId('sesi');
      const payload: AcademicSession = {
        id,
        namaSesi: clampStr(input.namaSesi, 100),
        tahun: clampInt(input.tahun, 2020, 2100),
        tarikhMula: clampStr(input.tarikhMula, 20),
        tarikhTamat: clampStr(input.tarikhTamat, 20),
        aktif: input.aktif,
      };
      if (firebaseReady) {
        try {
          await setDoc(doc(db, 'academicSessions', id), {
            ...payload,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await appendAudit('TAMBAH_SESI', 'AcademicSession', id, `Mencipta sesi ${payload.namaSesi}.`);
          addToast(`Sesi ${payload.namaSesi} ditambah.`, 'success');
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, `academicSessions/${id}`);
        }
        return;
      }

      if (passcodeToken) {
        try {
          const res = await fetch('/api/school-data/sessions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${passcodeToken}`,
            },
            body: JSON.stringify(payload),
          });
          const data = (await res.json()) as { item?: AcademicSession; error?: string };
          if (!res.ok || !data.item) {
            addToast(data.error || 'Gagal menambah sesi akademik.', 'error');
            return;
          }
          setAcademicSessions((prev) => [...prev, data.item!]);
          addToast(`Sesi ${data.item.namaSesi} ditambah.`, 'success');
        } catch {
          addToast('Ralat sambungan pelayan semasa menambah sesi.', 'error');
        }
      }
    },
    [firebaseReady, passcodeToken, appendAudit, addToast]
  );

  const activateSession = useCallback(
    async (id: string) => {
      if (firebaseReady) {
        try {
          const batch = writeBatch(db);
          for (const s of academicSessions) {
            batch.update(doc(db, 'academicSessions', s.id), {
              aktif: s.id === id,
              updatedAt: serverTimestamp(),
            });
          }
          await batch.commit();
          await appendAudit('AKTIF_SESI', 'AcademicSession', id, `Mengaktifkan sesi akademik ${id}.`);
          addToast('Sesi akademik aktif telah ditukar.', 'success');
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `academicSessions/${id}`);
        }
        return;
      }

      if (passcodeToken) {
        try {
          const res = await fetch(`/api/school-data/sessions/${encodeURIComponent(id)}/activate`, {
            method: 'POST',
            headers: { Authorization: `Bearer ${passcodeToken}` },
          });
          const data = (await res.json()) as { academicSessions?: AcademicSession[]; error?: string };
          if (!res.ok || !data.academicSessions) {
            addToast(data.error || 'Gagal menukar sesi akademik aktif.', 'error');
            return;
          }
          setAcademicSessions(data.academicSessions);
          addToast('Sesi akademik aktif telah ditukar.', 'success');
        } catch {
          addToast('Ralat sambungan pelayan semasa menukar sesi aktif.', 'error');
        }
      }
    },
    [firebaseReady, passcodeToken, academicSessions, appendAudit, addToast]
  );

  const deleteSession = useCallback(
    async (id: string) => {
      if (firebaseReady) {
        try {
          await deleteDoc(doc(db, 'academicSessions', id));
          await appendAudit('PADAM_SESI', 'AcademicSession', id, `Memadam sesi akademik ${id}.`);
          addToast('Sesi akademik dipadam.', 'info');
        } catch (err) {
          handleFirestoreError(err, OperationType.DELETE, `academicSessions/${id}`);
        }
        return;
      }

      if (passcodeToken) {
        try {
          const res = await fetch(`/api/school-data/sessions/${encodeURIComponent(id)}`, {
            method: 'DELETE',
            headers: { Authorization: `Bearer ${passcodeToken}` },
          });
          if (!res.ok) {
            addToast('Gagal memadam sesi akademik.', 'error');
            return;
          }
          setAcademicSessions((prev) => prev.filter((s) => s.id !== id));
          addToast('Sesi akademik dipadam.', 'info');
        } catch {
          addToast('Ralat sambungan pelayan semasa memadam sesi.', 'error');
        }
      }
    },
    [firebaseReady, passcodeToken, appendAudit, addToast]
  );

  // ------------------------------------------------------------------
  // Users & School Settings
  // ------------------------------------------------------------------
  const updateUserAccount = useCallback(
    async (uid: string, patch: Partial<UserAccount>) => {
      if (!firebaseReady) return;
      try {
        const cleanPatch: Record<string, unknown> = { updatedAt: serverTimestamp() };
        if (patch.nama !== undefined) cleanPatch.nama = clampStr(patch.nama, BLUEPRINT_LIMITS.NAME_MAX);
        if (patch.role !== undefined) cleanPatch.role = patch.role;
        if (patch.aktif !== undefined) cleanPatch.aktif = patch.aktif;
        if (patch.teacherId !== undefined) cleanPatch.teacherId = clampStr(patch.teacherId, BLUEPRINT_LIMITS.ID_MAX);
        if (patch.studentId !== undefined) cleanPatch.studentId = clampStr(patch.studentId, BLUEPRINT_LIMITS.ID_MAX);

        await updateDoc(doc(db, 'users', uid), cleanPatch);
        setUsers((prev) => prev.map((u) => (u.uid === uid ? { ...u, ...patch } : u)));
        await appendAudit('KEMASKINI_PENGGUNA', 'UserAccount', uid, `Mengemas kini peranan/status pengguna ${uid}.`);
        addToast('Akaun pengguna berjaya dikemas kini.', 'success');
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
      }
    },
    [firebaseReady, appendAudit, addToast]
  );

  const updateSchoolSettings = useCallback(
    async (patch: Partial<SchoolSettings>) => {
      const merged: SchoolSettings = {
        ...schoolSettings,
        ...patch,
        tunjukDataDemonstrasi: false,
        namaSekolah: clampStr(patch.namaSekolah ?? schoolSettings.namaSekolah, BLUEPRINT_LIMITS.SCHOOL_NAME_MAX),
        kodSekolah: clampStr(patch.kodSekolah ?? schoolSettings.kodSekolah, 20),
        targetAyatMingguan: clampInt(patch.targetAyatMingguan ?? schoolSettings.targetAyatMingguan, 1, 500),
      };
      if (firebaseReady) {
        try {
          await setDoc(doc(db, 'schoolSettings', 'main'), {
            ...merged,
            updatedAt: serverTimestamp(),
            updatedBy: currentUser?.uid || '',
          });
          setSchoolSettings(merged);
          await appendAudit('KEMASKINI_TETAPAN', 'SchoolSettings', 'main', `Mengemas kini tetapan ${merged.namaSekolah}.`);
          addToast('Tetapan sekolah berjaya disimpan.', 'success');
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, 'schoolSettings/main');
        }
        return;
      }

      if (passcodeToken) {
        try {
          const res = await fetch('/api/school-data/settings', {
            method: 'PATCH',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${passcodeToken}`,
            },
            body: JSON.stringify(merged),
          });
          const data = (await res.json()) as { schoolSettings?: SchoolSettings; error?: string };
          if (!res.ok || !data.schoolSettings) {
            addToast(data.error || 'Gagal menyimpan tetapan sekolah.', 'error');
            return;
          }
          setSchoolSettings(data.schoolSettings);
          addToast('Tetapan sekolah berjaya disimpan.', 'success');
        } catch {
          addToast('Ralat sambungan pelayan semasa menyimpan tetapan.', 'error');
        }
      }
    },
    [schoolSettings, firebaseReady, passcodeToken, currentUser?.uid, appendAudit, addToast]
  );

  return (
    <TasmikContext.Provider
      value={{
        authReady,
        loadingData,
        firebaseReady,
        firebaseUser,
        currentUser,
        schoolSettings,
        academicSessions,
        classes,
        teachers,
        students,
        tasmikRecords,
        homeReadings,
        evaluations,
        users,
        auditLogs,
        toasts,
        addToast,
        dismissToast,
        loginWithGoogle,
        loginWithPasscode,
        setupInitialPasscodes,
        logout,
        refreshData,
        refreshHomeReadings,
        initializeSchoolStructure,
        addTasmikRecord,
        updateTasmikRecord,
        deleteTasmikRecord,
        addHomeReading,
        reviewHomeReading,
        deleteHomeReading,
        addEvaluation,
        updateEvaluation,
        deleteEvaluation,
        addStudent,
        updateStudent,
        deleteStudent,
        addTeacher,
        updateTeacher,
        deleteTeacher,
        addClass,
        updateClass,
        deleteClass,
        addSession,
        activateSession,
        deleteSession,
        updateUserAccount,
        updateSchoolSettings,
      }}
    >
      {children}
    </TasmikContext.Provider>
  );
}

export function useTasmik() {
  const ctx = useContext(TasmikContext);
  if (!ctx) {
    throw new Error('useTasmik mesti digunakan di dalam TasmikProvider.');
  }
  return ctx;
}
