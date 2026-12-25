import { ACCEPTANCE_CRITERIA, ENVIRONMENT_AUDIT, OWNER_NEXT_STEPS } from '../data/projectData';

interface OverviewViewProps {
  onOpenTab: (tab: 'scene' | 'architecture' | 'pso' | 'docs') => void;
  onDownloadZip: () => void;
  isDownloading: boolean;
}

export function OverviewView({ onOpenTab, onDownloadZip, isDownloading }: OverviewViewProps) {
  return (
    <div className="space-y-10">
      {/* Executive Hero */}
      <section className="grid grid-cols-1 gap-8 border-b border-slate-200 pb-8 lg:grid-cols-12 lg:items-end">
        <div className="lg:col-span-8">
          <p className="text-xs font-medium text-[#0b5d3b]">Etapa 1 · Fundación técnica y auditoría real</p>
          <h1 className="mt-2 font-display text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.02] [text-wrap:balance]">
            Base limpia de PANENKA 90 lista para abrir en Unity 6 LTS
          </h1>
          <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-slate-600">
            Se creó un proyecto Unity completamente nuevo desde cero, con arquitectura modular de 9 assemblies sin dependencias circulares, herramientas de validación, política de importación URP, auditor de solo lectura para Pro Soccer Online y los 9 documentos oficiales. No se reutilizó ningún proyecto anterior ni se inventaron activos.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 lg:col-span-4 lg:justify-end">
          <button
            type="button"
            onClick={onDownloadZip}
            disabled={isDownloading}
            className="rounded-md bg-[#0b5d3b] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#094a2f] transition-colors disabled:opacity-60 whitespace-nowrap"
          >
            {isDownloading ? 'Preparando ZIP...' : 'Descargar PANENKA90 (.zip)'}
          </button>
          <button
            type="button"
            onClick={() => onOpenTab('scene')}
            className="rounded-md border border-slate-300 bg-white px-4 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            Abrir escena 3D
          </button>
        </div>
      </section>

      {/* Honest Summary Metrics Strip */}
      <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Módulos .asmdef</p>
          <p className="mt-1 font-display text-3xl font-bold text-slate-900 tabular-nums">10</p>
          <p className="mt-0.5 text-xs text-slate-600">9 runtime + 1 Editor</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Documentación</p>
          <p className="mt-1 font-display text-3xl font-bold text-slate-900 tabular-nums">9</p>
          <p className="mt-0.5 text-xs text-slate-600">En /PANENKA90/Docs/</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Unity Editor local</p>
          <p className="mt-1 font-display text-3xl font-bold text-amber-800">Pendiente</p>
          <p className="mt-0.5 text-xs text-slate-600">Ausente en contenedor Linux</p>
        </div>
        <div className="rounded-lg border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">Build local PSO</p>
          <p className="mt-1 font-display text-3xl font-bold text-amber-800">Pendiente</p>
          <p className="mt-0.5 text-xs text-slate-600">Auditor Python preparado</p>
        </div>
      </section>

      {/* Plain-language steps for non-programmer owner */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-2xl font-bold text-slate-900">Qué necesitás hacer ahora en tu PC</h2>
            <p className="text-sm text-slate-600">Sin programar: cuatro pasos simples para pasar de esta base a la importación real en Unity.</p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {OWNER_NEXT_STEPS.map((step) => (
            <div key={step.title} className="rounded-lg border border-slate-200 bg-white p-5">
              <h3 className="text-sm font-semibold text-slate-900">{step.title}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{step.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Environment Audit & Acceptance Criteria */}
      <section className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="lg:col-span-5 space-y-3">
          <h2 className="font-display text-2xl font-bold text-slate-900">Auditoría real del entorno</h2>
          <p className="text-sm text-slate-600">Valores comprobados directamente en este espacio de trabajo, sin suposiciones.</p>
          <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                <tr>
                  <th className="px-4 py-2.5">Componente</th>
                  <th className="px-4 py-2.5">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ENVIRONMENT_AUDIT.map((row) => (
                  <tr key={row.label} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-medium text-slate-900">{row.label}</div>
                      <div className="text-xs text-slate-500">{row.value}</div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-xs font-medium">
                      <span
                        className={
                          row.status === 'Verificado'
                            ? 'text-[#0b5d3b]'
                            : row.status === 'Pendiente local'
                              ? 'text-amber-800'
                              : 'text-slate-500'
                        }
                      >
                        {row.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-3">
          <h2 className="font-display text-2xl font-bold text-slate-900">Criterios de aceptación (Etapa 1)</h2>
          <p className="text-sm text-slate-600">Detalle transparente de qué quedó terminado y qué requiere acceso local a Windows y PSO.</p>
          <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                <tr>
                  <th className="px-4 py-2.5">Criterio</th>
                  <th className="px-4 py-2.5">Resultado actual</th>
                  <th className="px-4 py-2.5 text-right">Estado</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {ACCEPTANCE_CRITERIA.map((row) => (
                  <tr key={row.criterion} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 font-medium text-slate-900 whitespace-nowrap">{row.criterion}</td>
                    <td className="px-4 py-2.5 text-xs text-slate-600">{row.result}</td>
                    <td className="px-4 py-2.5 text-right text-xs font-semibold whitespace-nowrap">
                      <span
                        className={
                          row.state === 'Listo'
                            ? 'text-[#0b5d3b]'
                            : row.state === 'Parcial'
                              ? 'text-amber-800'
                              : 'text-slate-500'
                        }
                      >
                        {row.state}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
}
