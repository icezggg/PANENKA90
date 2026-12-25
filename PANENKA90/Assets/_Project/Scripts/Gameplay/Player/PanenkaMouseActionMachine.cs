using Panenka90.Core;
using UnityEngine;

namespace Panenka90.Player
{
    /// <summary>
    /// Máquina de estados exclusiva para las 3 acciones de mouse estilo PSO (V2):
    /// - Clic Izquierdo (Rojo #FF6475): Tiro / potencia + efecto
    /// - Clic Derecho (Azul #65CDE2): Control orientado manual (4 direcciones)
    /// - Rueda / Tecla F (Naranja #E9B95A): Elevar balón (~2.0 m de altura máxima)
    /// Impide cargas simultáneas y cancela cualquier acción previa al activar otra.
    /// </summary>
    public sealed class PanenkaMouseActionMachine : MonoBehaviour
    {
        [SerializeField] private float maxChargeSeconds = 0.85f;
        [SerializeField] private float minHoldThreshold = 0.08f;

        public PanenkaMouseActionType ActiveAction { get; private set; } = PanenkaMouseActionType.None;
        public PanenkaMouseActionType LastCompletedAction { get; private set; } = PanenkaMouseActionType.None;
        public float Charge01 { get; private set; }
        public string StatusLabel { get; private set; } = "LISTO";

        private float _chargeTimer;

        public void BeginAction(PanenkaMouseActionType action)
        {
            if (action == PanenkaMouseActionType.None) return;

            if (ActiveAction != PanenkaMouseActionType.None && ActiveAction != action)
            {
                CancelActiveAction("CANCELADO");
            }

            ActiveAction = action;
            _chargeTimer = 0f;
            Charge01 = 0f;
            StatusLabel = action switch
            {
                PanenkaMouseActionType.Shot => "TIRO",
                PanenkaMouseActionType.OrientedControl => "CONTROL ORIENTADO",
                PanenkaMouseActionType.Lift => "ELEVAR",
                _ => "LISTO"
            };
        }

        public void TickCharge(float deltaTime)
        {
            if (ActiveAction == PanenkaMouseActionType.None) return;
            _chargeTimer = Mathf.Min(maxChargeSeconds, _chargeTimer + Mathf.Max(0f, deltaTime));
            Charge01 = Mathf.Clamp01(_chargeTimer / Mathf.Max(0.1f, maxChargeSeconds));
        }

        public bool ReleaseAction(PanenkaMouseActionType action, out float releasedCharge01, out bool isTap)
        {
            releasedCharge01 = 0f;
            isTap = false;

            if (ActiveAction != action || action == PanenkaMouseActionType.None)
            {
                return false;
            }

            releasedCharge01 = Charge01;
            isTap = _chargeTimer < minHoldThreshold;
            LastCompletedAction = action;
            ActiveAction = PanenkaMouseActionType.None;
            Charge01 = 0f;
            _chargeTimer = 0f;
            StatusLabel = "EJECUTADO";
            return true;
        }

        public void CancelActiveAction(string reason = "CANCELADO")
        {
            if (ActiveAction == PanenkaMouseActionType.None) return;
            ActiveAction = PanenkaMouseActionType.None;
            Charge01 = 0f;
            _chargeTimer = 0f;
            StatusLabel = reason;
        }
    }
}
