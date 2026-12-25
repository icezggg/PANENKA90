# Fuentes de Recursos Externos y Licencias

PANENKA 90 no dependerá exclusivamente de PSO. Todas las incorporaciones externas deben priorizar licencias **CC0** o licencias comerciales claramente documentadas archivo por archivo.

| Fuente | Enfoque principal | Licencia habitual | Regla de verificación |
|---|---|---|---|
| **ambientCG** | Texturas PBR (césped, caucho, hormigón, metal, cuero, telas) | CC0 1.0 | Verificar tarjeta del paquete antes de importar; gratuita para uso comercial sin atribución. |
| **Poly Haven** | HDRI nocturnos/estadio, materiales PBR y props ambientales | CC0 1.0 | Priorizar HDRI de cielo despejado y reflectores para pruebas de iluminación URP. |
| **Mixamo** | Animaciones humanas, locomoción, deportes y transiciones | Adobe Mixamo (uso comercial permitido en juego compilado) | No redistribuir los FBX sueltos en repositorios públicos; comprobar retargeting Humanoid. |
| **Fab** | Modelos de estadio, equipamiento, props y paquetes modulares | Variable por asset (Standard / Creative Commons) | Revisar cada ficha individualmente; prohibido incorporar assets no comerciales. |
| **Sketchfab** | Accesorios específicos, redes, banderines, botines | Variable por asset (CC0, CC-BY, NC) | **Filtrar estrictamente** por licencias comerciales; documentar atribución si aplica CC-BY. |

## Prioridades iniciales recomendadas (sin descargas masivas)

1. **Texturas de cancha y entorno**: césped corto rayado, caucho de pista, hormigón de tribunas, acero galvanizado de torres de luz.
2. **Iluminación HDRI**: 1 HDRI nocturno exterior y 1 HDRI de estudio neutro para calibrar `SCN_AssetValidation`.
3. **Animaciones complementarias**: solo cubrir los vacíos que se detecten luego de auditar el catálogo real de PSO (especialmente estiradas de arquero, barridas y controles orientados).
4. **Props de estadio**: arcos/redes, banderines de córner, bancos de suplentes, carteles genéricos sin marcas registradas.

## Prohibiciones

- No comprar paquetes en esta etapa.
- No descargar activos con licencia `NC` (Non-Commercial) ni `ND` (No Derivatives).
- No incorporar archivos sin registrar su fuente, fecha y licencia en `Docs/ASSET_PROVENANCE.md`.
