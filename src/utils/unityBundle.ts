import JSZip from 'jszip';

export interface ProjectFileEntry {
  path: string;
  content: string;
}

const rawModules = import.meta.glob('/PANENKA90/**/*.{md,cs,asmdef,json,txt,asset,py}', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

import gitignoreContent from '/PANENKA90/.gitignore?raw';

export function getAllUnityProjectFiles(): ProjectFileEntry[] {
  const entries: ProjectFileEntry[] = [
    { path: 'PANENKA90/.gitignore', content: gitignoreContent },
  ];
  for (const [fullPath, content] of Object.entries(rawModules)) {
    const clean = fullPath.replace(/^\//, '');
    entries.push({ path: clean, content });
  }
  return entries.sort((a, b) => a.path.localeCompare(b.path));
}

export function getDocumentationFiles(): { name: string; path: string; content: string }[] {
  const order = [
    'README.md',
    'PROJECT_STRUCTURE.md',
    'TECHNICAL_BASELINE.md',
    'PSO_ASSET_INVENTORY.md',
    'ASSET_PROVENANCE.md',
    'EXTERNAL_ASSETS.md',
    'IMPORT_PIPELINE.md',
    'KNOWN_ISSUES.md',
    'DEVELOPMENT_ROADMAP.md',
  ];
  const all = getAllUnityProjectFiles().filter((f) => f.path.startsWith('PANENKA90/Docs/'));
  return all
    .map((f) => ({
      name: f.path.split('/').pop() || f.path,
      path: f.path,
      content: f.content,
    }))
    .sort((a, b) => {
      const ia = order.indexOf(a.name);
      const ib = order.indexOf(b.name);
      return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
    });
}

export async function downloadUnityProjectZip(): Promise<void> {
  const zip = new JSZip();
  const files = getAllUnityProjectFiles();

  for (const file of files) {
    zip.file(file.path, file.content);
  }

  // Ensure key empty folders exist in the downloaded zip archive.
  const emptyFolders = [
    'PANENKA90/Assets/_Project/Art/Characters',
    'PANENKA90/Assets/_Project/Art/Environment',
    'PANENKA90/Assets/_Project/Art/Materials',
    'PANENKA90/Assets/_Project/Art/Textures',
    'PANENKA90/Assets/_Project/Art/UI',
    'PANENKA90/Assets/_Project/Audio',
    'PANENKA90/Assets/_Project/Animation',
    'PANENKA90/Assets/_Project/Input',
    'PANENKA90/Assets/_Project/Prefabs',
    'PANENKA90/Assets/_Project/Scenes',
    'PANENKA90/Assets/_Project/Settings',
    'PANENKA90/Assets/_Project/Resources',
    'PANENKA90/Assets/_ThirdParty/PSO_Authorized/Characters',
    'PANENKA90/Assets/_ThirdParty/PSO_Authorized/Animations',
    'PANENKA90/Assets/_ThirdParty/PSO_Authorized/Materials',
    'PANENKA90/Assets/_ThirdParty/PSO_Authorized/Environment',
    'PANENKA90/Assets/_ThirdParty/PSO_Authorized/Prefabs',
    'PANENKA90/Assets/_ThirdParty/External/Models',
    'PANENKA90/Assets/_ThirdParty/External/Textures',
    'PANENKA90/Assets/_ThirdParty/External/Animations',
    'PANENKA90/Assets/_ThirdParty/External/Audio',
  ];
  for (const folder of emptyFolders) {
    zip.file(`${folder}/.gitkeep`, '');
  }

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'PANENKA90-Unity-Foundation.zip';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
