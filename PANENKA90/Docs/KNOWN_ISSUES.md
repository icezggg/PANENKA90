# Problemas Conocidos, Limitaciones y Pendientes

Registro transparente del estado real al cierre de la Etapa 1.

| ID | Área | Descripción | Impacto | Próximo paso concreto |
|---|---|---|---|---|
| **ISS-001** | Entorno | No hay Unity Hub ni Unity Editor instalados en este contenedor Linux en la nube. | No se ejecutó la importación real ni el build de Windows x86-64. | El propietario debe abrir `PANENKA90/` localmente con Unity 6 LTS (`6000.0.42f1`). |
| **ISS-002** | PSO | La build local de Pro Soccer Online no está accesible desde este entorno. | Inventario real de modelos, rigs, animaciones y texturas aún pendiente. | Ejecutar `python Tools/audit_pso_inventory.py "<RUTA_PSO>"` en Windows e importar el JSON en la pestaña **Auditoría PSO**. |
| **ISS-003** | URP | Los archivos `URP Pipeline Asset` y `Quality Settings` binarios/YAML aún no fueron generados por Unity Editor. | Deben crearse al abrir el proyecto por primera vez para evitar materiales sin pipeline asignado. | Crear activo URP desde `Create > Rendering > URP Asset` y asignarlo en `Graphics` y `Quality`. |
| **ISS-004** | Git / GitHub | El propietario ofreció un token fine-grained en el chat; por seguridad no se solicita ni almacena en el código ni en el chat. | La sincronización con GitHub requiere conexión segura mediante el panel de AI Studio. | Usar el botón de **GitHub** provisto en el chat para conectar y sincronizar el repositorio de forma privada. |
| **ISS-005** | Legal | Condiciones comerciales adicionales con Skywall Studio LLC pendientes de cierre. | No se debe publicar ni distribuir una build comercial hasta cerrarlas. | Mantener el repositorio **privado** y no subir archivos originales de PSO a repositorios públicos. |
| **ISS-006** | Escena 3D web | La vista `SCN_AssetValidation` en el navegador usa un maniquí modular procedural marcado `DEV_ONLY`. | Sirve para validar el flujo de inspección y el concepto de esqueleto único, pero no representa arte final ni assets de PSO. | Reemplazar en Unity por el primer modelo real autorizado de PSO tras completar ISS-002. |
