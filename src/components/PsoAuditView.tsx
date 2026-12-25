import { useMemo, useRef, useState } from 'react';
import { Download, ExternalLink, Search, Upload } from 'lucide-react';
import {
  AUTHORIZATION_MATRIX,
  EXTERNAL_ASSET_SOURCES,
  SKYWALL_AUTHORIZATION_QUOTE,
} from '../data/projectData';
import {
  buildInventoryCsv,
  filterInventoryItems,
  formatBytes,
  parsePsoInventoryJson,
  summarizeInventory,
  type AssetAuthStatus,
  type PsoInventoryReport,
} from '../utils/projectLogic';

type SubTab = 'inventory' | 'auth' | 'external';

const AUTH_LABEL: Record<AssetAuthStatus, string> = {
  Authorized: 'Autorizado',
  PendingReview: 'Por revisar',
  Uncertain: 'Dudoso',
  Excluded: 'Excluido',
};

const AUTH_COLOR: Record<AssetAuthStatus, string> = {
  Authorized: 'text-[#0b5d3b]',
  PendingReview: 'text-amber-800',
  Uncertain: 'text-amber-900',
  Excluded: 'text-red-700',
};

export function PsoAuditView() {
  const [subTab, setSubTab] = useState<SubTab>('inventory');
  const [report, setReport] = useState<PsoInventoryReport | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [authFilter, setAuthFilter] = useState<'All' | AssetAuthStatus>('All');
  const [typeFilter, setTypeFilter] = useState<string>('All');
  const [extCategory, setExtCategory] = useState<string>('Todas');
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const availableTypes = useMemo(() => {
    if (!report) return [];
    return Array.from(new Set(report.items.map((i) => i.type))).sort();
  }, [report]);

  const filteredItems = useMemo(() => {
    if (!report) return [];
    return filterInventoryItems(report.items, search, authFilter, typeFilter);
  }, [report, search, authFilter, typeFilter]);

  const summary = useMemo(() => {
    if (!report) return null;
    return summarizeInventory(report.items);
  }, [report]);

  const filteredExternal = useMemo(() => {
    if (extCategory === 'Todas') return EXTERNAL_ASSET_SOURCES;
    return EXTERNAL_ASSET_SOURCES.filter((e) => e.category === extCategory);
  }, [extCategory]);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setUploadError(null);
    try {
      const text = await file.text();
      const parsed = parsePsoInventoryJson(text);
      if (!parsed.ok) {
        setUploadError(parsed.error);
        setReport(null);
      } else {
        setReport(parsed.report);
        setAuthFilter('All');
        setTypeFilter('All');
        setSearch('');
      }
    } catch {
      setUploadError('No se pudo leer el archivo seleccionado.');
    }
    event.target.value = '';
  };

  const handleExportCsv = () => {
    if (!filteredItems.length) return;
    const csv = buildInventoryCsv(filteredItems);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'panenka90_pso_inventory.csv';
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between border-b border-slate-200 pb-6">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-slate-900">
            Auditoría PSO y Fuentes Externas
          </h1>
          <p className="mt-1 text-sm text-slate-600 max-w-2xl">
            Inventario real importable desde la build local de Pro Soccer Online, límites legales del permiso de Skywall Studio LLC y catálogo comercial seguro de assets externos.
          </p>
        </div>

        <div className="inline-flex rounded-lg bg-slate-200/70 p-1 shrink-0" role="tablist" aria-label="Secciones de auditoría">
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'inventory'}
            onClick={() => setSubTab('inventory')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              subTab === 'inventory' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Inventario PSO
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'auth'}
            onClick={() => setSubTab('auth')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              subTab === 'auth' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Autorización
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={subTab === 'external'}
            onClick={() => setSubTab('external')}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
              subTab === 'external' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Assets externos
          </button>
        </div>
      </div>

      {subTab === 'inventory' && (
        <section className="space-y-5">
          <div className="flex flex-col gap-3 rounded-lg border border-slate-200 bg-white p-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-sm font-semibold text-slate-900">Importar reporte de solo lectura (pso_inventory.json)</h2>
              <p className="mt-1 text-xs text-slate-600">
                Ejecutá <span className="font-mono text-slate-800">python Tools/audit_pso_inventory.py &quot;RUTA_PSO&quot;</span> en Windows y cargá el JSON resultante. Los archivos originales de PSO nunca se modifican.
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <input
                ref={fileInputRef}
                type="file"
                accept=".json,application/json"
                onChange={handleFileChange}
                className="sr-only"
                aria-label="Seleccionar archivo pso_inventory.json"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-md bg-[#0b5d3b] px-4 py-2 text-xs font-medium text-white hover:bg-[#094a2f] transition-colors whitespace-nowrap"
              >
                <Upload className="h-3.5 w-3.5" />
                Cargar JSON
              </button>
              {report && (
                <button
                  type="button"
                  onClick={handleExportCsv}
                  disabled={filteredItems.length === 0}
                  className="inline-flex items-center gap-2 rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  Exportar CSV
                </button>
              )}
            </div>
          </div>

          {uploadError && (
            <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {uploadError}
            </div>
          )}

          {!report ? (
            <div className="rounded-lg border border-slate-200 bg-white p-10 text-center space-y-3">
              <h3 className="font-display text-2xl font-bold text-slate-900">
                Esperando inventario real de Pro Soccer Online
              </h3>
              <p className="mx-auto max-w-xl text-sm text-slate-600 leading-relaxed">
                No se cargaron datos inventados ni ejemplos ficticios. La build local de PSO no está disponible en este entorno en la nube. Cuando corras el script incluido en tu PC, esta vista se completará automáticamente con todos los modelos, rigs, animaciones, texturas y archivos excluidos.
              </p>
              <div className="mx-auto max-w-2xl rounded-md border border-slate-200 bg-slate-50 px-4 py-3 font-mono text-xs text-slate-800 text-left overflow-x-auto">
                python Tools/audit_pso_inventory.py &quot;C:\Program Files (x86)\Steam\steamapps\common\Pro Soccer Online&quot;
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {summary && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                  <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                    <p className="text-[11px] text-slate-500">Total escaneado</p>
                    <p className="mt-1 font-display text-2xl font-bold text-slate-900 tabular-nums">{summary.total}</p>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                    <p className="text-[11px] text-slate-500">Autorizados</p>
                    <p className="mt-1 font-display text-2xl font-bold text-[#0b5d3b] tabular-nums">{summary.authorized}</p>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                    <p className="text-[11px] text-slate-500">Por revisar</p>
                    <p className="mt-1 font-display text-2xl font-bold text-amber-800 tabular-nums">{summary.pending}</p>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                    <p className="text-[11px] text-slate-500">Excluidos</p>
                    <p className="mt-1 font-display text-2xl font-bold text-red-700 tabular-nums">{summary.excluded}</p>
                  </div>
                  <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                    <p className="text-[11px] text-slate-500">Versión Unity PSO</p>
                    <p className="mt-1 font-mono text-sm font-medium text-slate-900 truncate">{report.detectedUnityVersion}</p>
                  </div>
                </div>
              )}

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="relative flex-1 max-w-md">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    type="search"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Buscar por nombre, ID o ruta..."
                    className="w-full rounded-md border border-slate-300 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400"
                  />
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="text-xs text-slate-500 flex items-center gap-1.5">
                    Estado
                    <select
                      value={authFilter}
                      onChange={(e) => setAuthFilter(e.target.value as 'All' | AssetAuthStatus)}
                      className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800"
                    >
                      <option value="All">Todos</option>
                      <option value="Authorized">Autorizados</option>
                      <option value="PendingReview">Por revisar</option>
                      <option value="Uncertain">Dudosos</option>
                      <option value="Excluded">Excluidos</option>
                    </select>
                  </label>
                  <label className="text-xs text-slate-500 flex items-center gap-1.5">
                    Tipo
                    <select
                      value={typeFilter}
                      onChange={(e) => setTypeFilter(e.target.value)}
                      className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800"
                    >
                      <option value="All">Todos</option>
                      {availableTypes.map((t) => (
                        <option key={t} value={t}>{t}</option>
                      ))}
                    </select>
                  </label>
                </div>
              </div>

              <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                    <tr>
                      <th className="px-4 py-2.5">ID</th>
                      <th className="px-4 py-2.5">Archivo</th>
                      <th className="px-4 py-2.5">Tipo</th>
                      <th className="px-4 py-2.5 text-right">Tamaño</th>
                      <th className="px-4 py-2.5">Autorización</th>
                      <th className="px-4 py-2.5">Notas</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {filteredItems.map((item) => (
                      <tr key={item.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-2.5 font-mono text-xs text-slate-500 whitespace-nowrap">{item.id}</td>
                        <td className="px-4 py-2.5">
                          <div className="font-medium text-slate-900">{item.name}</div>
                          <div className="font-mono text-[11px] text-slate-500">{item.relativePath}</div>
                        </td>
                        <td className="px-4 py-2.5 text-xs text-slate-700 whitespace-nowrap">{item.type}</td>
                        <td className="px-4 py-2.5 text-right font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                          {formatBytes(item.sizeBytes)}
                        </td>
                        <td className={`px-4 py-2.5 text-xs font-semibold whitespace-nowrap ${AUTH_COLOR[item.authStatus]}`}>
                          {AUTH_LABEL[item.authStatus]}
                        </td>
                        <td className="px-4 py-2.5 text-xs text-slate-600 max-w-xs">{item.potentialUse}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {filteredItems.length === 0 && (
                  <p className="p-6 text-center text-sm text-slate-500">Ningún archivo coincide con los filtros actuales.</p>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {subTab === 'auth' && (
        <section className="space-y-6">
          <blockquote className="rounded-lg border border-slate-200 bg-white p-6 text-sm leading-relaxed text-slate-700">
            <p className="text-xs font-medium text-slate-500 mb-2">Texto de autorización — Skywall Studio LLC</p>
            <p className="italic">&ldquo;{SKYWALL_AUTHORIZATION_QUOTE}&rdquo;</p>
            <p className="mt-3 text-xs text-amber-800 font-medium">
              No distribuir comercialmente PANENKA 90 hasta formalizar las condiciones pendientes con Skywall Studio LLC.
            </p>
          </blockquote>

          <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                <tr>
                  <th className="px-4 py-3">Grupo de recursos</th>
                  <th className="px-4 py-3">Alcance</th>
                  <th className="px-4 py-3">Destino / acción</th>
                  <th className="px-4 py-3">Regla</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {AUTHORIZATION_MATRIX.map((row) => (
                  <tr key={row.group} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-medium text-slate-900">{row.group}</td>
                    <td className="px-4 py-3 text-xs font-semibold whitespace-nowrap">
                      <span
                        className={
                          row.scope === 'Autorizado'
                            ? 'text-[#0b5d3b]'
                            : row.scope === 'Excluido'
                              ? 'text-red-700'
                              : 'text-amber-800'
                        }
                      >
                        {row.scope}
                      </span>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-700">{row.destination}</td>
                    <td className="px-4 py-3 text-xs text-slate-600">{row.note}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {subTab === 'external' && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-600">
              Catálogo curado de bibliotecas confiables. Priorizamos recursos gratuitos y CC0; verificá la licencia de cada archivo individual antes de importar.
            </p>
            <div className="flex flex-wrap items-center gap-1 rounded-lg bg-slate-200/70 p-1" role="group" aria-label="Filtrar categoría externa">
              {['Todas', 'Texturas', 'Iluminación', 'Animaciones', 'Modelos 3D'].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setExtCategory(cat)}
                  className={`rounded-md px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                    extCategory === cat ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                <tr>
                  <th className="px-4 py-3">Fuente</th>
                  <th className="px-4 py-3">Recurso recomendado</th>
                  <th className="px-4 py-3">Licencia</th>
                  <th className="px-4 py-3">Prioridad</th>
                  <th className="px-4 py-3 text-right">Enlace</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredExternal.map((entry) => (
                  <tr key={entry.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="font-medium text-slate-900">{entry.source}</div>
                      <div className="text-xs text-slate-500">{entry.category}</div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-slate-900">{entry.assetIdea}</div>
                      <div className="text-xs text-slate-500">{entry.notes}</div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700">{entry.license}</td>
                    <td className="px-4 py-3 text-xs font-medium whitespace-nowrap">
                      <span
                        className={
                          entry.priority === 'Alta'
                            ? 'text-[#0b5d3b]'
                            : entry.priority === 'Media'
                              ? 'text-amber-800'
                              : 'text-slate-500'
                        }
                      >
                        {entry.priority}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <a
                        href={entry.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#0b5d3b] hover:underline"
                      >
                        Visitar
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
