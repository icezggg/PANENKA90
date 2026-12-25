import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildInventoryCsv,
  detectAssemblyCycles,
  filterInventoryItems,
  formatBytes,
  parsePsoInventoryJson,
  summarizeInventory,
  type AssemblyModuleDef,
} from './projectLogic';

test('detectAssemblyCycles returns empty for valid acyclic architecture', () => {
  const mods: AssemblyModuleDef[] = [
    { id: '1', name: 'Panenka.Core', namespace: 'Panenka90.Core', layer: 'Base', path: '', responsibility: '', references: [] },
    { id: '2', name: 'Panenka.Ball', namespace: 'Panenka90.Ball', layer: 'Gameplay', path: '', responsibility: '', references: ['Panenka.Core'] },
    { id: '3', name: 'Panenka.Match', namespace: 'Panenka90.Match', layer: 'Gameplay', path: '', responsibility: '', references: ['Panenka.Core', 'Panenka.Ball'] },
  ];
  assert.deepEqual(detectAssemblyCycles(mods), []);
});

test('detectAssemblyCycles detects circular dependency', () => {
  const mods: AssemblyModuleDef[] = [
    { id: '1', name: 'A', namespace: 'A', layer: 'Base', path: '', responsibility: '', references: ['B'] },
    { id: '2', name: 'B', namespace: 'B', layer: 'Base', path: '', responsibility: '', references: ['A'] },
  ];
  const cycles = detectAssemblyCycles(mods);
  assert.equal(cycles.length, 1);
  assert.equal(cycles[0], 'A -> B -> A');
});

test('parsePsoInventoryJson rejects empty or invalid payloads', () => {
  assert.equal(parsePsoInventoryJson('').ok, false);
  assert.equal(parsePsoInventoryJson('{broken').ok, false);
  assert.equal(parsePsoInventoryJson('{"sourcePath":"x"}').ok, false);
});

test('parsePsoInventoryJson normalizes valid report and unknown auth statuses', () => {
  const sample = JSON.stringify({
    generatedAt: '2026-12-25T00:00:00Z',
    sourcePath: 'C:/Games/PSO',
    detectedUnityVersion: '2022.3.10f1',
    readOnlyAudit: true,
    totalFilesScanned: 2,
    items: [
      { id: 'PSO-0001', name: 'player.fbx', relativePath: 'Meshes/player.fbx', type: 'Model', format: '.fbx', sizeBytes: 2048, authStatus: 'PendingReview' },
      { name: 'weird.bin', authStatus: 'UNKNOWN_STATUS', sizeBytes: -5 },
    ],
  });
  const result = parsePsoInventoryJson(sample);
  assert.equal(result.ok, true);
  if (result.ok) {
    assert.equal(result.report.items.length, 2);
    assert.equal(result.report.items[0].id, 'PSO-0001');
    assert.equal(result.report.items[1].id, 'PSO-0002');
    assert.equal(result.report.items[1].authStatus, 'Uncertain');
    assert.equal(result.report.items[1].sizeBytes, 0);
  }
});

test('filterInventoryItems and summarizeInventory work accurately', () => {
  const parsed = parsePsoInventoryJson(
    JSON.stringify({
      items: [
        { id: 'PSO-1', name: 'kit_home.png', type: 'Texture', authStatus: 'Authorized', sizeBytes: 1024 },
        { id: 'PSO-2', name: 'Assembly-CSharp.dll', type: 'Excluded', authStatus: 'Excluded', sizeBytes: 4096 },
        { id: 'PSO-3', name: 'gk_dive.anim', type: 'Animation', authStatus: 'PendingReview', sizeBytes: 2048 },
      ],
    }),
  );
  assert.equal(parsed.ok, true);
  if (!parsed.ok) return;

  const filtered = filterInventoryItems(parsed.report.items, 'gk', 'PendingReview', 'Animation');
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].id, 'PSO-3');

  const summary = summarizeInventory(parsed.report.items);
  assert.equal(summary.total, 3);
  assert.equal(summary.authorized, 1);
  assert.equal(summary.excluded, 1);
  assert.equal(summary.pending, 1);
  assert.equal(summary.totalBytes, 7168);
});

test('formatBytes and buildInventoryCsv neutralize formula injection', () => {
  assert.equal(formatBytes(0), '0 B');
  assert.equal(formatBytes(1536), '1.5 KB');
  assert.equal(formatBytes(2 * 1024 * 1024), '2.0 MB');

  const csv = buildInventoryCsv([
    {
      id: 'PSO-1',
      name: '=HYPERLINK("bad")',
      relativePath: 'a,b/file.png',
      type: 'Texture',
      format: '.png',
      sizeBytes: 100,
      dimensions: '512x512',
      dependencies: [],
      provenance: 'PSO',
      urpCompatibility: 'RequiresAudit',
      authStatus: 'PendingReview',
      potentialUse: 'Revisar',
    },
  ]);
  assert.ok(csv.includes("'=HYPERLINK"));
  assert.ok(csv.includes('"a,b/file.png"'));
});
