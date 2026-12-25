import type { AssemblyModuleDef } from '../utils/projectLogic';

export const ENVIRONMENT_AUDIT = [
  { label: 'Sistema operativo', value: 'Linux x86-64 (contenedor en la nube)', status: 'Verificado' },
  { label: 'Espacio disponible en disco', value: '756 GB libres en /', status: 'Verificado' },
  { label: 'Git', value: 'git 2.34.1 disponible (repositorio aún sin conectar)', status: 'Verificado' },
  { label: 'Herramientas auxiliares', value: 'Node.js, npm, Python 3, FFmpeg', status: 'Verificado' },
  { label: 'Unity Hub / Unity Editor', value: 'No instalados en este entorno Linux', status: 'Pendiente local' },
  { label: 'Build local de PSO', value: 'No accesible desde este contenedor', status: 'Pendiente local' },
  { label: 'Blender / .NET SDK', value: 'No instalados en este entorno', status: 'No disponible' },
] as const;

export const ASSEMBLY_MODULES: AssemblyModuleDef[] = [
  {
    id: 'core',
    name: 'Panenka.Core',
    namespace: 'Panenka90.Core',
    layer: 'Base',
    path: 'Assets/_Project/Scripts/Core/Panenka.Core.asmdef',
    responsibility: 'Tipos comunes, constantes, contratos de dominio y eventos sin dependencias externas.',
    references: [],
  },
  {
    id: 'animation',
    name: 'Panenka.Animation',
    namespace: 'Panenka90.Animation',
    layer: 'Gameplay',
    path: 'Assets/_Project/Scripts/Gameplay/Animation/Panenka.Animation.asmdef',
    responsibility: 'Controladores de animación, rigs, avatares Humanoid y retargeting para el esqueleto modular.',
    references: ['Panenka.Core'],
  },
  {
    id: 'ball',
    name: 'Panenka.Ball',
    namespace: 'Panenka90.Ball',
    layer: 'Gameplay',
    path: 'Assets/_Project/Scripts/Gameplay/Ball/Panenka.Ball.asmdef',
    responsibility: 'Física del balón, efecto, rebotes y colisiones desacopladas del jugador.',
    references: ['Panenka.Core'],
  },
  {
    id: 'player',
    name: 'Panenka.Player',
    namespace: 'Panenka90.Player',
    layer: 'Gameplay',
    path: 'Assets/_Project/Scripts/Gameplay/Player/Panenka.Player.asmdef',
    responsibility: 'Locomoción manual, estados del futbolista, pases, tiros, controles y barridas con Input System.',
    references: ['Panenka.Core', 'Panenka.Animation', 'Panenka.Ball', 'Unity.InputSystem'],
  },
  {
    id: 'match',
    name: 'Panenka.Match',
    namespace: 'Panenka90.Match',
    layer: 'Gameplay',
    path: 'Assets/_Project/Scripts/Gameplay/Match/Panenka.Match.asmdef',
    responsibility: 'Reglas del partido, fases, cronómetro, saques, faltas y marcador.',
    references: ['Panenka.Core', 'Panenka.Player', 'Panenka.Ball', 'Unity.InputSystem'],
  },
  {
    id: 'gamemodes',
    name: 'Panenka.GameModes',
    namespace: 'Panenka90.GameModes',
    layer: 'Gameplay',
    path: 'Assets/_Project/Scripts/Gameplay/GameModes/Panenka.GameModes.asmdef',
    responsibility: 'Configuración de Ranked, Unranked, Arcade, Entrenamiento y salas privadas.',
    references: ['Panenka.Core', 'Panenka.Match'],
  },
  {
    id: 'infrastructure',
    name: 'Panenka.Infrastructure',
    namespace: 'Panenka90.Infrastructure',
    layer: 'Infraestructura',
    path: 'Assets/_Project/Scripts/Infrastructure/Panenka.Infrastructure.asmdef',
    responsibility: 'Configuraciones locales, guardado, telemetría opcional futura y adaptadores de plataforma.',
    references: ['Panenka.Core'],
  },
  {
    id: 'multiplayer',
    name: 'Panenka.Multiplayer',
    namespace: 'Panenka90.Multiplayer',
    layer: 'Infraestructura',
    path: 'Assets/_Project/Scripts/Infrastructure/Multiplayer/Panenka.Multiplayer.asmdef',
    responsibility: 'Frontera arquitectónica para conexión, sincronización autoritativa y salas online.',
    references: ['Panenka.Core', 'Panenka.Match', 'Panenka.Infrastructure'],
  },
  {
    id: 'presentation',
    name: 'Panenka.Presentation',
    namespace: 'Panenka90.Presentation',
    layer: 'Presentación',
    path: 'Assets/_Project/Scripts/Presentation/Panenka.Presentation.asmdef',
    responsibility: 'Cámaras en primera y tercera persona, iluminación deportiva, audio e interfaz de usuario.',
    references: ['Panenka.Core', 'Panenka.Player', 'Panenka.Ball', 'Panenka.Match', 'Panenka.Animation', 'Panenka.GameModes', 'Unity.InputSystem'],
  },
  {
    id: 'editor',
    name: 'Panenka.Editor',
    namespace: 'Panenka90.EditorTools',
    layer: 'Editor',
    path: 'Assets/Editor/Panenka.Editor.asmdef',
    responsibility: 'Políticas de importación URP, auditoría de estructura y generador de SCN_AssetValidation y SCN_PSOReferenceGameplay.',
    references: ['Panenka.Core', 'Panenka.Ball', 'Panenka.Player', 'Panenka.Match', 'Panenka.Presentation'],
  },
];

export const ACCEPTANCE_CRITERIA = [
  { criterion: 'Proyecto Unity', expected: 'Nuevo y limpio', result: 'Creado en /PANENKA90/ desde cero', state: 'Listo' },
  { criterion: 'Arquitectura', expected: 'Modular y documentada', result: '9 módulos + Editor sin ciclos', state: 'Listo' },
  { criterion: 'URP', expected: 'Configurado y funcionando', result: 'URP 17.0.3 declarado; falta asset en Unity local', state: 'Parcial' },
  { criterion: 'PSO', expected: 'Recursos investigados e inventariados', result: 'Auditor Python listo; falta build local', state: 'Pendiente' },
  { criterion: 'Personaje', expected: 'Importación de prueba si hay recursos', result: 'Visor web DEV_ONLY listo; falta FBX real', state: 'Pendiente' },
  { criterion: 'Animaciones', expected: 'Compatibilidad evaluada', result: 'Esquema y pruebas listas; falta build local', state: 'Pendiente' },
  { criterion: 'Materiales', expected: 'Pipeline comprobado', result: 'Política linear/sRGB en PanenkaAssetImportPolicy.cs', state: 'Listo' },
  { criterion: 'Assets externos', expected: 'Fuentes y licencias documentadas', result: '5 fuentes evaluadas con reglas CC0/comerciales', state: 'Listo' },
  { criterion: 'Git', expected: 'Repositorio limpio', result: '.gitignore seguro creado; falta conexión GitHub', state: 'Parcial' },
  { criterion: 'Documentación', expected: 'Completa y actualizada', result: '9 documentos reales en /PANENKA90/Docs/', state: 'Listo' },
  { criterion: 'Compilación Unity', expected: 'Verificada cuando sea posible', result: 'No ejecutable en este entorno sin Unity Editor', state: 'Pendiente' },
  { criterion: 'Integración', expected: 'Sin errores críticos conocidos', result: 'Web app, lógica y tests unitarios validados', state: 'Listo' },
] as const;

export const SKYWALL_AUTHORIZATION_QUOTE =
  'Por este medio, desde Skywall Studio LLC autorizamos de forma exclusiva a extraer y reutilizar en \'PANENKA 90\' los modelos 3D, texturas, animaciones y componentes base de Pro Soccer Online para su distribución comercial en Steam, sujeto a condiciones pactadas más adelante y excluyendo marcas, escudos, licencias o activos de terceros no cedidos.';

export const AUTHORIZATION_MATRIX = [
  { group: 'Modelos 3D, mallas y esqueletos propios de Skywall', scope: 'Autorizado', destination: 'Assets/_ThirdParty/PSO_Authorized/Characters/', note: 'Confirmar que cada malla no contenga activos de terceros.' },
  { group: 'Pelo, caras, camisetas, pantalones, medias y botines propios', scope: 'Autorizado', destination: 'Assets/_ThirdParty/PSO_Authorized/Characters/', note: 'Evaluar compatibilidad con esqueleto base compartido.' },
  { group: 'Animaciones propias (locomoción, tiros, arquero, celebraciones)', scope: 'Autorizado', destination: 'Assets/_ThirdParty/PSO_Authorized/Animations/', note: 'Verificar Root Motion y compatibilidad Humanoid.' },
  { group: 'Texturas y mapas PBR propios (Albedo, Normal, Roughness, AO)', scope: 'Autorizado', destination: 'Assets/_ThirdParty/PSO_Authorized/Materials/', note: 'Adaptar shaders a URP Lit.' },
  { group: 'Cancha, estadio y props ambientales propios', scope: 'Autorizado', destination: 'Assets/_ThirdParty/PSO_Authorized/Environment/', note: 'Separar cualquier prop de origen dudoso.' },
  { group: 'Código fuente, .dll, Assembly-CSharp y binarios ejecutables', scope: 'Excluido', destination: 'No extraer', note: 'Fuera del acuerdo; prohibido descompilar o copiar.' },
  { group: 'Antitrampas, DRM, código de red, claves y credenciales', scope: 'Excluido', destination: 'No extraer', note: 'No eludir protecciones ni inspeccionar binarios protegidos.' },
  { group: 'Logos, marcas, escudos y licencias excluidas', scope: 'Excluido', destination: 'No extraer', note: 'Reemplazar siempre por identidad original de PANENKA 90.' },
  { group: 'Activos de terceros dentro de la build de PSO', scope: 'Pendiente / Dudoso', destination: '_PSO_RawExtraction/Quarantine/', note: 'Separar hasta acreditar cesión o sustituir por CC0.' },
] as const;

export interface ExternalSourceEntry {
  id: string;
  source: string;
  category: 'Texturas' | 'Iluminación' | 'Animaciones' | 'Modelos 3D';
  assetIdea: string;
  license: string;
  cost: 'Gratis' | 'Revisar ficha';
  priority: 'Alta' | 'Media' | 'Baja';
  notes: string;
  url: string;
}

export const EXTERNAL_ASSET_SOURCES: ExternalSourceEntry[] = [
  {
    id: 'ext-1',
    source: 'ambientCG',
    category: 'Texturas',
    assetIdea: 'Césped corto deportivo (Albedo, Normal, Roughness, AO)',
    license: 'CC0 1.0 (uso comercial libre)',
    cost: 'Gratis',
    priority: 'Alta',
    notes: 'Ideal para pitch base y pruebas de iluminación nocturna URP.',
    url: 'https://ambientcg.com/',
  },
  {
    id: 'ext-2',
    source: 'ambientCG',
    category: 'Texturas',
    assetIdea: 'Cuero sintético y tela técnica deportiva',
    license: 'CC0 1.0 (uso comercial libre)',
    cost: 'Gratis',
    priority: 'Alta',
    notes: 'Complementa camisetas, botines y balón si se reconstruyen materiales.',
    url: 'https://ambientcg.com/',
  },
  {
    id: 'ext-3',
    source: 'ambientCG',
    category: 'Texturas',
    assetIdea: 'Hormigón, acero galvanizado y caucho de pista',
    license: 'CC0 1.0 (uso comercial libre)',
    cost: 'Gratis',
    priority: 'Media',
    notes: 'Base arquitectónica para tribunas, túneles y torres de reflectores.',
    url: 'https://ambientcg.com/',
  },
  {
    id: 'ext-4',
    source: 'Poly Haven',
    category: 'Iluminación',
    assetIdea: 'HDRI nocturno exterior y HDRI de estudio neutro',
    license: 'CC0 1.0 (uso comercial libre)',
    cost: 'Gratis',
    priority: 'Alta',
    notes: 'Permite calibrar reflejos en SCN_AssetValidation y estadios nocturnos.',
    url: 'https://polyhaven.com/hdris',
  },
  {
    id: 'ext-5',
    source: 'Mixamo',
    category: 'Animaciones',
    assetIdea: 'Locomoción humana, frenadas, giros, saltos y caídas',
    license: 'Adobe Mixamo (comercial en juego compilado)',
    cost: 'Gratis',
    priority: 'Alta',
    notes: 'Cubrir solo huecos detectados tras auditar PSO; no redistribuir FBX sueltos.',
    url: 'https://www.mixamo.com/',
  },
  {
    id: 'ext-6',
    source: 'Mixamo',
    category: 'Animaciones',
    assetIdea: 'Gestos, celebraciones y acciones de arquero',
    license: 'Adobe Mixamo (comercial en juego compilado)',
    cost: 'Gratis',
    priority: 'Media',
    notes: 'Validar retargeting Humanoid en Unity antes de integrar al Animator.',
    url: 'https://www.mixamo.com/',
  },
  {
    id: 'ext-7',
    source: 'Fab',
    category: 'Modelos 3D',
    assetIdea: 'Equipamiento de cancha: arcos, redes, banderines, bancos',
    license: 'Individual por activo (verificar uso comercial)',
    cost: 'Revisar ficha',
    priority: 'Media',
    notes: 'Solo descargar recursos gratuitos con licencia comercial verificada.',
    url: 'https://www.fab.com/',
  },
  {
    id: 'ext-8',
    source: 'Sketchfab',
    category: 'Modelos 3D',
    assetIdea: 'Botines genéricos sin marca y accesorios menores',
    license: 'Filtrar CC0 / CC-BY (prohibido NC)',
    cost: 'Revisar ficha',
    priority: 'Baja',
    notes: 'Registrar atribución obligatoria si se utiliza CC-BY.',
    url: 'https://sketchfab.com/',
  },
];

export const OWNER_NEXT_STEPS = [
  {
    title: '1. Conectar GitHub de forma segura',
    description: 'Usá el botón de GitHub que aparece en el chat para vincular tu repositorio privado sin pegar tokens en texto plano.',
  },
  {
    title: '2. Descargar e importar PANENKA90 en Windows',
    description: 'Pulsá "Descargar Proyecto", descomprimilo en C:\\Proyectos\\PANENKA90 y abrilo con Unity Hub (Unity 6000.0.42f1 LTS).',
  },
  {
    title: '3. Generar el inventario real de PSO',
    description: 'Ejecutá "python Tools/audit_pso_inventory.py <ruta de tu instalación de PSO>" en tu PC. No toca ni modifica archivos del juego original.',
  },
  {
    title: '4. Cargar el JSON aquí y avanzar al Prompt 2/2',
    description: 'En la pestaña Auditoría PSO importá el archivo pso_inventory.json para revisar qué modelos, rigs y animaciones se pueden reutilizar.',
  },
] as const;
