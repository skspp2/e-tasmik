import React, { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  Check,
  Eye,
  EyeOff,
  GraduationCap,
  KeyRound,
  Lock,
  LogIn,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { useTasmik } from '../../context/TasmikContext';
import { Role } from '../../types/tasmik';
import { SchoolLogo } from '../common/SchoolLogo';

const ROLE_OPTIONS = [
  {
    role: Role.ADMIN,
    title: 'Pentadbir',
    subtitle: 'Pengurusan penuh sistem',
    icon: ShieldCheck,
  },
  {
    role: Role.TEACHER,
    title: 'Guru Tasmik',
    subtitle: 'Rekod & penilaian murid',
    icon: Users,
  },
  {
    role: Role.STUDENT,
    title: 'Murid',
    subtitle: 'Semak rekod & sejarah',
    icon: GraduationCap,
  },
] as const;

export function LoginPage() {
  const {
    loginWithGoogle,
    loginWithPasscode,
    setupInitialPasscodes,
    schoolSettings,
    toasts,
    dismissToast,
  } = useTasmik();
  const [imgError, setImgError] = useState(false);
  const [signingIn, setSigningIn] = useState(false);

  const isStaticPagesHost =
    import.meta.env.VITE_GITHUB_PAGES === 'true' ||
    (typeof window !== 'undefined' && window.location.hostname.endsWith('.github.io'));

  const [checkingStatus, setCheckingStatus] = useState(!isStaticPagesHost);
  const [serverAuthAvailable, setServerAuthAvailable] = useState(!isStaticPagesHost);
  const [passcodesConfigured, setPasscodesConfigured] = useState(false);

  // Unified Role Selector + Password Login
  const [selectedRole, setSelectedRole] = useState<Role>(Role.ADMIN);
  const [passcode, setPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [submittingPasscode, setSubmittingPasscode] = useState(false);
  const passwordInputRef = useRef<HTMLInputElement | null>(null);

  // First-run passcode setup state (when env secrets are not configured yet)
  const [adminSetup, setAdminSetup] = useState('');
  const [teacherSetup, setTeacherSetup] = useState('');
  const [studentSetup, setStudentSetup] = useState('');
  const [savingSetup, setSavingSetup] = useState(false);

  useEffect(() => {
    if (isStaticPagesHost) {
      setCheckingStatus(false);
      setServerAuthAvailable(false);
      setPasscodesConfigured(false);
      return;
    }

    let active = true;
    fetch('/api/auth/passcode-status')
      .then(async (res) => {
        const contentType = res.headers.get('content-type') || '';
        if (!res.ok || !contentType.includes('application/json')) {
          throw new Error('Static hosting');
        }
        return (await res.json()) as { configured?: boolean };
      })
      .then((data) => {
        if (active) {
          setServerAuthAvailable(true);
          setPasscodesConfigured(Boolean(data.configured));
        }
      })
      .catch(() => {
        if (active) {
          setServerAuthAvailable(false);
          setPasscodesConfigured(false);
        }
      })
      .finally(() => {
        if (active) setCheckingStatus(false);
      });
    return () => {
      active = false;
    };
  }, [isStaticPagesHost]);

  const handleSelectRole = (role: Role) => {
    setSelectedRole(role);
    window.setTimeout(() => {
      passwordInputRef.current?.focus();
    }, 30);
  };

  const handleGoogleLogin = async () => {
    setSigningIn(true);
    try {
      await loginWithGoogle();
    } finally {
      setSigningIn(false);
    }
  };

  const handlePasscodeLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmittingPasscode(true);
    try {
      const ok = await loginWithPasscode(selectedRole, passcode);
      if (ok) {
        setPasscode('');
      }
    } finally {
      setSubmittingPasscode(false);
    }
  };

  const handleInitialSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSetup(true);
    try {
      const ok = await setupInitialPasscodes(adminSetup, teacherSetup, studentSetup);
      if (ok) {
        setPasscodesConfigured(true);
        setAdminSetup('');
        setTeacherSetup('');
        setStudentSetup('');
      }
    } finally {
      setSavingSetup(false);
    }
  };

  const activeRoleMeta =
    ROLE_OPTIONS.find((item) => item.role === selectedRole) ?? ROLE_OPTIONS[0];

  return (
    <div className="min-h-screen bg-[#F6F8F7] flex flex-col lg:flex-row">
      {/* Compact Mobile Header (above-the-fold login on phones) */}
      <div className="flex items-center justify-between bg-[#0B3B2E] px-5 py-4 text-white lg:hidden">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#C59B27]/80 bg-white p-1">
            <SchoolLogo className="h-full w-full" />
          </div>
          <div className="min-w-0">
            <p className="font-display text-sm font-bold tracking-tight text-white truncate">
              {schoolSettings.namaSekolah}
            </p>
            <p className="text-[11px] font-medium text-[#E6C567] truncate">
              SISTEM e-TASMIK · {schoolSettings.kodSekolah}
            </p>
          </div>
        </div>
      </div>

      {/* Desktop Left Visual Column */}
      <div className="relative hidden lg:flex lg:flex-1 lg:flex-col lg:justify-between overflow-hidden bg-[#0B3B2E] p-12 text-white">
        {!imgError ? (
          <img
            src={`${import.meta.env.BASE_URL}src/assets/images/surau_tasmik_banner_1797264733469.jpg`}
            alt="Ruang Tasmik al-Quran SK Sri Pulai Perdana"
            referrerPolicy="no-referrer"
            onError={() => setImgError(true)}
            className="absolute inset-0 h-full w-full object-cover opacity-35"
          />
        ) : (
          <div className="absolute inset-0 bg-gradient-to-br from-[#0B3B2E] via-[#0F4B3A] to-[#06281E]" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-[#06281E]/95 via-[#0B3B2E]/70 to-[#0B3B2E]/50" />

        <div className="relative z-10 flex items-center gap-3.5">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl border border-[#C59B27]/80 bg-white p-1.5 shadow-sm">
            <SchoolLogo className="h-full w-full" />
          </div>
          <div>
            <p className="font-display text-base font-bold tracking-tight text-white">
              {schoolSettings.namaSekolah}
            </p>
            <p className="text-xs font-medium text-[#E6C567]">
              {schoolSettings.kodSekolah} · {schoolSettings.daerah}, {schoolSettings.negeri}
            </p>
          </div>
        </div>

        <div className="relative z-10 my-10 max-w-xl">
          <p className="text-xs font-semibold tracking-wide text-[#E6C567]">
            Program j-QAF & Pemantauan Bacaan al-Quran
          </p>
          <h1 className="mt-2 font-display text-4xl font-bold leading-tight text-white [text-wrap:balance]">
            Sistem Pengurusan dan Pemantauan Tasmik Bersepadu
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-[#D7E6DF]">
            Memudahkan guru tasmik merekod kemajuan Iqra dan al-Quran murid secara masa nyata, menyelaras penilaian tajwid dan fasahah, serta memaparkan laporan prestasi kepada pihak pentadbiran dan murid.
          </p>

          <div className="mt-8 grid grid-cols-3 gap-4 border-t border-white/15 pt-6">
            <div>
              <p className="font-display text-xl font-bold text-[#E6C567] tabular-nums">30 Juzuk</p>
              <p className="mt-0.5 text-xs text-[#C6DBD2]">Jejak Al-Quran & Iqra 1–6</p>
            </div>
            <div>
              <p className="font-display text-xl font-bold text-[#E6C567] tabular-nums">3 Peranan</p>
              <p className="mt-0.5 text-xs text-[#C6DBD2]">Pentadbir, Guru & Murid</p>
            </div>
            <div>
              <p className="font-display text-xl font-bold text-[#E6C567] tabular-nums">Masa Nyata</p>
              <p className="mt-0.5 text-xs text-[#C6DBD2]">Segerak Pangkalan Awan</p>
            </div>
          </div>
        </div>

        <div className="relative z-10 text-xs text-[#B6CFC5]">
          Hak Cipta Terpelihara · {schoolSettings.namaSekolah} ({schoolSettings.kodSekolah})
        </div>
      </div>

      {/* Authentication Column (Unified Phone & Laptop) */}
      <div className="flex flex-1 items-center justify-center p-4 sm:p-8 lg:w-[540px] lg:flex-none lg:bg-white lg:p-10">
        <div className="w-full max-w-md space-y-5">
          <div>
            <h2 className="font-display text-xl font-bold text-[#0B3B2E] sm:text-2xl">
              Log Masuk Sistem e-Tasmik
            </h2>
            <p className="mt-1 text-xs text-[#566C63] sm:text-sm">
              Pilih peranan anda dan masukkan kata laluan untuk meneruskan.
            </p>
          </div>

          {checkingStatus ? (
            <div className="rounded-xl border border-[#DCE5E0] bg-white p-5 text-center text-xs text-[#5E736B]">
              Menyemak mod sambungan sistem...
            </div>
          ) : !serverAuthAvailable ? (
            <div className="rounded-xl border border-[#DCE5E0] bg-white p-5 space-y-4">
              <div>
                <p className="text-xs font-bold text-[#0B3B2E]">
                  Log Masuk Pangkalan Awan Firebase
                </p>
                <p className="mt-1 text-xs leading-relaxed text-[#566C63]">
                  Aplikasi sedang dipaparkan melalui pengehosan statik (seperti GitHub Pages). Sila log masuk menggunakan Akaun Google untuk menyegerakkan data guru, murid, dan rekod tasmik secara langsung dengan Firebase.
                </p>
              </div>
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={signingIn}
                className="flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-lg bg-[#0B3B2E] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#114D3C] disabled:opacity-60"
              >
                <LogIn className="h-4 w-4 text-[#E6C567]" />
                <span>{signingIn ? 'Menyambungkan Akaun...' : 'Log Masuk dengan Akaun Google'}</span>
              </button>
              <p className="text-[11px] leading-relaxed text-[#60756D]">
                Nota Pentadbir: Pastikan domain GitHub Pages anda (contoh: <span className="font-mono">nama-anda.github.io</span>) telah dimasukkan dalam Firebase Console &rarr; Authentication &rarr; Settings &rarr; Authorized domains.
              </p>
            </div>
          ) : (
            <>
              <div className="rounded-xl border border-[#DCE5E0] bg-white p-4 sm:bg-[#FAFDFB] sm:p-5">
                {!passcodesConfigured ? (
                  <form onSubmit={handleInitialSetup} className="space-y-3.5">
                    <div className="flex items-center gap-2 text-[#0B3B2E]">
                      <KeyRound className="h-4 w-4 text-[#C59B27]" />
                      <h3 className="text-xs font-bold">
                        Aktifkan Kata Laluan Peranan (Kali Pertama)
                      </h3>
                    </div>
                <p className="text-xs leading-relaxed text-[#5C7269]">
                  Masukkan kata laluan untuk ketiga-tiga peranan di bawah bagi mengaktifkan skrin log masuk, atau tetapkan dalam Settings &rarr; Secrets.
                </p>

                <div>
                  <label className="block text-xs font-medium text-[#2A4239]">
                    Kata Laluan Pentadbir
                  </label>
                  <input
                    type="password"
                    required
                    minLength={4}
                    maxLength={128}
                    value={adminSetup}
                    onChange={(e) => setAdminSetup(e.target.value)}
                    placeholder="Kata laluan Pentadbir"
                    className="mt-1 min-h-[44px] w-full rounded-lg border border-[#D4E0DA] bg-white px-3.5 py-2.5 text-sm text-[#111C18] focus:border-[#0B3B2E] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#2A4239]">
                    Kata Laluan Guru Tasmik
                  </label>
                  <input
                    type="password"
                    required
                    minLength={4}
                    maxLength={128}
                    value={teacherSetup}
                    onChange={(e) => setTeacherSetup(e.target.value)}
                    placeholder="Kata laluan Guru Tasmik"
                    className="mt-1 min-h-[44px] w-full rounded-lg border border-[#D4E0DA] bg-white px-3.5 py-2.5 text-sm text-[#111C18] focus:border-[#0B3B2E] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#2A4239]">
                    Kata Laluan Murid
                  </label>
                  <input
                    type="password"
                    required
                    minLength={4}
                    maxLength={128}
                    value={studentSetup}
                    onChange={(e) => setStudentSetup(e.target.value)}
                    placeholder="Kata laluan Murid"
                    className="mt-1 min-h-[44px] w-full rounded-lg border border-[#D4E0DA] bg-white px-3.5 py-2.5 text-sm text-[#111C18] focus:border-[#0B3B2E] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={savingSetup}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-[#0B3B2E] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#114D3C] disabled:opacity-60"
                >
                  <Lock className="h-4 w-4 text-[#E6C567]" />
                  <span>{savingSetup ? 'Menyimpan...' : 'Simpan & Teruskan ke Log Masuk'}</span>
                </button>
              </form>
            ) : (
              /* Single-View Role Picker + Password Input */
              <form onSubmit={handlePasscodeLogin} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#0B3B2E]">
                    1. Pilih Peranan
                  </label>
                  <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {ROLE_OPTIONS.map((item) => {
                      const Icon = item.icon;
                      const isSelected = selectedRole === item.role;
                      return (
                        <button
                          key={item.role}
                          type="button"
                          onClick={() => handleSelectRole(item.role)}
                          aria-pressed={isSelected}
                          className={`flex min-h-[52px] items-center justify-between gap-2.5 rounded-xl border px-3.5 py-2.5 text-left transition-colors sm:flex-col sm:items-start sm:justify-center sm:gap-1.5 sm:py-3 ${
                            isSelected
                              ? 'border-[#0B3B2E] bg-[#0B3B2E] text-white'
                              : 'border-[#DCE5E0] bg-white text-[#111C18] hover:border-[#0B3B2E]/60 hover:bg-[#F4F8F6]'
                          }`}
                        >
                          <div className="flex w-full items-center justify-between gap-2">
                            <Icon
                              className={`h-4 w-4 shrink-0 ${
                                isSelected ? 'text-[#E6C567]' : 'text-[#0B3B2E]'
                              }`}
                            />
                            {isSelected && (
                              <Check className="h-3.5 w-3.5 shrink-0 text-[#E6C567]" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1 sm:flex-none">
                            <p className="font-display text-xs font-bold truncate">
                              {item.title}
                            </p>
                            <p
                              className={`text-[11px] truncate sm:hidden ${
                                isSelected ? 'text-[#D3E4DD]' : 'text-[#5E736B]'
                              }`}
                            >
                              {item.subtitle}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="role-passcode"
                    className="block text-xs font-semibold text-[#0B3B2E]"
                  >
                    2. Masukkan Kata Laluan ({activeRoleMeta.title})
                  </label>
                  <div className="relative mt-1.5">
                    <input
                      ref={passwordInputRef}
                      id="role-passcode"
                      type={showPasscode ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={passcode}
                      onChange={(e) => setPasscode(e.target.value)}
                      placeholder={`Masukkan kata laluan ${activeRoleMeta.title.toLowerCase()}`}
                      className="min-h-[48px] w-full rounded-lg border border-[#D4E0DA] bg-white py-3 pl-3.5 pr-12 text-base text-[#111C18] focus:border-[#0B3B2E] focus:outline-none sm:text-sm"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasscode((prev) => !prev)}
                      aria-label={showPasscode ? 'Sembunyikan kata laluan' : 'Tunjuk kata laluan'}
                      className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-md text-[#5E736B] hover:bg-[#F3F7F5] hover:text-[#0B3B2E]"
                    >
                      {showPasscode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submittingPasscode}
                  className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-lg bg-[#0B3B2E] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#114D3C] disabled:opacity-60"
                >
                  <LogIn className="h-4 w-4 text-[#E6C567]" />
                  <span>
                    {submittingPasscode
                      ? 'Mengesahkan...'
                      : `Log Masuk sebagai ${activeRoleMeta.title}`}
                  </span>
                </button>
              </form>
            )}
              </div>

              {/* Firebase Google Login */}
              <div className="border-t border-[#E6EEEA] pt-4">
                <p className="text-xs font-semibold text-[#2E463D]">
                  Atau Segerak Pangkalan Awan Firebase
                </p>
                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={signingIn}
                  className="mt-2.5 flex min-h-[44px] w-full items-center justify-center gap-2.5 rounded-lg border border-[#D4E0DA] bg-white px-4 py-2.5 text-xs font-semibold text-[#0B3B2E] transition-colors hover:bg-[#F3F7F5] disabled:opacity-60"
                >
                  <LogIn className="h-4 w-4 text-[#C59B27]" />
                  <span>{signingIn ? 'Menyambungkan Akaun...' : 'Log Masuk dengan Akaun Google'}</span>
                </button>
              </div>
            </>
          )}

          <div className="flex items-center gap-2 text-xs text-[#60756D]">
            <BookOpen className="h-3.5 w-3.5 shrink-0 text-[#C59B27]" />
            <span>
              {schoolSettings.namaSekolah} ({schoolSettings.kodSekolah}) · Sesuai untuk telefon & komputer riba
            </span>
          </div>
        </div>
      </div>

      {/* Login Toast Notifications */}
      {toasts.length > 0 && (
        <div className="fixed bottom-4 right-4 z-50 flex max-w-sm flex-col gap-2">
          {toasts.map((toast) => (
            <div
              key={toast.id}
              role="status"
              className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-3 text-xs font-medium shadow-lg ${
                toast.type === 'error'
                  ? 'border-red-200 bg-red-50 text-red-800'
                  : toast.type === 'info'
                  ? 'border-[#C59B27]/40 bg-[#FBF6E8] text-[#6B4F0D]'
                  : 'border-[#B9D8CA] bg-[#0B3B2E] text-white'
              }`}
            >
              <span>{toast.message}</span>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="opacity-70 hover:opacity-100"
                aria-label="Tutup notifikasi"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
