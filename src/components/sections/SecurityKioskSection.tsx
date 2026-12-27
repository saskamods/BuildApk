import type { ApkProjectConfig } from '../../types/apk';

interface SecurityKioskSectionProps {
  config: ApkProjectConfig;
  onChange: (updater: (prev: ApkProjectConfig) => ApkProjectConfig) => void;
}

export function SecurityKioskSection({
  config,
  onChange,
}: SecurityKioskSectionProps) {
  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg sm:text-xl font-bold text-slate-900">
          Keamanan, Kiosk & Mode Ujian CBT
        </h2>
        <p className="mt-1 text-xs sm:text-sm text-slate-500">
          Aktifkan blokir tangkapan layar FLAG_SECURE, kunci layar Exambro, PIN
          keluar, dan penyusutan ukuran APK R8.
        </p>
      </div>

      <div className="aed-ai-surface border border-blue-100 rounded-2xl divide-y divide-slate-100">
        <div className="p-5 space-y-4">
          <h3 className="text-sm font-semibold text-slate-900">
            Proteksi Layar & Penguncian Kiosk
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {(
              [
                {
                  key: 'blockScreenshotsFlagSecure',
                  title: 'Blokir Screenshot & Rekam Layar',
                  desc: 'Mengaktifkan FLAG_SECURE pada Window Android',
                },
                {
                  key: 'kioskScreenPinning',
                  title: 'Kunci Layar Kiosk (LockTask)',
                  desc: 'Cegah berpindah aplikasi atau split-screen',
                },
                {
                  key: 'keepScreenAwake',
                  title: 'Layar Tetap Menyala',
                  desc: 'Cegah layar mati otomatis saat aplikasi aktif',
                },
                {
                  key: 'confirmExitDialog',
                  title: 'Konfirmasi Saat Keluar',
                  desc: 'Tampilkan dialog konfirmasi tombol kembali',
                },
              ] as const
            ).map((sec) => (
              <label
                key={sec.key}
                className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50/70 border border-slate-200/80 hover:border-blue-200 cursor-pointer transition-colors"
              >
                <div>
                  <div className="text-xs font-semibold text-slate-800">
                    {sec.title}
                  </div>
                  <div className="text-[11px] text-slate-500">{sec.desc}</div>
                </div>
                <input
                  type="checkbox"
                  checked={config[sec.key]}
                  onChange={(e) =>
                    onChange((prev) => ({
                      ...prev,
                      [sec.key]: e.target.checked,
                    }))
                  }
                  className="aed-switch"
                />
              </label>
            ))}
          </div>

          <div className="pt-1 max-w-xs">
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Kode PIN Keluar Pengawas (Opsional)
            </label>
            <input
              type="text"
              maxLength={12}
              value={config.exitPinCode}
              onChange={(e) =>
                onChange((prev) => ({ ...prev, exitPinCode: e.target.value }))
              }
              placeholder="Kosongkan jika tanpa PIN"
              className="w-full px-3.5 py-2 text-xs font-mono tabular-nums bg-white border border-slate-200 rounded-xl"
            />
          </div>
        </div>

        <div className="p-5 space-y-3.5">
          <h3 className="text-sm font-semibold text-slate-900">
            Jaringan & Optimasi Ukuran APK
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50/70 border border-slate-200/80 hover:border-blue-200 cursor-pointer transition-colors">
              <div>
                <div className="text-xs font-semibold text-slate-800">
                  Izinkan HTTP Lokal (Cleartext)
                </div>
                <div className="text-[11px] text-slate-500">
                  Untuk akses IP server lokal tanpa SSL
                </div>
              </div>
              <input
                type="checkbox"
                checked={config.allowCleartextHttp}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    allowCleartextHttp: e.target.checked,
                  }))
                }
                className="aed-switch"
              />
            </label>

            <label className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-50/70 border border-slate-200/80 hover:border-blue-200 cursor-pointer transition-colors">
              <div>
                <div className="text-xs font-semibold text-slate-800">
                  Kompresi R8 ProGuard
                </div>
                <div className="text-[11px] text-slate-500">
                  Perkecil ukuran file APK rilis secara signifikan
                </div>
              </div>
              <input
                type="checkbox"
                checked={config.enableR8Minify}
                onChange={(e) =>
                  onChange((prev) => ({
                    ...prev,
                    enableR8Minify: e.target.checked,
                  }))
                }
                className="aed-switch"
              />
            </label>
          </div>
        </div>
      </div>
    </div>
  );
}
