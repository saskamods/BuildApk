import { useMemo, useState } from 'react';
import type { ChangeEvent } from 'react';
import {
  CopyPlus,
  Download,
  FolderOpen,
  Plus,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { createDefaultProject } from '../../constants/presets';
import type { ApkProjectConfig, EngineType } from '../../types/apk';

interface ProjectsHistorySectionProps {
  projects: ApkProjectConfig[];
  activeProjectId: string;
  onSelectProject: (project: ApkProjectConfig) => void;
  onCreateNewProject: () => void;
  onDuplicateProject: (project: ApkProjectConfig) => void;
  onDeleteProject: (id: string) => void;
  onImportProjectJson: (project: ApkProjectConfig) => void;
  onNotify: (message: string) => void;
}

export function ProjectsHistorySection({
  projects,
  activeProjectId,
  onSelectProject,
  onCreateNewProject,
  onDuplicateProject,
  onDeleteProject,
  onImportProjectJson,
  onNotify,
}: ProjectsHistorySectionProps) {
  const [query, setQuery] = useState('');
  const [engineFilter, setEngineFilter] = useState<'all' | EngineType>('all');

  const filtered = useMemo(() => {
    return projects.filter((p) => {
      const matchesEngine =
        engineFilter === 'all' || p.engine === engineFilter;
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        p.appName.toLowerCase().includes(q) ||
        p.packageId.toLowerCase().includes(q) ||
        p.targetUrl.toLowerCase().includes(q);
      return matchesEngine && matchesQuery;
    });
  }, [projects, query, engineFilter]);

  const exportJson = (proj: ApkProjectConfig) => {
    const json = JSON.stringify(proj, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${proj.packageId}-aedstudio.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<ApkProjectConfig>;
      if (!parsed.appName || !parsed.packageId) {
        onNotify('Format berkas JSON tidak valid.');
        return;
      }
      const def = createDefaultProject();
      onImportProjectJson({
        ...def,
        ...parsed,
        permissions: {
          ...def.permissions,
          ...(parsed.permissions || {}),
        },
        keystoreInfo: {
          ...def.keystoreInfo,
          ...(parsed.keystoreInfo || {}),
        },
        adsConfig: {
          ...def.adsConfig,
          ...(parsed.adsConfig || {}),
        },
        splashImageMode: parsed.splashImageMode || 'logo',
        splashCustomDataUrl: parsed.splashCustomDataUrl || '',
        id: `proj-${Date.now()}`,
        updatedAt: new Date().toISOString(),
      });
    } catch {
      onNotify('Gagal membaca berkas JSON proyek.');
    } finally {
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Proyek Tersimpan
          </h2>
          <p className="mt-0.5 text-xs sm:text-sm text-slate-500">
            Kelola, duplikasi, atau ekspor konfigurasi proyek Aed Studio Apk.
          </p>
        </div>

        <div className="flex items-center gap-2 self-start">
          <label className="cursor-pointer px-3 py-1.5 text-xs font-semibold text-blue-700 bg-white hover:bg-blue-50 border border-blue-200 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0">
            <Upload className="w-3.5 h-3.5" />
            <span>Impor JSON</span>
            <input
              type="file"
              accept=".json"
              onChange={handleImportFile}
              className="hidden"
            />
          </label>
          <button
            type="button"
            onClick={onCreateNewProject}
            className="px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Proyek Baru</span>
          </button>
        </div>
      </div>

      <div className="aed-ai-surface rounded-2xl overflow-hidden">
        <div className="p-3.5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari aplikasi atau package ID..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-600"
            />
          </div>

          <div className="inline-flex items-center gap-1 p-1 bg-blue-50/70 rounded-lg self-start">
            {(
              [
                { id: 'all', label: 'Semua' },
                { id: 'webview', label: 'WebView' },
                { id: 'twa', label: 'TWA' },
                { id: 'kiosk', label: 'Kiosk' },
              ] as const
            ).map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setEngineFilter(f.id)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  engineFilter === f.id
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:text-blue-700'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="p-8 text-center space-y-2.5">
            <div className="text-sm font-semibold text-slate-900">
              Proyek tidak ditemukan
            </div>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setEngineFilter('all');
              }}
              className="px-3.5 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-lg"
            >
              Tampilkan Semua
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-100 bg-blue-50/30 text-slate-500 font-semibold">
                  <th className="py-2.5 px-4">Aplikasi</th>
                  <th className="py-2.5 px-4">Package ID</th>
                  <th className="py-2.5 px-4">Mesin</th>
                  <th className="py-2.5 px-4 text-right">Versi</th>
                  <th className="py-2.5 px-4 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((proj) => {
                  const isCurrent = proj.id === activeProjectId;
                  return (
                    <tr
                      key={proj.id}
                      className={`h-10 transition-colors ${
                        isCurrent ? 'bg-blue-50/50' : 'hover:bg-slate-50/80'
                      }`}
                    >
                      <td className="py-2 px-4 font-semibold text-slate-900 whitespace-nowrap">
                        {proj.appName}
                        {isCurrent && (
                          <span className="ml-1.5 text-[11px] font-normal text-blue-600">
                            · Aktif
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-4 font-mono text-slate-500 whitespace-nowrap">
                        {proj.packageId}
                      </td>
                      <td className="py-2 px-4 text-slate-600 whitespace-nowrap">
                        {proj.engine === 'kiosk'
                          ? 'Kiosk CBT'
                          : proj.engine === 'twa'
                            ? 'Chrome TWA'
                            : 'WebView'}
                      </td>
                      <td className="py-2 px-4 text-right font-mono tabular-nums text-slate-600 whitespace-nowrap">
                        v{proj.versionName}
                      </td>
                      <td className="py-2 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          {!isCurrent && (
                            <button
                              type="button"
                              onClick={() => onSelectProject(proj)}
                              title="Buka"
                              className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-md"
                            >
                              <FolderOpen className="w-3.5 h-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => onDuplicateProject(proj)}
                            title="Duplikasi"
                            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-md"
                          >
                            <CopyPlus className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => exportJson(proj)}
                            title="Unduh JSON"
                            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-md"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                          {projects.length > 1 && (
                            <button
                              type="button"
                              onClick={() => onDeleteProject(proj.id)}
                              title="Hapus"
                              className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-md"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
