import { useState } from 'react';
import { Download, X } from 'lucide-react';
import { ArchitectureView } from './ArchitectureView';
import { PsoAuditView } from './PsoAuditView';
import { DocsView } from './DocsView';
import { OverviewView } from './OverviewView';
import { AssetValidationViewport } from './AssetValidationViewport';
import { downloadUnityProjectZip } from '../utils/unityBundle';

type DrawerTab = 'overview' | 'architecture' | 'pso' | 'docs' | 'validation';

interface UnityProjectDrawerProps {
  onClose: () => void;
}

export function UnityProjectDrawer({ onClose }: UnityProjectDrawerProps) {
  const [tab, setTab] = useState<DrawerTab>('architecture');
  const [downloading, setDownloading] = useState(false);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      await downloadUnityProjectZip();
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-[#f4f5f6] text-slate-900 overflow-hidden">
      <div className="flex h-14 items-center justify-between gap-4 border-b border-slate-200 bg-white px-5 sm:px-8 shrink-0">
        <div className="flex items-center gap-6 overflow-x-auto">
          <span className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            PANENKA 90 · Unity
          </span>
          <div className="flex items-center gap-4 text-xs font-medium text-slate-600">
            {(
              [
                ['overview', 'Resumen'],
                ['architecture', 'Código y Estructura'],
                ['pso', 'Auditoría PSO'],
                ['validation', 'Validación 3D'],
                ['docs', 'Documentación'],
              ] as [DrawerTab, string][]
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setTab(key)}
                className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                  tab === key
                    ? 'border-[#0b5d3b] text-slate-900'
                    : 'border-transparent hover:text-slate-900'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleDownload}
            disabled={downloading}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#0b5d3b] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#094a2f] disabled:opacity-60 whitespace-nowrap"
          >
            <Download className="h-3.5 w-3.5" />
            {downloading ? 'Generando...' : 'Descargar .zip'}
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Volver al juego"
            className="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap"
          >
            <X className="h-3.5 w-3.5" />
            Volver al juego
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-5 py-8 sm:px-8">
        <div className="mx-auto max-w-[1280px]">
          {tab === 'overview' && (
            <OverviewView
              onOpenTab={(target) => {
                if (target === 'scene') setTab('validation');
                else setTab(target);
              }}
              onDownloadZip={handleDownload}
              isDownloading={downloading}
            />
          )}
          {tab === 'architecture' && <ArchitectureView />}
          {tab === 'pso' && <PsoAuditView />}
          {tab === 'validation' && <AssetValidationViewport />}
          {tab === 'docs' && <DocsView />}
        </div>
      </div>
    </div>
  );
}
