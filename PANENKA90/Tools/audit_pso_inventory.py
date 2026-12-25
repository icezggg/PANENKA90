#!/usr/bin/env python3
"""
PANENKA 90 — Auditor de solo lectura para inventario de build local de PSO.

Uso en la PC del propietario (Windows / macOS / Linux):
    python Tools/audit_pso_inventory.py "C:\\Program Files (x86)\\Steam\\steamapps\\common\\Pro Soccer Online"

Reglas de seguridad y cumplimiento:
- SOLO LECTURA: jamás modifica, mueve ni elimina archivos de PSO.
- NO descompila, NO extrae ni copia código, assemblies (.dll), ejecutables (.exe) ni DRM.
- Clasifica cada archivo encontrado como "Candidato a revisar", "Excluido (Código/Binario)" o "Pendiente de verificación".
- Genera pso_inventory.json y pso_inventory.csv para importarlos directamente en el panel web de PANENKA 90.
"""

import csv
import json
import os
import sys
from datetime import datetime, timezone
from pathlib import Path

EXCLUDED_EXTENSIONS = {
    ".dll", ".exe", ".so", ".dylib", ".pdb", ".xml", ".config",
    ".bat", ".ps1", ".sh", ".sys", ".dat", ".ini", ".cfg",
}
EXCLUDED_KEYWORDS = ("anticheat", "easyanticheat", "battleye", "steam_api", "assembly-csharp", "mono", "il2cpp", "drm")
CANDIDATE_ASSET_EXTENSIONS = {
    ".fbx": "Model",
    ".obj": "Model",
    ".glb": "Model",
    ".gltf": "Model",
    ".blend": "Model",
    ".png": "Texture",
    ".jpg": "Texture",
    ".jpeg": "Texture",
    ".tga": "Texture",
    ".psd": "Texture",
    ".exr": "Texture",
    ".hdr": "Texture",
    ".mat": "Material",
    ".anim": "Animation",
    ".controller": "Animation",
    ".prefab": "Prefab",
    ".wav": "Audio",
    ".ogg": "Audio",
    ".assets": "UnityBundle",
    ".resource": "UnityBundle",
    ".resS": "UnityBundle",
}


def classify_file(path: Path, root: Path):
    rel = str(path.relative_to(root)).replace("\\", "/")
    lower_rel = rel.lower()
    ext = path.suffix.lower()

    if ext in EXCLUDED_EXTENSIONS or any(k in lower_rel for k in EXCLUDED_KEYWORDS):
        return "Excluded", "Excluded", "Código, binario, antitrampas o metadato excluido por la autorización."

    asset_type = CANDIDATE_ASSET_EXTENSIONS.get(ext, "Other")
    if asset_type in {"Model", "Texture", "Material", "Animation", "Prefab"}:
        return asset_type, "PendingReview", "Revisar autoría y ausencia de marcas/terceros antes de importar."
    if asset_type == "UnityBundle":
        return asset_type, "PendingReview", "Contenedor Unity estándar. Inspeccionar sin descompilar código ni sortear protecciones."
    return asset_type, "Uncertain", "Formato no clasificado automáticamente; requiere verificación manual."


def main():
    if len(sys.argv) < 2:
        print("Uso: python Tools/audit_pso_inventory.py <RUTA_DE_BUILD_PSO>")
        sys.exit(1)

    target = Path(sys.argv[1]).resolve()
    if not target.exists() or not target.is_dir():
        print(f"Error: la ruta no existe o no es una carpeta: {target}")
        sys.exit(1)

    unity_version = "No determinada"
    for info_name in ("globalgamemanagers", "data.unity3d", "UnityPlayer.dll"):
        candidate = next(target.rglob(info_name), None)
        if candidate and candidate.name == "globalgamemanagers":
            try:
                head = candidate.read_bytes()[:128]
                ascii_runs = "".join(chr(b) if 32 <= b < 127 else " " for b in head).split()
                for token in ascii_runs:
                    if token.startswith(("2019.", "2020.", "2021.", "2022.", "2023.", "6000.")):
                        unity_version = token
                        break
            except OSError:
                pass

    items = []
    idx = 1
    for dirpath, _, filenames in os.walk(target):
        for fname in sorted(filenames):
            fpath = Path(dirpath) / fname
            try:
                size_bytes = fpath.stat().st_size
            except OSError:
                continue

            asset_type, auth_status, notes = classify_file(fpath, target)
            items.append({
                "id": f"PSO-{idx:04d}",
                "name": fname,
                "relativePath": str(fpath.relative_to(target)).replace("\\", "/"),
                "type": asset_type,
                "format": fpath.suffix.lower() or "(sin extensión)",
                "sizeBytes": size_bytes,
                "dimensions": "N/D",
                "dependencies": [],
                "provenance": "Pro Soccer Online (build local)",
                "urpCompatibility": "RequiresAudit" if auth_status != "Excluded" else "NotApplicable",
                "authStatus": auth_status,
                "potentialUse": notes,
            })
            idx += 1

    report = {
        "generatedAt": datetime.now(timezone.utc).isoformat(),
        "sourcePath": str(target),
        "detectedUnityVersion": unity_version,
        "readOnlyAudit": True,
        "totalFilesScanned": len(items),
        "items": items,
    }

    out_json = Path("pso_inventory.json")
    out_csv = Path("pso_inventory.csv")
    out_json.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")

    with out_csv.open("w", newline="", encoding="utf-8") as fh:
        writer = csv.DictWriter(fh, fieldnames=[
            "id", "name", "relativePath", "type", "format", "sizeBytes",
            "dimensions", "provenance", "urpCompatibility", "authStatus", "potentialUse"
        ])
        writer.writeheader()
        for row in items:
            writer.writerow({k: row[k] for k in writer.fieldnames})

    print(f"Auditoría completada (solo lectura): {len(items)} archivos.")
    print(f"Versión de Unity detectada: {unity_version}")
    print(f"Salida: {out_json.resolve()} y {out_csv.resolve()}")


if __name__ == "__main__":
    main()
