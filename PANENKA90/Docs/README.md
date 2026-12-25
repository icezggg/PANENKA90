# PANENKA 90 — Fundación Técnica del Proyecto Unity

Este repositorio contiene la **base limpia desde cero** del proyecto **PANENKA 90** (videojuego de fútbol 3D competitivo para PC y Steam), junto con su herramienta de validación visual interactiva, el script auditor de solo lectura para Pro Soccer Online (PSO) y toda la documentación obligatoria de Etapa 1.

## Estado real actual (sin supuestos)

La etapa de preparación se ejecutó en un entorno **Linux en la nube sin Unity Editor ni acceso a la build local de PSO**. Por respeto a la regla de integridad técnica:

- **No** se copió ni reparó ningún proyecto anterior.
- **No** se fabricaron activos, conteos, GUIDs ni capturas falsas de PSO.
- **Sí** se creó la estructura limpia `PANENKA90/`, la arquitectura modular de 9 assemblies (`.asmdef`), los scripts de Editor (`PanenkaProjectValidator.cs` y `PanenkaAssetImportPolicy.cs`), el auditor `Tools/audit_pso_inventory.py`, las reglas de `.gitignore` y los 9 documentos de referencia.

## Cómo abrir el proyecto en Windows (sin programar)

1. Instalá **Unity Hub** y la versión **Unity 6000.0.42f1 LTS** (o la LTS más cercana disponible dentro de Unity 6) con el módulo **Windows Build Support (IL2CPP o Mono)**.
2. Descargá el paquete **`PANENKA90`** desde el botón **Descargar Proyecto** de la aplicación web (o cloná el repositorio en tu PC).
3. Descomprimí la carpeta `PANENKA90` en una ruta corta sin caracteres especiales (por ejemplo: `C:\Proyectos\PANENKA90`).
4. En Unity Hub: **Add → Add project from disk** y seleccioná la carpeta `PANENKA90`.
5. Esperá a que Unity termine la primera importación y genere automáticamente los archivos `.meta` y la carpeta `Library/`.
6. En el menú superior de Unity ejecutá:
   - `PANENKA 90 > Validación > Verificar Estructura y Configuración`
   - `PANENKA 90 > Validación > Crear o Regenerar SCN_AssetValidation`
7. Abrí `Assets/_Project/Scenes/SCN_AssetValidation.unity` para comprobar la escena técnica de inspección.

## Aviso legal y de autorización

La distribución comercial de PANENKA 90 no debe iniciarse hasta que el propietario cierre las condiciones pendientes acordadas con Skywall Studio LLC. Los archivos originales de extracción de PSO deben mantenerse siempre **fuera** de `Assets/` y fuera de repositorios públicos (por ejemplo, en `_PSO_RawExtraction/`, excluida en `.gitignore`).
