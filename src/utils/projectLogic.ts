export type AssetAuthStatus = 'Authorized' | 'PendingReview' | 'Uncertain' | 'Excluded';

export interface PsoInventoryItem {
  id: string;
  name: string;
  relativePath: string;
  type: string;
  format: string;
  sizeBytes: number;
  dimensions: string;
  dependencies: string[];
  provenance: string;
  urpCompatibility: string;
  authStatus: AssetAuthStatus;
  potentialUse: string;
}

export interface PsoInventoryReport {
  generatedAt: string;
  sourcePath: string;
  detectedUnityVersion: string;
  readOnlyAudit: boolean;
  totalFilesScanned: number;
  items: PsoInventoryItem[];
}

export interface AssemblyModuleDef {
  id: string;
  name: string;
  namespace: string;
  layer: 'Base' | 'Gameplay' | 'Infraestructura' | 'Presentación' | 'Editor';
  path: string;
  responsibility: string;
  references: string[];
}

export function detectAssemblyCycles(modules: AssemblyModuleDef[]): string[] {
  const byName = new Map(modules.map((m) => [m.name, m]));
  const visiting = new Set<string>();
  const visited = new Set<string>();
  const cycles: string[] = [];

  function dfs(name: string, stack: string[]) {
    if (visiting.has(name)) {
      const start = stack.indexOf(name);
      cycles.push([...stack.slice(start), name].join(' -> '));
      return;
    }
    if (visited.has(name)) return;

    visiting.add(name);
    stack.push(name);
    const mod = byName.get(name);
    if (mod) {
      for (const ref of mod.references) {
        if (byName.has(ref)) {
          dfs(ref, stack);
        }
      }
    }
    stack.pop();
    visiting.delete(name);
    visited.add(name);
  }

  for (const mod of modules) {
    dfs(mod.name, []);
  }
  return cycles;
}

const VALID_AUTH_STATUSES = new Set<AssetAuthStatus>([
  'Authorized',
  'PendingReview',
  'Uncertain',
  'Excluded',
]);

export function parsePsoInventoryJson(rawText: string):
  | { ok: true; report: PsoInventoryReport }
  | { ok: false; error: string } {
  if (!rawText || !rawText.trim()) {
    return { ok: false, error: 'El archivo está vacío.' };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    return { ok: false, error: 'El archivo no tiene formato JSON válido.' };
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    return { ok: false, error: 'La estructura raíz del JSON debe ser un objeto.' };
  }

  const record = parsed as Record<string, unknown>;
  if (!Array.isArray(record.items)) {
    return { ok: false, error: 'Falta el arreglo obligatorio "items" generado por audit_pso_inventory.py.' };
  }

  const items: PsoInventoryItem[] = [];
  for (let i = 0; i < record.items.length; i++) {
    const raw = record.items[i];
    if (!raw || typeof raw !== 'object') {
      return { ok: false, error: `El elemento en índice ${i} no es un objeto válido.` };
    }
    const r = raw as Record<string, unknown>;
    if (typeof r.name !== 'string' || !r.name.trim()) {
      return { ok: false, error: `El elemento en índice ${i} no tiene nombre válido.` };
    }
    const authRaw = typeof r.authStatus === 'string' ? r.authStatus : 'Uncertain';
    const authStatus: AssetAuthStatus = VALID_AUTH_STATUSES.has(authRaw as AssetAuthStatus)
      ? (authRaw as AssetAuthStatus)
      : 'Uncertain';

    items.push({
      id: typeof r.id === 'string' && r.id.trim() ? r.id : `PSO-${String(i + 1).padStart(4, '0')}`,
      name: r.name,
      relativePath: typeof r.relativePath === 'string' ? r.relativePath : r.name,
      type: typeof r.type === 'string' ? r.type : 'Other',
      format: typeof r.format === 'string' ? r.format : '(sin extensión)',
      sizeBytes: typeof r.sizeBytes === 'number' && Number.isFinite(r.sizeBytes) && r.sizeBytes >= 0 ? r.sizeBytes : 0,
      dimensions: typeof r.dimensions === 'string' ? r.dimensions : 'N/D',
      dependencies: Array.isArray(r.dependencies) ? r.dependencies.filter((d): d is string => typeof d === 'string') : [],
      provenance: typeof r.provenance === 'string' ? r.provenance : 'Pro Soccer Online (build local)',
      urpCompatibility: typeof r.urpCompatibility === 'string' ? r.urpCompatibility : 'RequiresAudit',
      authStatus,
      potentialUse: typeof r.potentialUse === 'string' ? r.potentialUse : 'Revisión pendiente.',
    });
  }

  return {
    ok: true,
    report: {
      generatedAt: typeof record.generatedAt === 'string' ? record.generatedAt : new Date().toISOString(),
      sourcePath: typeof record.sourcePath === 'string' ? record.sourcePath : 'Ruta local no especificada',
      detectedUnityVersion: typeof record.detectedUnityVersion === 'string' ? record.detectedUnityVersion : 'No determinada',
      readOnlyAudit: Boolean(record.readOnlyAudit ?? true),
      totalFilesScanned: typeof record.totalFilesScanned === 'number' ? record.totalFilesScanned : items.length,
      items,
    },
  };
}

export function filterInventoryItems(
  items: PsoInventoryItem[],
  query: string,
  authFilter: 'All' | AssetAuthStatus,
  typeFilter: string,
): PsoInventoryItem[] {
  const q = query.trim().toLowerCase();
  return items.filter((item) => {
    if (authFilter !== 'All' && item.authStatus !== authFilter) return false;
    if (typeFilter !== 'All' && item.type !== typeFilter) return false;
    if (!q) return true;
    return (
      item.id.toLowerCase().includes(q) ||
      item.name.toLowerCase().includes(q) ||
      item.relativePath.toLowerCase().includes(q) ||
      item.type.toLowerCase().includes(q) ||
      item.potentialUse.toLowerCase().includes(q)
    );
  });
}

export function summarizeInventory(items: PsoInventoryItem[]) {
  return items.reduce(
    (acc, item) => {
      acc.total += 1;
      acc.totalBytes += item.sizeBytes;
      if (item.authStatus === 'Authorized') acc.authorized += 1;
      else if (item.authStatus === 'PendingReview') acc.pending += 1;
      else if (item.authStatus === 'Uncertain') acc.uncertain += 1;
      else if (item.authStatus === 'Excluded') acc.excluded += 1;
      return acc;
    },
    { total: 0, totalBytes: 0, authorized: 0, pending: 0, uncertain: 0, excluded: 0 },
  );
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${kb.toFixed(1)} KB`;
  const mb = kb / 1024;
  if (mb < 1024) return `${mb.toFixed(1)} MB`;
  return `${(mb / 1024).toFixed(2)} GB`;
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  // Mitigate spreadsheet formula injection.
  const neutralized = /^[=+\-@\t\r]/.test(str) ? `'${str}` : str;
  if (/[",\n\r]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

export function buildInventoryCsv(items: PsoInventoryItem[]): string {
  const header = [
    'id',
    'name',
    'relativePath',
    'type',
    'format',
    'sizeBytes',
    'dimensions',
    'provenance',
    'urpCompatibility',
    'authStatus',
    'potentialUse',
  ];
  const rows = items.map((item) =>
    [
      item.id,
      item.name,
      item.relativePath,
      item.type,
      item.format,
      item.sizeBytes,
      item.dimensions,
      item.provenance,
      item.urpCompatibility,
      item.authStatus,
      item.potentialUse,
    ]
      .map(escapeCsvCell)
      .join(','),
  );
  return [header.join(','), ...rows].join('\n');
}
