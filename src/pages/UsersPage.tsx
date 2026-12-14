import { RefreshCw, ShieldCheck } from 'lucide-react';
import { useTasmik } from '../context/TasmikContext';
import { Role } from '../types/tasmik';

export function UsersPage() {
  const { users, currentUser, loadingData, refreshData, updateUserAccount } = useTasmik();

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="font-display text-2xl font-bold text-[#0B3B2E]">Pengurusan Pengguna</h1>
          <p className="mt-1 text-xs text-[#5E736B]">
            Tetapkan peranan akaun Google yang berdaftar sebagai Pentadbir, Guru Tasmik, atau Murid.
          </p>
        </div>
        <button
          type="button"
          onClick={() => refreshData()}
          disabled={loadingData}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#D4E0DA] bg-white px-3.5 py-2 text-xs font-semibold text-[#0B3B2E] hover:bg-[#F3F7F5] disabled:opacity-50 whitespace-nowrap shrink-0"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loadingData ? 'animate-spin' : ''}`} />
          <span>Segarkan Senarai</span>
        </button>
      </div>

      <div className="rounded-xl border border-[#DCE5E0] bg-white overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-[#E7EEEA] bg-[#F8FAF9] text-xs font-medium text-[#556B63]">
              <tr>
                <th className="px-6 py-3">Nama Pengguna</th>
                <th className="px-6 py-3">Emel</th>
                <th className="px-6 py-3">Peranan</th>
                <th className="px-6 py-3">Status Akaun</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EDF2EF]">
              {users.length === 0 ? (
                <tr>
                  <td colSpan={4} className="px-6 py-10 text-center text-sm text-[#5E736B]">
                    Tiada pengguna berdaftar ditemui.
                  </td>
                </tr>
              ) : (
                users.map((u) => {
                  const isSelf = u.uid === currentUser?.uid;
                  return (
                    <tr key={u.uid} className="hover:bg-[#FAFDFB]">
                      <td className="px-6 py-3.5">
                        <div className="flex items-center gap-2">
                          <ShieldCheck className="h-4 w-4 text-[#C59B27]" />
                          <span className="text-xs font-semibold text-[#0B3B2E]">
                            {u.nama} {isSelf ? '(Anda)' : ''}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-3.5 text-xs text-[#4C6159]">{u.emel}</td>
                      <td className="px-6 py-3.5">
                        <select
                          value={u.role}
                          disabled={isSelf}
                          onChange={(e) => updateUserAccount(u.uid, { role: e.target.value as Role })}
                          className="rounded-lg border border-[#D4E0DA] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0B3B2E] disabled:opacity-60"
                        >
                          <option value={Role.ADMIN}>Pentadbir</option>
                          <option value={Role.TEACHER}>Guru Tasmik</option>
                          <option value={Role.STUDENT}>Murid</option>
                        </select>
                      </td>
                      <td className="px-6 py-3.5">
                        <button
                          type="button"
                          disabled={isSelf}
                          onClick={() => updateUserAccount(u.uid, { aktif: !u.aktif })}
                          className={`rounded-lg border px-3 py-1 text-xs font-medium transition-colors disabled:opacity-60 ${
                            u.aktif
                              ? 'border-[#B9D8CA] bg-[#F2F8F5] text-[#156C47]'
                              : 'border-red-200 bg-red-50 text-red-700'
                          }`}
                        >
                          {u.aktif ? 'Aktif' : 'Digantung'}
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
