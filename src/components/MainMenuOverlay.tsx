import {
  ArrowLeft,
  Award,
  BarChart3,
  FolderGit2,
  Lock,
  Play,
  Shirt,
  SlidersHorizontal,
  ShoppingBag,
  User,
} from 'lucide-react';
import {
  KIT_PALETTES,
  QUALITY_PRESETS,
  type AppScreen,
  type CareerStats,
  type GameConfig,
  type GameMode,
  type HairStyleId,
  type KitPaletteId,
  type PerfMetrics,
  type QualityProfile,
} from '../game/types';

interface MainMenuOverlayProps {
  screen: AppScreen;
  config: GameConfig;
  stats: CareerStats;
  perf: PerfMetrics;
  onNavigate: (next: AppScreen) => void;
  onLaunchMode: (mode: GameMode) => void;
  onChangeConfig: (patch: Partial<GameConfig>) => void;
  onOpenUnityDrawer: () => void;
}

const HAIR_OPTIONS: { id: HairStyleId; label: string }[] = [
  { id: 'fade', label: 'Fade' },
  { id: 'short', label: 'Clásico' },
  { id: 'slick', label: 'Peinado atrás' },
  { id: 'buzz', label: 'Rapado' },
];

const SKIN_OPTIONS = ['#e8c4a6', '#d4a37e', '#b68158', '#8c5a3c', '#5e3c26'];
const HAIR_COLORS = ['#1d1816', '#3a2b1f', '#6b4929', '#b5904c', '#c8c8cc'];
const BOOT_COLORS = ['#f8faf8', '#c8ff2e', '#172026', '#65cde2', '#ff6475'];

export function MainMenuOverlay({
  screen,
  config,
  stats,
  perf,
  onNavigate,
  onLaunchMode,
  onChangeConfig,
  onOpenUnityDrawer,
}: MainMenuOverlayProps) {
  if (screen === 'playing' || screen === 'paused') return null;

  const isOverlaySubpage = screen !== 'menu' && screen !== 'locker';

  return (
    <div className={`pointer-events-none fixed inset-0 z-20 select-none ${isOverlaySubpage ? 'bg-[#06110c]/78' : ''}`}>
      {/* MAIN MENU 3D — Asymmetric left navigation letting protagonist & night stadium breathe */}
      {screen === 'menu' && (
        <div className="flex h-full flex-col justify-between p-6 sm:p-10">
          <div className="flex items-start justify-between">
            <div>
              <svg viewBox="0 0 380 86" className="h-16 sm:h-20 w-auto drop-shadow-[0_6px_22px_rgba(0,0,0,0.75)]" aria-label="PANENKA 90">
                <rect x="2" y="14" width="8" height="58" fill="#c8ff2e" />
                <text x="24" y="56" fill="#f8faf8" fontFamily="'Barlow Condensed', sans-serif" fontWeight="700" fontSize="58" letterSpacing="2">PANENKA</text>
                <text x="266" y="56" fill="#c8ff2e" fontFamily="'Barlow Condensed', sans-serif" fontWeight="700" fontSize="58" letterSpacing="1">90</text>
                <text x="25" y="76" fill="#6ee7b7" fontFamily="'DM Sans', sans-serif" fontWeight="500" fontSize="12" letterSpacing="3.4">ELECTRIC PITCH · V2</text>
              </svg>
            </div>

            <button
              type="button"
              onClick={onOpenUnityDrawer}
              className="pointer-events-auto inline-flex items-center gap-2 rounded-md border border-emerald-200/25 bg-[#07140e]/88 px-3.5 py-2 text-xs font-medium text-[#f8faf8] hover:border-[#c8ff2e]/60 hover:text-[#c8ff2e] transition-colors whitespace-nowrap"
            >
              <FolderGit2 className="h-3.5 w-3.5" />
              Proyecto Unity y Docs
            </button>
          </div>

          <div className="flex items-end justify-between gap-6">
            <nav aria-label="Menú principal" className="pointer-events-auto flex flex-col items-start gap-2.5">
              <button
                type="button"
                data-start="true"
                onClick={() => onNavigate('play_hub')}
                className="inline-flex items-center gap-3 rounded-md bg-[#c8ff2e] px-8 py-3.5 font-display text-2xl font-bold tracking-wide text-[#07140e] hover:bg-[#d8ff66] transition-colors shadow-[0_8px_28px_rgba(0,0,0,0.45)]"
              >
                <Play className="h-5 w-5 fill-current" />
                JUGAR
              </button>

              <div className="mt-1 flex flex-col items-start gap-1.5">
                {[
                  { id: 'locker' as const, label: 'VESTUARIO', icon: Shirt },
                  { id: 'settings' as const, label: 'AJUSTES', icon: SlidersHorizontal },
                  { id: 'profile' as const, label: 'PERFIL', icon: User },
                  { id: 'stats' as const, label: 'ESTADÍSTICAS', icon: BarChart3 },
                  { id: 'shop' as const, label: 'TIENDA', icon: ShoppingBag, soon: true },
                  { id: 'pass' as const, label: 'PASE DE TEMPORADA', icon: Award, soon: true },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onNavigate(item.id)}
                      className="inline-flex items-center gap-2.5 rounded-md border border-white/10 bg-[#07140e]/78 px-4 py-2 text-sm font-medium tracking-wide text-[#f8faf8] hover:border-[#6ee7b7]/55 hover:bg-[#0c2318]/92 transition-colors min-w-[225px]"
                    >
                      <Icon className="h-4 w-4 text-[#6ee7b7]" />
                      <span className="flex-1 text-left">{item.label}</span>
                      {item.soon && <span className="text-[10px] font-mono text-white/45">PRONTO</span>}
                    </button>
                  );
                })}
              </div>
            </nav>

            <div className="hidden md:block max-w-xs rounded-md border border-emerald-200/20 bg-[#07140e]/82 p-4 text-xs text-emerald-50/85 space-y-1.5">
              <div className="font-mono text-[10px] tracking-widest text-[#c8ff2e]">NOVEDADES V2</div>
              <p className="leading-relaxed">
                3 acciones exclusivas de mouse (Rojo Tiro · Azul Control · Naranja Elevar), red y postes sólidos, colisión entre futbolistas, bots con física real, césped instanciado y público animado.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* HUB JUGAR */}
      {screen === 'play_hub' && (
        <div className="pointer-events-auto flex h-full flex-col overflow-y-auto p-6 sm:p-10 text-[#f8faf8]">
          <div className="flex items-center justify-between gap-4 border-b border-white/10 pb-4">
            <button
              type="button"
              onClick={() => onNavigate('menu')}
              className="inline-flex items-center gap-2 rounded-md border border-white/20 bg-[#0a1c14] px-3 py-1.5 text-xs hover:border-[#c8ff2e]/60"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Menú principal
            </button>
            <h1 className="font-display text-3xl font-bold tracking-wide text-[#c8ff2e]">HUB DE JUEGO</h1>
            <span className="text-xs font-mono text-white/60">CONTROL 100% MANUAL</span>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            {/* Playable Match Modes */}
            <div className="lg:col-span-2 space-y-5">
              <section>
                <h2 className="text-xs font-mono tracking-widest text-[#6ee7b7] mb-3">PARTIDOS JUGABLES</h2>
                <div className="grid gap-3 sm:grid-cols-3">
                  {[
                    { mode: 'vs_bots' as const, title: 'Vs Bots', desc: 'Rival y arqueros con misma física, faltas y reglas.' },
                    { mode: 'free_match' as const, title: 'Partido Libre', desc: 'Aplica exactamente tus reglas configuradas.' },
                    { mode: 'arcade' as const, title: 'Arcade (2 min)', desc: 'Partido corto de ritmo rápido y goles directos.' },
                  ].map((m) => (
                    <button
                      key={m.mode}
                      type="button"
                      onClick={() => onLaunchMode(m.mode)}
                      className="flex flex-col items-start justify-between rounded-lg border border-emerald-200/20 bg-[#0a1c14]/92 p-4 text-left hover:border-[#c8ff2e] transition-colors min-h-[122px]"
                    >
                      <div>
                        <div className="font-display text-2xl font-bold text-[#f8faf8]">{m.title}</div>
                        <p className="mt-1 text-xs text-white/70 leading-relaxed">{m.desc}</p>
                      </div>
                      <span className="mt-3 text-xs font-semibold text-[#c8ff2e]">INICIAR →</span>
                    </button>
                  ))}
                </div>
              </section>

              <section>
                <h2 className="text-xs font-mono tracking-widest text-[#6ee7b7] mb-3">ENTRENAMIENTO</h2>
                <div className="grid gap-2.5 sm:grid-cols-2 md:grid-cols-3">
                  {[
                    { mode: 'training_free' as const, label: 'Práctica libre' },
                    { mode: 'training_launcher' as const, label: 'Lanzador de balones' },
                    { mode: 'training_shooting' as const, label: 'Práctica de tiros' },
                    { mode: 'training_passing' as const, label: 'Práctica de pases' },
                    { mode: 'training_control' as const, label: 'Control orientado' },
                  ].map((d) => (
                    <button
                      key={d.mode}
                      type="button"
                      onClick={() => onLaunchMode(d.mode)}
                      className="rounded-md border border-white/15 bg-[#0a1c14]/88 px-3.5 py-2.5 text-left text-sm font-medium hover:border-[#6ee7b7] transition-colors"
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </section>

              <section>
                <h2 className="text-xs font-mono tracking-widest text-white/45 mb-3">MODOS FUTUROS (SIN BACKEND ONLINE)</h2>
                <div className="grid gap-2.5 sm:grid-cols-4">
                  {['Ranked Online', 'Unranked Online', 'Salas Privadas', 'Carrera Offline'].map((name) => (
                    <div key={name} className="flex items-center gap-2 rounded-md border border-white/10 bg-[#07140e]/70 px-3 py-2 text-xs text-white/45">
                      <Lock className="h-3.5 w-3.5 shrink-0" />
                      <span>{name}</span>
                    </div>
                  ))}
                </div>
              </section>
            </div>

            {/* Real Match Rules Config */}
            <aside className="rounded-lg border border-emerald-200/20 bg-[#0a1c14]/94 p-5 space-y-4">
              <div>
                <h2 className="font-display text-2xl font-bold">Reglas del Partido</h2>
                <p className="text-xs text-white/60">Modifican realmente la simulación en cancha.</p>
              </div>

              <label className="block space-y-1 text-xs">
                <span className="flex justify-between">
                  <span>Duración</span>
                  <span className="font-mono text-[#c8ff2e]">{config.rules.durationMinutes} min</span>
                </span>
                <select
                  value={config.rules.durationMinutes}
                  onChange={(e) => onChangeConfig({ rules: { ...config.rules, durationMinutes: Number(e.target.value) } })}
                  className="w-full rounded-md border border-white/20 bg-[#07140e] px-2.5 py-1.5 text-sm"
                >
                  {[2, 3, 5, 10].map((m) => (
                    <option key={m} value={m}>{m} minutos</option>
                  ))}
                </select>
              </label>

              <label className="block space-y-1 text-xs">
                <span className="flex justify-between">
                  <span>Bots por equipo</span>
                  <span className="font-mono text-[#c8ff2e]">{config.rules.botsPerTeam}</span>
                </span>
                <input
                  type="range"
                  min={0}
                  max={3}
                  step={1}
                  value={config.rules.botsPerTeam}
                  onChange={(e) => onChangeConfig({ rules: { ...config.rules, botsPerTeam: Number(e.target.value) } })}
                  className="w-full accent-[#c8ff2e]"
                />
              </label>

              {[
                { key: 'foulsEnabled' as const, label: 'Faltas por barrida peligrosa' },
                { key: 'penaltiesEnabled' as const, label: 'Penales en el área' },
                { key: 'cardsEnabled' as const, label: 'Tarjetas amarillas / rojas' },
                { key: 'offsideEnabled' as const, label: 'Offside (estructura)' },
              ].map((opt) => (
                <label key={opt.key} className="flex items-center justify-between text-xs cursor-pointer">
                  <span>{opt.label}</span>
                  <input
                    type="checkbox"
                    checked={config.rules[opt.key]}
                    onChange={(e) => onChangeConfig({ rules: { ...config.rules, [opt.key]: e.target.checked } })}
                    className="h-4 w-4 accent-[#c8ff2e]"
                  />
                </label>
              ))}
            </aside>
          </div>
        </div>
      )}

      {/* VESTUARIO (Real-time 3D customization panel on right, unobstructed footballer on left!) */}
      {screen === 'locker' && (
        <div className="flex h-full items-stretch justify-between p-6">
          <div className="flex flex-col justify-between">
            <button
              type="button"
              onClick={() => onNavigate('menu')}
              className="pointer-events-auto inline-flex w-fit items-center gap-2 rounded-md border border-white/25 bg-[#07140e]/88 px-3.5 py-2 text-xs text-[#f8faf8] hover:border-[#c8ff2e]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Volver
            </button>

            <div className="rounded-md border border-[#6ee7b7]/30 bg-[#07140e]/86 px-3.5 py-2 text-[11px] text-emerald-100/90 max-w-xs">
              Arrastrá sobre el futbolista para rotar · Rueda para acercar. Hitbox y velocidad idénticas para todos.
            </div>
          </div>

          <aside className="pointer-events-auto w-full max-w-sm overflow-y-auto rounded-lg border border-emerald-200/25 bg-[#0a1c14]/95 p-5 text-[#f8faf8] shadow-2xl space-y-4">
            <div>
              <p className="text-[10px] font-mono tracking-widest text-[#6ee7b7]">SOLO VISUAL · SIN VENTAJAS</p>
              <h1 className="font-display text-3xl font-bold">Vestuario</h1>
            </div>

            <label className="block space-y-1 text-xs">
              <span className="flex justify-between">
                <span>Altura visual</span>
                <span className="font-mono text-[#c8ff2e]">{config.customization.visualHeightCm} cm</span>
              </span>
              <input
                type="range"
                min={168}
                max={195}
                value={config.customization.visualHeightCm}
                onChange={(e) => onChangeConfig({ customization: { ...config.customization, visualHeightCm: Number(e.target.value) } })}
                className="w-full accent-[#c8ff2e]"
              />
            </label>

            <label className="block space-y-1 text-xs">
              <span className="flex justify-between">
                <span>Complexión visual</span>
                <span className="font-mono text-[#c8ff2e]">{Math.round(config.customization.visualBuild * 100)}%</span>
              </span>
              <input
                type="range"
                min={0.88}
                max={1.14}
                step={0.02}
                value={config.customization.visualBuild}
                onChange={(e) => onChangeConfig({ customization: { ...config.customization, visualBuild: Number(e.target.value) } })}
                className="w-full accent-[#c8ff2e]"
              />
            </label>

            <label className="block space-y-1 text-xs">
              <span className="flex justify-between">
                <span>Dorsal</span>
                <span className="font-mono text-[#c8ff2e]">#{config.customization.jerseyNumber}</span>
              </span>
              <input
                type="number"
                min={1}
                max={99}
                value={config.customization.jerseyNumber}
                onChange={(e) =>
                  onChangeConfig({
                    customization: {
                      ...config.customization,
                      jerseyNumber: Math.max(1, Math.min(99, Number(e.target.value) || 1)),
                    },
                  })
                }
                className="w-full rounded-md border border-white/20 bg-[#07140e] px-2.5 py-1.5 font-mono text-sm"
              />
            </label>

            <div className="space-y-1.5 text-xs">
              <span>Peinado</span>
              <div className="grid grid-cols-2 gap-1.5">
                {HAIR_OPTIONS.map((h) => (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => onChangeConfig({ customization: { ...config.customization, hairStyle: h.id } })}
                    className={`rounded-md border px-2.5 py-1.5 text-xs ${
                      config.customization.hairStyle === h.id
                        ? 'border-[#c8ff2e] bg-[#c8ff2e]/15 text-[#c8ff2e]'
                        : 'border-white/15 bg-white/5 text-white/80'
                    }`}
                  >
                    {h.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-1.5 text-xs">
              <span>Equipación</span>
              <div className="grid grid-cols-2 gap-1.5">
                {(Object.keys(KIT_PALETTES) as KitPaletteId[]).map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onChangeConfig({ customization: { ...config.customization, kitPalette: id } })}
                    className={`rounded-md border px-2.5 py-1.5 text-xs text-left ${
                      config.customization.kitPalette === id
                        ? 'border-[#c8ff2e] bg-[#c8ff2e]/15 text-[#c8ff2e]'
                        : 'border-white/15 bg-white/5 text-white/80'
                    }`}
                  >
                    {KIT_PALETTES[id].name}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 text-xs pt-1">
              <div>
                <div className="mb-1.5 text-white/70">Piel</div>
                <div className="flex flex-wrap gap-1">
                  {SKIN_OPTIONS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-label={`Color piel ${c}`}
                      onClick={() => onChangeConfig({ customization: { ...config.customization, skinColor: c } })}
                      className={`h-5 w-5 rounded-sm border ${config.customization.skinColor === c ? 'border-[#c8ff2e] scale-110' : 'border-white/25'}`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
              <div>
                <div className="mb-1.5 text-white/70">Pelo</div>
                <div className="flex flex-wrap gap-1">
                  {HAIR_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-label={`Color pelo ${c}`}
                      onClick={() => onChangeConfig({ customization: { ...config.customization, hairColor: c } })}
                      className={`h-5 w-5 rounded-sm border ${config.customization.hairColor === c ? 'border-[#c8ff2e] scale-110' : 'border-white/25'}`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
              <div>
                <div className="mb-1.5 text-white/70">Botines</div>
                <div className="flex flex-wrap gap-1">
                  {BOOT_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      aria-label={`Color botines ${c}`}
                      onClick={() => onChangeConfig({ customization: { ...config.customization, bootColor: c } })}
                      className={`h-5 w-5 rounded-sm border ${config.customization.bootColor === c ? 'border-[#c8ff2e] scale-110' : 'border-white/25'}`}
                      style={{ backgroundColor: c }}
                    />
                  ))}
                </div>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* SETTINGS + QUALITY PROFILES + LIVE PERFORMANCE DIAGNOSTICS */}
      {screen === 'settings' && (
        <div className="pointer-events-auto flex h-full flex-col overflow-y-auto p-6 sm:p-10 text-[#f8faf8]">
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <button
              type="button"
              onClick={() => onNavigate('menu')}
              className="inline-flex items-center gap-2 rounded-md border border-white/20 bg-[#0a1c14] px-3 py-1.5 text-xs hover:border-[#c8ff2e]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Volver
            </button>
            <h1 className="font-display text-3xl font-bold text-[#c8ff2e]">AJUSTES Y RENDIMIENTO</h1>
            <span className="text-xs font-mono text-white/60">GUARDADO LOCAL</span>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            {/* Quality Profiles */}
            <section className="rounded-lg border border-emerald-200/20 bg-[#0a1c14]/94 p-5 space-y-4">
              <h2 className="font-display text-2xl font-bold">Perfil Gráfico</h2>
              <div className="grid grid-cols-2 gap-2">
                {(['low', 'medium', 'high', 'ultra'] as QualityProfile[]).map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => onChangeConfig({ graphics: { ...QUALITY_PRESETS[p] } })}
                    className={`rounded-md border px-3 py-2 text-xs font-semibold uppercase tracking-wider ${
                      config.graphics.profile === p
                        ? 'border-[#c8ff2e] bg-[#c8ff2e] text-[#07140e]'
                        : 'border-white/20 bg-white/5 text-white/85'
                    }`}
                  >
                    {p === 'low' ? 'Bajo' : p === 'medium' ? 'Medio' : p === 'high' ? 'Alto' : 'Ultra'}
                  </button>
                ))}
              </div>
              <label className="block space-y-1 text-xs">
                <span className="flex justify-between"><span>Densidad de césped 3D</span><span className="font-mono text-[#c8ff2e]">{Math.round(config.graphics.grassDensity * 100)}%</span></span>
                <input type="range" min={0} max={1} step={0.1} value={config.graphics.grassDensity} onChange={(e) => onChangeConfig({ graphics: { ...config.graphics, grassDensity: Number(e.target.value) } })} className="w-full accent-[#c8ff2e]" />
              </label>
              <label className="block space-y-1 text-xs">
                <span className="flex justify-between"><span>Densidad de público</span><span className="font-mono text-[#c8ff2e]">{Math.round(config.graphics.crowdDensity * 100)}%</span></span>
                <input type="range" min={0.2} max={1} step={0.1} value={config.graphics.crowdDensity} onChange={(e) => onChangeConfig({ graphics: { ...config.graphics, crowdDensity: Number(e.target.value) } })} className="w-full accent-[#c8ff2e]" />
              </label>
              <label className="block space-y-1 text-xs">
                <span className="flex justify-between"><span>Volumen general</span><span className="font-mono text-[#c8ff2e]">{Math.round(config.masterVolume * 100)}%</span></span>
                <input type="range" min={0} max={1} step={0.05} value={config.masterVolume} onChange={(e) => onChangeConfig({ masterVolume: Number(e.target.value), muted: false })} className="w-full accent-[#c8ff2e]" />
              </label>
            </section>

            {/* Camera & Sensitivity */}
            <section className="rounded-lg border border-emerald-200/20 bg-[#0a1c14]/94 p-5 space-y-3.5 text-xs">
              <h2 className="font-display text-2xl font-bold">Cámara y Sensibilidad</h2>
              {[
                { label: 'Sensibilidad mouse', val: config.mouseSensitivity, min: 0.4, max: 2.2, step: 0.1, set: (v: number) => onChangeConfig({ mouseSensitivity: v }) },
                { label: 'KickHeightSensitivity', val: config.kickHeightSensitivity, min: 0.4, max: 2.0, step: 0.1, set: (v: number) => onChangeConfig({ kickHeightSensitivity: v }) },
                { label: 'KickCurveSensitivity', val: config.kickCurveSensitivity, min: 0.4, max: 2.0, step: 0.1, set: (v: number) => onChangeConfig({ kickCurveSensitivity: v }) },
                { label: 'FOV 3.ª persona', val: config.fovThirdPerson, min: 50, max: 78, step: 1, set: (v: number) => onChangeConfig({ fovThirdPerson: v }) },
                { label: 'FOV 1.ª persona', val: config.fovFirstPerson, min: 65, max: 95, step: 1, set: (v: number) => onChangeConfig({ fovFirstPerson: v }) },
                { label: 'Distancia cámara 3P (m)', val: config.cameraDistance, min: 3.6, max: 8.2, step: 0.2, set: (v: number) => onChangeConfig({ cameraDistance: v }) },
                { label: 'Altura cámara 3P (m)', val: config.cameraHeight, min: 1.6, max: 3.8, step: 0.1, set: (v: number) => onChangeConfig({ cameraHeight: v }) },
              ].map((s) => (
                <label key={s.label} className="block space-y-1">
                  <span className="flex justify-between"><span>{s.label}</span><span className="font-mono text-[#c8ff2e] tabular-nums">{s.val.toFixed(s.step < 1 ? 1 : 0)}</span></span>
                  <input type="range" min={s.min} max={s.max} step={s.step} value={s.val} onChange={(e) => s.set(Number(e.target.value))} className="w-full accent-[#c8ff2e]" />
                </label>
              ))}
            </section>

            {/* Real-Time Profiling Diagnostics */}
            <section className="rounded-lg border border-emerald-200/20 bg-[#0a1c14]/94 p-5 space-y-3 text-xs font-mono">
              <h2 className="font-display text-2xl font-bold font-sans">Diagnóstico Técnico</h2>
              <div className="space-y-2 border-t border-white/10 pt-3 tabular-nums">
                <div className="flex justify-between"><span className="text-white/60">FPS (web actual)</span><span className="text-[#c8ff2e]">{perf.fps}</span></div>
                <div className="flex justify-between"><span className="text-white/60">Frame time</span><span>{perf.frameMs} ms</span></div>
                <div className="flex justify-between"><span className="text-white/60">Físicas / frame</span><span>{perf.physicsMs} ms</span></div>
                <div className="flex justify-between"><span className="text-white/60">Draw calls</span><span>{perf.drawCalls}</span></div>
                <div className="flex justify-between"><span className="text-white/60">Triángulos</span><span>{perf.triangles.toLocaleString('es-AR')}</span></div>
                <div className="flex justify-between"><span className="text-white/60">Césped instanciado</span><span>{perf.grassInstances}</span></div>
                <div className="flex justify-between"><span className="text-white/60">Público instanciado</span><span>{perf.crowdInstances}</span></div>
                <div className="flex justify-between"><span className="text-white/60">Luces activas</span><span>{perf.activeLights}</span></div>
                <div className="pt-2 border-t border-white/10 text-[10px] text-white/55 break-all">
                  Renderer: {perf.gpuRenderer}
                  {perf.isSoftwareGl ? ' (Software WebGL — usar build nativa Unity para medir 60 FPS en RTX 3060 Ti)' : ''}
                </div>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* PROFILE / STATS / SHOP / SEASON PASS */}
      {(screen === 'profile' || screen === 'stats' || screen === 'shop' || screen === 'pass') && (
        <div className="pointer-events-auto flex h-full flex-col p-6 sm:p-10 text-[#f8faf8]">
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <button
              type="button"
              onClick={() => onNavigate('menu')}
              className="inline-flex items-center gap-2 rounded-md border border-white/20 bg-[#0a1c14] px-3 py-1.5 text-xs hover:border-[#c8ff2e]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Volver
            </button>
            <h1 className="font-display text-3xl font-bold text-[#c8ff2e] uppercase">
              {screen === 'profile' ? 'Perfil' : screen === 'stats' ? 'Estadísticas Locales' : screen === 'shop' ? 'Tienda' : 'Pase de Temporada'}
            </h1>
            <span />
          </div>

          <div className="mt-8 max-w-2xl rounded-lg border border-emerald-200/20 bg-[#0a1c14]/94 p-6 space-y-4">
            {screen === 'profile' && (
              <>
                <div className="font-display text-3xl font-bold">Jugador #{config.customization.jerseyNumber}</div>
                <p className="text-sm text-white/75">
                  Perfil local guardado en este navegador. No existe backend de cuentas online todavía; todas las capacidades físicas son idénticas para todos los jugadores.
                </p>
                <div className="grid grid-cols-2 gap-3 text-xs font-mono pt-2">
                  <div className="rounded-md bg-white/5 p-3">Equipación: {KIT_PALETTES[config.customization.kitPalette].name}</div>
                  <div className="rounded-md bg-white/5 p-3">Altura visual: {config.customization.visualHeightCm} cm</div>
                </div>
              </>
            )}

            {screen === 'stats' && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
                {[
                  { label: 'Partidos', val: stats.matchesPlayed },
                  { label: 'Goles', val: stats.goalsScored },
                  { label: 'Tiros', val: stats.shotsTaken },
                  { label: 'Controles / Pases', val: stats.passesCompleted },
                  { label: 'Faltas', val: stats.foulsCommitted },
                  { label: 'Amarillas', val: stats.yellowCards },
                  { label: 'Rojas', val: stats.redCards },
                ].map((s) => (
                  <div key={s.label} className="rounded-md border border-white/10 bg-white/5 p-3">
                    <div className="font-display text-3xl font-bold text-[#c8ff2e] tabular-nums">{s.val}</div>
                    <div className="text-[11px] text-white/70">{s.label}</div>
                  </div>
                ))}
              </div>
            )}

            {(screen === 'shop' || screen === 'pass') && (
              <div className="space-y-2 text-sm text-white/80">
                <p className="font-semibold text-[#6ee7b7]">Sección reservada — sin compras ni moneda simulada.</p>
                <p>
                  Cuando se integre el backend comercial de Steam, acá aparecerán exclusivamente cosméticos (camisetas, botines, peinados y celebraciones) sin afectar jamás la velocidad, stamina ni hitboxes.
                </p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
