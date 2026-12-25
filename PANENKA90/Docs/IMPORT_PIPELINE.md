# Pipeline de Importación de Assets (URP)

Este proceso estandariza la incorporación de modelos, rigs, animaciones y texturas para evitar errores de escala, materiales rotos o pérdida de calidad.

## 1. Preparación fuera de Unity

1. Mantener siempre los archivos originales sin editar en `_PSO_RawExtraction/` (excluida en `.gitignore`).
2. Confirmar que el recurso tiene procedencia autorizada o licencia comercial válida.
3. Verificar que no contenga marcas, escudos ni logos excluidos.

## 2. Importación de modelos (`.fbx` / `.glb`)

La política automática `Assets/Editor/PanenkaAssetImportPolicy.cs` aplica estos valores por defecto en `Assets/_ThirdParty/`:

- **Global Scale**: `1.0` (1 unidad Unity = 1 metro; estatura de referencia de futbolista: `1.80 m`).
- **Read/Write**: desactivado (`false`) salvo necesidad técnica explícita.
- **BlendShapes**: habilitados (`true`).
- **Cameras / Lights / Visibility**: desactivados (`false`).
- **Mesh Compression**: `Off` durante validación inicial.
- **Characters (`/Characters/`)**: `AnimationType = Human` y creación de Avatar desde el propio modelo.

## 3. Importación de texturas y mapeo a URP

- **Albedo / Base Color**: `sRGBTexture = true`.
- **Normal Map** (`_normal`, `_nrm`, `_norm`): `TextureImporterType.NormalMap`, `sRGBTexture = false`.
- **Roughness / Metallic / AO / Mask** (`_rough`, `_metal`, `_ao`, `_mask`): `sRGBTexture = false`.
- **Resolución máxima**: mínimo `2048` durante validación (no reducir indiscriminadamente).
- **Mipmaps**: habilitados (`true`), **Aniso Level**: `4`.
- **Materiales**: reconstruir en shader `Universal Render Pipeline/Lit` cuando el shader de origen sea incompatible con URP (Built-in Standard o custom no autorizado).

## 4. Validación visual obligatoria

Todo personaje o prop importante debe pasar por `Assets/_Project/Scenes/SCN_AssetValidation.unity` comprobando:

1. Escala correcta respecto al maniquí de referencia `1.80 m` y balón `0.22 m`.
2. Texturas nítidas y espacio de color correcto.
3. Ausencia de materiales magenta (shader roto).
4. Integridad del esqueleto y pesos de deformación.
5. Reproducción fluida de animaciones y revisión de Root Motion vs movimiento por código.
6. Cero errores o advertencias críticas en la consola de Unity.
