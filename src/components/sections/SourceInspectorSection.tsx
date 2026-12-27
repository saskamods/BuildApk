import { useMemo, useState } from 'react';
import { Copy, Download } from 'lucide-react';
import type { ApkProjectConfig } from '../../types/apk';
import {
  generateAdaptiveIconXml,
  generateAndroidManifestXml,
  generateAppBuildGradleKts,
  generateGithubWorkflowYml,
  generateGradleProperties,
  generateMainActivityKt,
  generateOfflineHtml,
} from '../../utils/androidProjectGenerator';

interface SourceInspectorSectionProps {
  config: ApkProjectConfig;
  onNotify: (message: string) => void;
}

type SourceTabId =
  | 'kotlin'
  | 'manifest'
  | 'gradle'
  | 'properties'
  | 'adaptive'
  | 'workflow'
  | 'offline';

export function SourceInspectorSection({
  config,
  onNotify,
}: SourceInspectorSectionProps) {
  const [activeFile, setActiveFile] = useState<SourceTabId>('kotlin');

  const files = useMemo(
    () => ({
      kotlin: {
        name: 'MainActivity.kt',
        path: `app/src/main/java/${config.packageId.replace(/\./g, '/')}/MainActivity.kt`,
        content: generateMainActivityKt(config),
      },
      manifest: {
        name: 'AndroidManifest.xml',
        path: 'app/src/main/AndroidManifest.xml',
        content: generateAndroidManifestXml(config),
      },
      gradle: {
        name: 'build.gradle.kts',
        path: 'app/build.gradle.kts',
        content: generateAppBuildGradleKts(config),
      },
      properties: {
        name: 'gradle.properties',
        path: 'gradle.properties',
        content: generateGradleProperties(config),
      },
      adaptive: {
        name: 'ic_launcher.xml',
        path: 'app/src/main/res/mipmap-anydpi-v26/ic_launcher.xml',
        content: generateAdaptiveIconXml(),
      },
      workflow: {
        name: 'build-signed-apk.yml',
        path: '.github/workflows/build-signed-apk.yml',
        content: generateGithubWorkflowYml(config),
      },
      offline: {
        name: 'offline.html',
        path: 'app/src/main/assets/offline.html',
        content: generateOfflineHtml(config),
      },
    }),
    [config]
  );

  const current = files[activeFile];

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(current.content);
      onNotify(`Kode ${current.name} disalin.`);
    } catch {
      onNotify('Gagal menyalin kode.');
    }
  };

  const handleDownloadSingle = () => {
    const blob = new Blob([current.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = current.name;
    a.click();
    URL.revokeObjectURL(url);
  };

  const lines = current.content.split('\n');

  return (
    <div className="space-y-5">
      <div>
        <h2 className="text-lg font-bold text-slate-900">
          Kode Sumber Native Kotlin
        </h2>
        <p className="mt-0.5 text-xs sm:text-sm text-slate-500">
          Pratinjau langsung berkas Android native yang dirakit oleh Aed Studio
          Apk.
        </p>
      </div>

      <div className="aed-ai-surface rounded-2xl overflow-hidden">
        <div className="px-4 py-2.5 bg-blue-50/40 border-b border-blue-100 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-1 p-1 bg-white border border-blue-100 rounded-lg overflow-x-auto">
            {(Object.keys(files) as SourceTabId[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveFile(key)}
                className={`px-2.5 py-1 text-xs font-mono font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  activeFile === key
                    ? 'bg-blue-600 text-white'
                    : 'text-slate-600 hover:text-blue-700'
                }`}
              >
                {files[key].name}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="px-3 py-1.5 text-xs font-semibold text-blue-700 bg-white hover:bg-blue-50 border border-blue-200 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Salin</span>
            </button>
            <button
              type="button"
              onClick={handleDownloadSingle}
              className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Unduh</span>
            </button>
          </div>
        </div>

        <div className="px-4 py-1.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-[11px] font-mono text-slate-400">
          <span className="truncate">{current.path}</span>
          <span className="tabular-nums shrink-0">{lines.length} baris</span>
        </div>

        <div className="max-h-[480px] overflow-auto bg-slate-950 text-slate-100 p-3.5 font-mono text-xs leading-relaxed">
          <table className="w-full border-collapse">
            <tbody>
              {lines.map((line, i) => (
                <tr key={i} className="hover:bg-slate-900/80">
                  <td className="select-none pr-3.5 text-right text-slate-600 tabular-nums w-9 align-top">
                    {i + 1}
                  </td>
                  <td className="whitespace-pre text-slate-200">{line || ' '}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
