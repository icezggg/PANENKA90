# Estructura del Proyecto y Responsabilidades

La estructura de `PANENKA90` separa de forma estricta el arte propio, los recursos autorizados de Pro Soccer Online, los activos externos comerciales y las herramientas de Editor.

```text
PANENKA90/
├── Assets/
│   ├── _Project/
│   │   ├── Art/
│   │   │   ├── Characters/
│   │   │   ├── Environment/
│   │   │   ├── Materials/
│   │   │   ├── Textures/
│   │   │   └── UI/
│   │   ├── Audio/
│   │   ├── Animation/
│   │   ├── Input/
│   │   ├── Prefabs/
│   │   ├── Scenes/
│   │   ├── Scripts/
│   │   │   ├── Core/                        (Panenka.Core.asmdef)
│   │   │   ├── Gameplay/
│   │   │   │   ├── Player/                  (Panenka.Player.asmdef)
│   │   │   │   ├── Ball/                    (Panenka.Ball.asmdef)
│   │   │   │   ├── Animation/               (Panenka.Animation.asmdef)
│   │   │   │   ├── Match/                   (Panenka.Match.asmdef)
│   │   │   │   └── GameModes/               (Panenka.GameModes.asmdef)
│   │   │   ├── Infrastructure/              (Panenka.Infrastructure.asmdef)
│   │   │   │   └── Multiplayer/             (Panenka.Multiplayer.asmdef)
│   │   │   └── Presentation/                (Panenka.Presentation.asmdef)
│   │   ├── Settings/
│   │   └── Resources/
│   ├── _ThirdParty/
│   │   ├── PSO_Authorized/
│   │   │   ├── Characters/
│   │   │   ├── Animations/
│   │   │   ├── Materials/
│   │   │   ├── Environment/
│   │   │   └── Prefabs/
│   │   └── External/
│   │       ├── Models/
│   │       ├── Textures/
│   │       ├── Animations/
│   │       └── Audio/
│   └── Editor/                              (Panenka.Editor.asmdef)
├── Packages/
│   └── manifest.json
├── ProjectSettings/
│   ├── EditorSettings.asset
│   └── ProjectVersion.txt
├── Tools/
│   └── audit_pso_inventory.py
├── Docs/
└── .gitignore
```

## Límites de los módulos `.asmdef`

- **Panenka.Core**: Tipos base, constantes, interfaces compartidas y eventos. No depende de ningún otro módulo.
- **Panenka.Animation**: Rigs, estados de animación, retargeting y controladores. Solo depende de `Core`.
- **Panenka.Ball**: Física, colisiones y comportamiento del balón. Solo depende de `Core`.
- **Panenka.Player**: Movimiento, estados y control manual del futbolista. Depende de `Core`, `Animation` y `Unity.InputSystem`.
- **Panenka.Match**: Reglas, fases del partido y árbitro. Depende de `Core`, `Player` y `Ball`.
- **Panenka.GameModes**: Configuraciones de Ranked, Unranked, Arcade, Entrenamiento y salas privadas. Depende de `Core` y `Match`.
- **Panenka.Infrastructure**: Servicios internos, persistencia de configuración y utilidades de plataforma. Depende de `Core`.
- **Panenka.Multiplayer**: Preparación para conexión, replicación y autoridad de servidor. Depende de `Core`, `Match` y `Infrastructure`.
- **Panenka.Presentation**: Cámaras (1.ª/3.ª persona), iluminación, UI y capa audiovisual. Consume el resto de módulos sin ser referenciado por ellos.
- **Panenka.Editor**: Herramientas de validación y políticas de importación. Restringido únicamente a la plataforma `Editor`.

## Regla contra ciclos

No se permiten dependencias circulares. `Core` permanece en la base y `Presentation` / `Editor` permanecen en la capa superior.
