import { Volume2, VolumeX, Pause, RotateCcw } from 'lucide-react';
import {
  ACTION_COLORS,
  ACTION_LABELS,
  MODE_LABELS,
  type GameConfig,
  type HudSnapshot,
  type MatchState,
} from '../game/types';

interface GameHudOverlayProps {
  hud: HudSnapshot;
  config: GameConfig;
  onResume: () => void;
  onPause: () => void;
  onOpenSettings: () => void;
  onResetBall: () => void;
  onSpawnBall: () => void;
  onResetMatch: () => void;
  onReturnMenu: () => void;
  onTogglePerspective: () => void;
  onToggleMute: () => void;
  onOpenUnityDrawer: () => void;
}

function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

const MATCH_STATE_LABEL: Record<MatchState, string> = {
  prep: 'PREPARACIÓN',
  kickoff: 'SAQUE INICIAL',
  playing: 'EN JUEGO',
  ball_out: 'BALÓN FUERA',
  foul: 'FALTA',
  free_kick: 'TIRO LIBRE',
  penalty: 'PENAL',
  corner: 'CORNER',
  goal_kick: 'SAQUE ARCO',
  throw_in: 'LATERAL',
  goal: '¡GOL!',
  reset: 'REINICIO',
  full_time: 'FINAL',
};

const CONTROL_DIR_LABEL = {
  forward: '↑ ADEL.',
  back: '↓ TACO',
  left: '← IZQ.',
  right: '→ DER.',
} as const;

export function GameHudOverlay({
  hud,
  config,
  onResume,
  onPause,
  onOpenSettings,
  onResetBall,
  onSpawnBall,
  onResetMatch,
  onReturnMenu,
  onTogglePerspective,
  onToggleMute,
  onOpenUnityDrawer,
}: GameHudOverlayProps) {
  const activeColor = hud.chargeAction
    ? ACTION_COLORS[hud.chargeAction]
    : hud.lastActionColor
      ? ACTION_COLORS[hud.lastActionColor]
      : '#64748b';
  const fillPct = hud.chargeAction ? Math.round(hud.chargeRatio * 100) : 0;
  const isTraining = hud.mode.startsWith('training');

  return (
    <div className="pointer-events-none fixed inset-0 z-20 select-none">
      {/* PLAYING HUD */}
      {hud.screen === 'playing' && (
        <>
          {/* TOP-LEFT Broadcast Scoreboard (crest, names, score, timer, match state) */}
          <div className="fixed top-4 left-4 flex flex-col gap-1.5">
            <div className="flex items-center overflow-hidden rounded-md border border-emerald-200/20 bg-[#07140e]/92 shadow-[0_6px_20px_rgba(0,0,0,0.48)]">
              <div className="flex items-center gap-2 px-3 py-1.5 border-r border-white/10">
                <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0" aria-hidden="true">
                  <path d="M12 2L4 5v6c0 5 3.4 9.7 8 11 4.6-1.3 8-6 8-11V5l-8-3z" fill="#0d442b" stroke="#c8ff2e" strokeWidth="1.8" />
                  <text x="12" y="15.5" textAnchor="middle" fill="#f8faf8" fontSize="9" fontWeight="700">90</text>
                </svg>
                <span className="text-[11px] font-bold tracking-wider text-[#c8ff2e]">P90</span>
                <span className="font-display text-2xl font-bold leading-none text-[#f8faf8] tabular-nums">{hud.homeScore}</span>
                <span className="text-xs text-white/35">-</span>
                <span className="font-display text-2xl font-bold leading-none text-[#f8faf8] tabular-nums">{hud.awayScore}</span>
                <span className="text-[11px] font-bold tracking-wider text-[#6ee7b7]">VIS</span>
              </div>
              <div className="px-2.5 py-1.5 font-mono text-xs font-medium text-[#f8faf8] tabular-nums border-r border-white/10">
                {formatClock(hud.matchSeconds)}
              </div>
              <div className="px-2.5 py-1.5 text-[10px] font-semibold tracking-wider text-emerald-100/90 whitespace-nowrap">
                {isTraining ? MODE_LABELS[hud.mode].toUpperCase() : MATCH_STATE_LABEL[hud.matchState]}
              </div>
            </div>

            {hud.playerYellows > 0 && (
              <div className="inline-flex w-fit items-center gap-1.5 rounded-sm border border-yellow-400/40 bg-[#07140e]/90 px-2 py-0.5 text-[10px] font-semibold text-yellow-300">
                <span className={`inline-block h-2.5 w-2 rounded-[1px] ${hud.playerSentOff ? 'bg-red-500' : 'bg-yellow-400'}`} />
                {hud.playerSentOff ? 'EXPULSADO (ROJA)' : `AMARILLA (${hud.playerYellows})`}
              </div>
            )}
          </div>

          {/* TOP-RIGHT Compact Controls & Camera Label */}
          <div className="pointer-events-auto fixed top-4 right-4 flex items-center gap-1.5">
            <span className="mr-1 rounded-sm border border-white/15 bg-[#07140e]/85 px-2 py-1 text-[10px] font-medium tracking-wider text-emerald-100/90">
              {hud.perspective === 'third' ? '3.ª PERSONA' : '1.ª PERSONA'}
            </span>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => { e.currentTarget.blur(); onToggleMute(); }}
              aria-label={config.muted ? 'Activar sonido' : 'Silenciar sonido'}
              className="flex h-8 w-8 items-center justify-center rounded-md border border-white/15 bg-[#07140e]/88 text-[#f8faf8] hover:border-[#c8ff2e]/60"
            >
              {config.muted ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => { e.currentTarget.blur(); onResetBall(); }}
              aria-label="Reiniciar balón"
              title="Balón al pie (R)"
              className="flex h-8 w-8 items-center justify-center rounded-md border border-white/15 bg-[#07140e]/88 text-[#f8faf8] hover:border-[#c8ff2e]/60"
            >
              <RotateCcw className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => { e.currentTarget.blur(); onPause(); }}
              aria-label="Pausar partido"
              className="flex h-8 w-8 items-center justify-center rounded-md border border-white/15 bg-[#07140e]/88 text-[#f8faf8] hover:border-[#c8ff2e]/60"
            >
              <Pause className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Center minimal crosshair */}
          <div className="fixed left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2">
            <svg width="24" height="24" viewBox="0 0 24 24" className="opacity-80">
              <circle
                cx="12"
                cy="12"
                r="2.8"
                fill="none"
                stroke={hud.chargeAction ? ACTION_COLORS[hud.chargeAction] : '#f8faf8'}
                strokeWidth="1.5"
              />
              <line x1="12" y1="1.5" x2="12" y2="6.5" stroke="#f8faf8" strokeWidth="1.2" opacity="0.65" />
              <line x1="12" y1="17.5" x2="12" y2="22.5" stroke="#f8faf8" strokeWidth="1.2" opacity="0.65" />
              <line x1="1.5" y1="12" x2="6.5" y2="12" stroke="#f8faf8" strokeWidth="1.2" opacity="0.65" />
              <line x1="17.5" y1="12" x2="22.5" y2="12" stroke="#f8faf8" strokeWidth="1.2" opacity="0.65" />
            </svg>
          </div>

          {/* Goal broadcast celebration banner */}
          {hud.lastGoal && (
            <div className="fixed top-20 left-1/2 -translate-x-1/2 rounded-md border border-[#c8ff2e]/70 bg-[#07140e]/95 px-8 py-3 text-center shadow-[0_12px_36px_rgba(0,0,0,0.58)]">
              <div className="font-display text-4xl font-bold tracking-widest text-[#c8ff2e] leading-none">
                ¡GOL DE {hud.lastGoal.scoringTeam === 'home' ? 'PANENKA 90' : 'VISITANTE'}!
              </div>
              <div className="mt-1.5 flex items-center justify-center gap-4 text-xs font-mono text-[#f8faf8] tabular-nums">
                <span>{Math.round(hud.lastGoal.speedKmh)} km/h</span>
                <span aria-hidden="true">·</span>
                <span>{Math.round(hud.lastGoal.spinRpm)} RPM</span>
                <span aria-hidden="true">·</span>
                <span>{hud.lastGoal.distanceM.toFixed(1)} m</span>
              </div>
            </div>
          )}

          {/* Foul & Card notification */}
          {hud.lastFoul && !hud.lastGoal && (
            <div className="fixed top-20 left-1/2 -translate-x-1/2 rounded-md border border-yellow-400/60 bg-[#07140e]/95 px-6 py-2.5 text-center shadow-2xl">
              <div className="flex items-center justify-center gap-2 font-display text-2xl font-bold tracking-wider text-yellow-300">
                {hud.lastFoul.card !== 'none' && (
                  <span
                    className={`inline-block h-5 w-3.5 rounded-[2px] ${
                      hud.lastFoul.card === 'yellow' ? 'bg-yellow-400' : 'bg-red-500'
                    }`}
                  />
                )}
                {hud.lastFoul.isPenalty ? 'PENAL' : 'FALTA'}
                {hud.lastFoul.card === 'second_yellow' ? ' · DOBLE AMARILLA / ROJA' : hud.lastFoul.card === 'red' ? ' · ROJA DIRECTA' : hud.lastFoul.card === 'yellow' ? ' · AMARILLA' : ''}
              </div>
            </div>
          )}

          {/* Restart notice (Saque inicial, Lateral, Corner, Saque de arco) */}
          {hud.restartNotice && !hud.lastGoal && !hud.lastFoul && (
            <div className="fixed top-16 left-1/2 -translate-x-1/2 rounded-md border border-emerald-200/25 bg-[#07140e]/90 px-4 py-1 text-xs font-semibold tracking-widest text-[#f8faf8]">
              {hud.restartNotice}
            </div>
          )}

          {/* Full-Time panel */}
          {hud.matchState === 'full_time' && (
            <div className="pointer-events-auto fixed inset-0 flex items-center justify-center bg-black/55 p-4">
              <div className="w-full max-w-sm rounded-lg border border-[#c8ff2e]/40 bg-[#0a1c14] p-6 text-center text-[#f8faf8] shadow-2xl space-y-4">
                <p className="text-[11px] font-semibold tracking-widest text-[#6ee7b7]">FINAL DEL PARTIDO</p>
                <div className="font-display text-5xl font-bold tabular-nums">
                  {hud.homeScore} — {hud.awayScore}
                </div>
                <div className="flex flex-col gap-2 pt-2">
                  <button
                    type="button"
                    onClick={onResetMatch}
                    className="rounded-md bg-[#c8ff2e] px-4 py-2.5 font-display text-lg font-bold text-[#07140e] hover:bg-[#d8ff66]"
                  >
                    JUGAR REVANCHA
                  </button>
                  <button
                    type="button"
                    onClick={onReturnMenu}
                    className="rounded-md border border-white/20 px-4 py-2 text-sm hover:bg-white/10"
                  >
                    Volver al menú principal
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* BOTTOM-LEFT Always-Visible Vertical 3-Action Charge Bar */}
          <div className="fixed bottom-4 left-4 flex items-end gap-2.5 rounded-md border border-white/15 bg-[#07140e]/90 p-2.5 shadow-[0_6px_18px_rgba(0,0,0,0.45)]">
            <div className="relative h-28 w-4 overflow-hidden rounded-xs bg-white/10 border border-white/15">
              <div
                className="absolute bottom-0 left-0 right-0 transition-[height] duration-75"
                style={{
                  height: `${fillPct}%`,
                  backgroundColor: activeColor,
                }}
              />
            </div>
            <div className="flex h-28 flex-col justify-between text-[10px] font-mono tabular-nums min-w-[92px]">
              <div>
                <div className="font-semibold tracking-wider text-[#f8faf8]">
                  {hud.chargeAction
                    ? ACTION_LABELS[hud.chargeAction]
                    : hud.chargeFeedback === 'cancelled'
                      ? 'CANCELADO'
                      : hud.chargeFeedback === 'executed'
                        ? 'EJECUTADO'
                        : 'LISTO'}
                </div>
                <div className="mt-0.5 text-white/75">
                  {hud.chargeAction === 'control'
                    ? CONTROL_DIR_LABEL[hud.controlDir]
                    : `${fillPct}% · ${hud.elevationDeg}°`}
                </div>
              </div>

              {/* Permanent 3-action legend (Red / Blue / Orange) */}
              <div className="space-y-1 border-t border-white/10 pt-1.5 text-[9.5px]">
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-[2px]" style={{ backgroundColor: ACTION_COLORS.shot }} />
                  <span className="text-white/85">LMB · Tiro</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-[2px]" style={{ backgroundColor: ACTION_COLORS.control }} />
                  <span className="text-white/85">RMB · Control</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-[2px]" style={{ backgroundColor: ACTION_COLORS.lift }} />
                  <span className="text-white/85">MMB/F · Elevar</span>
                </div>
              </div>
            </div>
          </div>

          {/* BOTTOM-CENTER Horizontal Yellow Stamina Bar */}
          <div className="fixed bottom-4 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1">
            <div className="flex w-60 items-center justify-between text-[10px] font-mono font-semibold text-yellow-200/95 drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] tabular-nums">
              <span>RESISTENCIA</span>
              <span>{hud.stamina}%</span>
            </div>
            <div className="h-2.5 w-60 overflow-hidden rounded-sm border border-yellow-200/25 bg-[#07140e]/90">
              <div
                className="h-full transition-[width] duration-100"
                style={{
                  width: `${hud.stamina}%`,
                  backgroundColor: hud.stamina > 25 ? '#facc15' : '#ef4444',
                }}
              />
            </div>
          </div>

          {/* BOTTOM-RIGHT Compact Quick Actions & Shot Telemetry */}
          <div className="fixed bottom-4 right-4 flex flex-col items-end gap-1.5">
            <div className="pointer-events-auto flex items-center gap-1.5">
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => { e.currentTarget.blur(); onTogglePerspective(); }}
                className="rounded-md border border-white/15 bg-[#07140e]/88 px-2.5 py-1.5 text-[11px] font-medium text-[#f8faf8] hover:border-[#c8ff2e]/60"
              >
                Cámara [V]
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => { e.currentTarget.blur(); onSpawnBall(); }}
                className="rounded-md border border-white/15 bg-[#07140e]/88 px-2.5 py-1.5 text-[11px] font-medium text-[#f8faf8] hover:border-[#c8ff2e]/60"
              >
                + Balón [B] ({hud.ballCount}/5)
              </button>
            </div>
            <p className="rounded-sm border border-white/10 bg-[#07140e]/85 px-2.5 py-1 text-[10px] font-mono text-[#f8faf8]/92 tabular-nums">
              {hud.lastKickSpeedKmh > 0 ? `Último golpe: ${Math.round(hud.lastKickSpeedKmh)} km/h · ` : ''}
              WASD · Shift · Espacio · Ctrl/C Barrida
            </p>
          </div>
        </>
      )}

      {/* PAUSE MODAL */}
      {hud.screen === 'paused' && (
        <div className="pointer-events-auto fixed inset-0 flex items-center justify-center bg-black/55 p-4">
          <div className="w-full max-w-sm rounded-lg border border-emerald-200/25 bg-[#0a1c14] p-6 text-[#f8faf8] shadow-2xl space-y-5">
            <div className="text-center">
              <p className="text-[11px] tracking-widest text-[#6ee7b7]">PARTIDO PAUSADO</p>
              <h2 className="mt-1 font-display text-4xl font-bold tracking-wide">PANENKA 90</h2>
              <div className="mt-2 font-mono text-sm text-white/80 tabular-nums">
                {hud.homeScore} — {hud.awayScore} · {formatClock(hud.matchSeconds)}
              </div>
            </div>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={onResume}
                className="rounded-md bg-[#c8ff2e] px-4 py-2.5 font-display text-lg font-bold text-[#07140e] hover:bg-[#d8ff66]"
              >
                REANUDAR
              </button>
              <button
                type="button"
                onClick={() => { onResetMatch(); onResume(); }}
                className="rounded-md border border-white/20 bg-white/5 px-4 py-2 text-sm font-medium hover:bg-white/10"
              >
                Reiniciar sesión / partido
              </button>
              <button
                type="button"
                onClick={onOpenSettings}
                className="rounded-md border border-white/20 bg-white/5 px-4 py-2 text-sm font-medium hover:bg-white/10"
              >
                Ajustes y gráficos
              </button>
              <button
                type="button"
                onClick={onOpenUnityDrawer}
                className="rounded-md border border-[#6ee7b7]/35 bg-[#6ee7b7]/10 px-4 py-2 text-sm font-medium text-[#6ee7b7] hover:bg-[#6ee7b7]/20"
              >
                Proyecto Unity y Docs
              </button>
              <button
                type="button"
                onClick={onReturnMenu}
                className="rounded-md px-4 py-2 text-xs text-white/70 hover:text-white"
              >
                Volver al menú principal
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
