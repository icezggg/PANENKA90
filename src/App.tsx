import { useState } from 'react';
import { Download } from 'lucide-react';
import { OverviewView } from './components/OverviewView';
import { AssetValidationViewport } from './components/AssetValidationViewport';
import { ArchitectureView } from './components/ArchitectureView';
import { PsoAuditView } from './components/PsoAuditView';
import { DocsView } from './components/DocsView';
import { downloadUnityProjectZip } from './utils/unityBundle';

type TabKey = 'overview' | 'scene' | 'architecture' | 'pso' | 'docs';

const NAV_ITEMS: { key: TabKey; label: string }[] = [
  { key: 'overview', label: 'Resumen' },
  { key: 'scene', label: 'Escena 3D' },
  { key: 'architecture', label: 'Arquitectura' },
  { key: 'pso', label: 'Auditoría PSO' },
  { key: 'docs', label: 'Documentación' },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [isDownloading, setIsDownloading] = useState(false);

  const handleDownload = async () => {
    setIsDownloading(true);
    try {
      await downloadUnityProjectZip();
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#f4f5f6] text-slate-900">
      {/* 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/96">
        <div className="mx-auto flex h-16 max-w-[1280px] items-center justify-between gap-8 px-5 sm:px-8">
          <button
            type="button"
            onClick={() => setActiveTab('overview')}
            className="font-display text-2xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
          >
            PANENKA 90
          </button>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600" aria-label="Navegación principal">
            {NAV_ITEMS.map((item) => {
              const active = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveTab(item.key)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                    active
                      ? 'border-[#0b5d3b] text-slate-900'
                      : 'border-transparent hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={handleDownload}
            disabled={isDownloading}
            className="inline-flex items-center gap-2 rounded-md bg-[#0b5d3b] px-4 py-2 text-xs font-medium text-white hover:bg-[#094a2f] transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            {isDownloading ? 'Generando...' : 'Descargar Proyecto'}
          </button>
        </div>

        {/* Compact mobile navigation row */}
        <nav className="flex md:hidden items-center gap-4 overflow-x-auto border-t border-slate-100 px-5 py-2 text-xs font-medium text-slate-600" aria-label="Navegación móvil">
          {NAV_ITEMS.map((item) => {
            const active = activeTab === item.key;
            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setActiveTab(item.key)}
                className={`whitespace-nowrap shrink-0 pb-0.5 border-b-2 ${
                  active ? 'border-[#0b5d3b] text-slate-900' : 'border-transparent'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      <main className="mx-auto w-full max-w-[1280px] flex-1 px-5 py-8 sm:px-8 sm:py-10">
        {activeTab === 'overview' && (
          <OverviewView
            onOpenTab={setActiveTab}
            onDownloadZip={handleDownload}
            isDownloading={isDownloading}
          />
        )}
        {activeTab === 'scene' && <AssetValidationViewport />}
        {activeTab === 'architecture' && <ArchitectureView />}
        {activeTab === 'pso' && <PsoAuditView />}
        {activeTab === 'docs' && <DocsView />}
      </main>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-[1280px] flex-col gap-2 px-5 py-4 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between sm:px-8">
          <span>PANENKA 90 · Base técnica limpia (Prompt 1/2)</span>
          <span>No distribuir comercialmente hasta cerrar condiciones con Skywall Studio LLC.</span>
        </div>
      </footer>
    </div>
  );
}
