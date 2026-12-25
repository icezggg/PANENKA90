# Línea Base Técnica

## Entorno donde se generó esta base (auditado)

- **Sistema operativo del contenedor**: Linux x86-64 (`4.19.0-gvisor`).
- **Herramientas verificadas**: Git 2.34.1, Node.js, npm, Python 3, FFmpeg.
- **Herramientas ausentes en este entorno**: Unity Hub, Unity Editor, .NET SDK, Blender, Steam y build local de Pro Soccer Online.
- **Espacio libre en contenedor**: 756 GB disponibles en `/`.

## Configuración objetivo de Unity

- **Versión LTS recomendada**: Unity `6000.0.42f1` (Unity 6 LTS) — especificada en `ProjectSettings/ProjectVersion.txt`. Si tu PC ya tiene otra versión LTS instalada (por ejemplo Unity 2022.3 LTS o Unity 6000.x), revisá la compatibilidad de URP antes de abrir.
- **Render Pipeline**: Universal Render Pipeline (`com.unity.render-pipelines.universal` `17.0.3`). Elegido sobre HDRP para equilibrar iluminación deportiva de estadios nocturnos, materiales PBR y rendimiento amplio en PC/Steam.
- **Plataforma objetivo inicial**: Windows x86-64 (`StandaloneWindows64`).
- **Sistema de entrada**: Unity Input System (`com.unity.inputsystem` `1.11.2`).
- **Serialización**: Force Text (`m_SerializationMode: 2`).
- **Control de versiones**: Visible Meta Files.

## Paquetes incluidos en `Packages/manifest.json`

- `com.unity.render-pipelines.universal`: 17.0.3
- `com.unity.inputsystem`: 1.11.2
- `com.unity.ugui`: 2.0.0
- `com.unity.test-framework`: 1.4.5
- `com.unity.ide.rider`: 3.0.34
- `com.unity.ide.visualstudio`: 2.0.22
- Módulos base del motor necesarios (animation, audio, physics, particlesystem, imageconversion, ui, uielements, jsonserialize, unitywebrequest, screencapture).

No se incluyeron paquetes experimentales, SDKs de red ni dependencias de tienda todavía.

## Verificaciones pendientes en tu PC con Unity

1. Confirmar que Unity crea el activo URP Pipeline Asset y asignarlo en `Edit > Project Settings > Graphics` y `Quality`.
2. Confirmar que la plataforma activa es **Windows x86-64**.
3. Ejecutar `PANENKA 90 > Validación > Verificar Estructura y Configuración`.
4. Ejecutar un primer build vacío de prueba para validar compilación real en Windows.
