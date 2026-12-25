# Procedencia y Autorización de Assets

## Marco de autorización de Skywall Studio LLC

> "Por este medio, desde Skywall Studio LLC autorizamos de forma exclusiva a extraer y reutilizar en 'PANENKA 90' los modelos 3D, texturas, animaciones y componentes base de Pro Soccer Online para su distribución comercial en Steam, sujeto a condiciones pactadas más adelante y excluyendo marcas, escudos, licencias o activos de terceros no cedidos."

## Matriz de clasificación

| Grupo de recursos | Procedencia | Estado legal | Destino en proyecto |
|---|---|---|---|
| Modelos 3D, mallas y rigs propios de Skywall | Pro Soccer Online | Autorizado (verificar titularidad individual) | `Assets/_ThirdParty/PSO_Authorized/Characters/` |
| Animaciones propias de Skywall | Pro Soccer Online | Autorizado (verificar titularidad individual) | `Assets/_ThirdParty/PSO_Authorized/Animations/` |
| Texturas y materiales propios de Skywall | Pro Soccer Online | Autorizado (adaptar a URP) | `Assets/_ThirdParty/PSO_Authorized/Materials/` |
| Cancha, estadio y objetos ambientales propios | Pro Soccer Online | Autorizado (verificar terceros) | `Assets/_ThirdParty/PSO_Authorized/Environment/` |
| Código fuente, `.dll`, assemblies, antitrampas, red, DRM | Pro Soccer Online | **EXCLUIDO** | No extraer ni importar |
| Marcas, logos, escudos y licencias excluidas | Pro Soccer Online / terceros | **EXCLUIDO** | No extraer ni importar |
| Activos de terceros incluidos en la build de PSO | Terceros no cedidos | **EXCLUIDO / DUDOSO** | Separar y no incorporar hasta confirmar permiso |
| Recursos descargados de ambientCG / Poly Haven | CC0 dominio público | Permitido comercialmente | `Assets/_ThirdParty/External/` |
| Referencia `DEV_ONLY` de escala en `SCN_AssetValidation` | Generado por tooling propio | Solo desarrollo | No incluir en builds comerciales |

## Regla de cuarentena

Cualquier archivo cuya autoría no pueda verificarse con certeza debe permanecer fuera de `Assets/` (en `_PSO_RawExtraction/Quarantine/`) y registrarse en `Docs/PSO_ASSET_INVENTORY.md`.

## Recordatorio comercial

No publicar ni distribuir una build comercial de PANENKA 90 hasta que las condiciones pendientes con Skywall Studio LLC estén formalmente pactadas.
