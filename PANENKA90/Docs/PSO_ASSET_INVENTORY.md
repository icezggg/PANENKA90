# Inventario de Recursos de Pro Soccer Online (PSO)

## Estado de la auditoría

**Pendiente de acceso a la build local de PSO.** En este entorno en la nube no existe ninguna instalación ni archivo de Pro Soccer Online, por lo que no se registran cantidades ni activos inventados.

## Cómo generar el inventario real en 1 paso

En la PC Windows donde esté instalado Pro Soccer Online, ejecutá (en modo solo lectura):

```bash
python Tools/audit_pso_inventory.py "RUTA_A_TU_CARPETA_PRO_SOCCER_ONLINE"
```

El script:
1. No modifica ni copia archivos de la build original.
2. Detecta la versión de Unity si el archivo `globalgamemanagers` es legible.
3. Marca automáticamente como `Excluded` los binarios, `.dll`, `.exe`, `Assembly-CSharp`, DRM y antitrampas.
4. Genera `pso_inventory.json` y `pso_inventory.csv`.
5. Podés cargar `pso_inventory.json` directamente en la pestaña **Auditoría PSO** de la aplicación web para filtrar, revisar y exportar.

## Categorías a inventariar una vez accesible la build

| Categoría | Elementos clave a relevar | Estado |
|---|---|---|
| Modelos 3D | Futbolistas, variantes corporales, cabeza, pelo, camiseta, pantalón, medias, botines, accesorios, estadio | Pendiente |
| Esqueletos y rigs | Jerarquía de huesos, nombres, compatibilidad con un solo esqueleto base, pesos de deformación | Pendiente |
| Animaciones | Idle, caminata, carrera, sprint, frenada, giro, salto, caída, barrida, pase, tiro, control, celebraciones, arquero, root motion | Pendiente |
| Materiales y texturas | Albedo, Normal, Metallic, Roughness/Smoothness, AO, Emission, máscaras, resoluciones y conversión a URP | Pendiente |

## Criterio para el sistema modular de futbolista

No se afirmará que un esqueleto único compartido es viable hasta inspeccionar la jerarquía real de huesos de los modelos extraídos. La meta arquitectónica es:

```text
UN SOLO ESQUELETO BASE
  + CABEZA
  + PELO
  + CAMISETA
  + PANTALÓN
  + MEDIAS
  + BOTINES
  + ACCESORIOS
```
