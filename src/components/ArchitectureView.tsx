import { useMemo, useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { ASSEMBLY_MODULES } from '../data/projectData';
import { detectAssemblyCycles } from '../utils/projectLogic';
import { getAllUnityProjectFiles } from '../utils/unityBundle';

const LAYERS = ['Todos', 'Base', 'Gameplay', 'Infraestructura', 'Presentación', 'Editor'] as const;

export function ArchitectureView() {
  const [layerFilter, setLayerFilter] = useState<(typeof LAYERS)[number]>('Todos');
  const [selectedModuleId, setSelectedModuleId] = useState<string>('core');
  const files = useMemo(() => getAllUnityProjectFiles(), []);
  const [selectedFilePath, setSelectedFilePath] = useState<string>(
    files.find((f) => f.path.endsWith('PanenkaProjectValidator.cs'))?.path || files[0]?.path || '',
  );
  const [copied, setCopied] = useState(false);

  const cycles = useMemo(() => detectAssemblyCycles(ASSEMBLY_MODULES), []);

  const filteredModules = useMemo(() => {
    if (layerFilter === 'Todos') return ASSEMBLY_MODULES;
    return ASSEMBLY_MODULES.filter((m) => m.layer === layerFilter);
  }, [layerFilter]);

  const activeModule = useMemo(
    () => ASSEMBLY_MODULES.find((m) => m.id === selectedModuleId) ?? ASSEMBLY_MODULES[0],
    [selectedModuleId],
  );

  const activeFile = useMemo(
    () => files.find((f) => f.path === selectedFilePath) ?? files[0],
    [files, selectedFilePath],
  );

  const handleCopy = async () => {
    if (!activeFile) return;
    try {
      await navigator.clipboard.writeText(activeFile.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // Clipboard may be blocked in sandboxed frames
    }
  };

  return (
    <div className="space-y-10">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 pb-6">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            Arquitectura Modular y Estructura Real
          </h1>
          <p className="mt-1 text-sm text-slate-600 max-w-2xl">
            Cada módulo compila como un assembly independiente en Unity (<code className="rounded bg-slate-200/70 px-1 py-0.5 font-mono text-xs text-slate-800">.asmdef</code>) con límites claros entre gameplay, infraestructura, presentación y editor.
          </p>
        </div>
        <div className="text-xs font-medium whitespace-nowrap">
          <span className={cycles.length === 0 ? 'text-[#0b5d3b]' : 'text-red-700'}>
            {cycles.length === 0
              ? 'Verificación de ciclos: 0 dependencias circulares'
              : `Ciclos detectados: ${cycles.join(', ')}`}
          </span>
        </div>
      </div>

      {/* Assembly Modules Grid + Inspector */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl font-bold text-slate-900">Módulos .asmdef</h2>
          <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1" role="group" aria-label="Filtrar por capa">
            {LAYERS.map((layer) => (
              <button
                key={layer}
                type="button"
                onClick={() => setLayerFilter(layer)}
                className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  layerFilter === layer
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {layer}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {filteredModules.map((mod) => {
              const selected = mod.id === activeModule.id;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => {
                    setSelectedModuleId(mod.id);
                    const match = files.find((f) => f.path.endsWith(mod.path));
                    if (match) setSelectedFilePath(match.path);
                  }}
                  className={`text-left rounded-lg border p-4 transition-colors ${
                    selected
                      ? 'border-[#0b5d3b] bg-white'
                      : 'border-slate-200 bg-white hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="font-mono text-xs font-medium text-slate-900 truncate">{mod.name}</span>
                    <span className="text-[11px] text-slate-500 shrink-0">{mod.layer}</span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{mod.responsibility}</p>
                  <p className="mt-2 text-[11px] text-slate-500 tabular-nums">
                    {mod.references.length === 0 ? 'Sin dependencias internas' : `${mod.references.length} ref.: ${mod.references.join(', ')}`}
                  </p>
                </button>
              );
            })}
          </div>

          <aside className="lg:col-span-5 rounded-lg border border-slate-200 bg-white p-5 space-y-4 h-fit">
            <div>
              <p className="text-xs text-slate-500">Módulo seleccionado · {activeModule.layer}</p>
              <h3 className="mt-1 font-display text-2xl font-bold text-slate-900">{activeModule.name}</h3>
              <p className="mt-1 font-mono text-xs text-slate-600 break-all">{activeModule.path}</p>
            </div>
            <p className="text-sm text-slate-700 leading-relaxed">{activeModule.responsibility}</p>
            <div className="border-t border-slate-100 pt-3">
              <p className="text-xs font-medium text-slate-500 mb-2">Depende de</p>
              {activeModule.references.length === 0 ? (
                <p className="text-xs text-slate-600">Ningún otro módulo (capa base pura).</p>
              ) : (
                <ul className="space-y-1 text-xs font-mono text-slate-800">
                  {activeModule.references.map((ref) => (
                    <li key={ref}>→ {ref}</li>
                  ))}
                </ul>
              )}
            </div>
            <div className="border-t border-slate-100 pt-3">
              <p className="text-xs font-medium text-slate-500 mb-2">Es referenciado por</p>
              {(() => {
                const consumers = ASSEMBLY_MODULES.filter((m) => m.references.includes(activeModule.name));
                if (consumers.length === 0) {
                  return <p className="text-xs text-slate-600">Ningún módulo (capa superior).</p>;
                }
                return (
                  <ul className="space-y-1 text-xs font-mono text-slate-800">
                    {consumers.map((c) => (
                      <li key={c.id}>← {c.name}</li>
                    ))}
                  </ul>
                );
              })()}
            </div>
          </aside>
        </div>
      </section>

      {/* Real /PANENKA90/ File Explorer */}
      <section className="space-y-4">
        <div>
          <h2 className="font-display text-2xl font-bold text-slate-900">Explorador del proyecto /PANENKA90/</h2>
          <p className="text-sm text-slate-600">Contenido real generado en este repositorio y empaquetado en el botón Descargar Proyecto.</p>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div className="lg:col-span-4 rounded-lg border border-slate-200 bg-white overflow-hidden">
            <div className="border-b border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-medium text-slate-600 tabular-nums">
              {files.length} archivos incluidos
            </div>
            <div className="max-h-[420px] overflow-y-auto divide-y divide-slate-100">
              {files.map((f) => {
                const active = activeFile?.path === f.path;
                return (
                  <button
                    key={f.path}
                    type="button"
                    onClick={() => setSelectedFilePath(f.path)}
                    className={`w-full text-left px-3.5 py-2 text-xs font-mono transition-colors truncate ${
                      active
                        ? 'bg-[#0b5d3b]/10 text-[#0b5d3b] font-medium'
                        : 'text-slate-700 hover:bg-slate-50'
                    }`}
                    title={f.path}
                  >
                    {f.path.replace(/^PANENKA90\//, '')}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="lg:col-span-8 rounded-lg border border-slate-200 bg-white overflow-hidden flex flex-col">
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-4 py-2.5">
              <span className="font-mono text-xs text-slate-700 truncate">{activeFile?.path}</span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-100 whitespace-nowrap shrink-0"
              >
                {copied ? <Check className="h-3.5 w-3.5 text-[#0b5d3b]" /> : <Copy className="h-3.5 w-3.5" />}
                {copied ? 'Copiado' : 'Copiar'}
              </button>
            </div>
            <pre className="max-h-[420px] overflow-auto p-4 text-xs font-mono leading-relaxed text-slate-800 bg-white">
              <code>{activeFile?.content}</code>
            </pre>
          </div>
        </div>
      </section>
    </div>
  );
}
