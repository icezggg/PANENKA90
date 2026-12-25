# Hoja de Ruta Técnica — PANENKA 90

## Etapa 1 — Fundación (actual)

- [x] Auditoría real del entorno de desarrollo.
- [x] Creación desde cero del proyecto limpio `PANENKA90/`.
- [x] Arquitectura modular de 9 assemblies (`.asmdef`) + assembly `Editor` sin ciclos.
- [x] Política de importación (`PanenkaAssetImportPolicy.cs`) y validador de escena (`PanenkaProjectValidator.cs`).
- [x] Script seguro de solo lectura `Tools/audit_pso_inventory.py`.
- [x] Suite de 9 documentos técnicos y `.gitignore` seguro.
- [x] Visor interactivo `SCN_AssetValidation` (`DEV_ONLY`) y portal web de auditoría.
- [ ] Apertura real en Unity 6 LTS en la PC del propietario.
- [ ] Ejecución de `audit_pso_inventory.py` sobre la build local de PSO.

## Etapa 2 — Importación real y validación de personajes

- Analizar `pso_inventory.json` y separar recursos autorizados de dudosos/excluidos.
- Verificar esqueletos y confirmar viabilidad de personalización modular sobre un solo esqueleto base.
- Reconstruir materiales PBR en URP (`Universal Render Pipeline/Lit`).
- Cargar el primer futbolista real de PSO en `SCN_AssetValidation` y probar animaciones clave (Idle, Run, Sprint, Kick, GK).
- Realizar el primer build de prueba Windows x86-64 vacío + escena de validación.

## Etapa 3 — Prototipo de Gameplay Core (Prompt 2/2)

- Controlador manual de futbolista (`Panenka.Player`) sobre el Input System.
- Física y colisiones del balón (`Panenka.Ball`) separadas del personaje.
- Controladores de animación y transiciones (`Panenka.Animation`).
- Cámaras en primera y tercera persona (`Panenka.Presentation`).
- Pruebas de sensación de pase, tiro, control orientado y barrida.

## Etapas posteriores

- Reglas de partido (`Panenka.Match`) y modos offline/entrenamiento/bots (`Panenka.GameModes`).
- Arquitectura autoritativa de red (`Panenka.Multiplayer`).
- Personalización modular, tienda, pase de temporada, torneos, VAR y herramientas de retransmisión OBS.
