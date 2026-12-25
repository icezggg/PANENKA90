using Panenka90.Core;
using UnityEngine;

namespace Panenka90.Animation
{
    /// <summary>
    /// Puente desacoplado entre el movimiento físico del futbolista y el Animator / rig.
    /// No modifica la posición física del personaje.
    /// </summary>
    public sealed class PanenkaPlayerAnimatorBridge : MonoBehaviour
    {
        [SerializeField] private Animator targetAnimator;
        [SerializeField] private Transform visualRoot;

        private static readonly int SpeedParam = Animator.StringToHash("Speed");
        private static readonly int GroundedParam = Animator.StringToHash("Grounded");
        private static readonly int SlidingParam = Animator.StringToHash("Sliding");
        private static readonly int KickTrigger = Animator.StringToHash("Kick");

        public void PushLocomotion(float horizontalSpeed, bool isGrounded, bool isSliding)
        {
            if (targetAnimator != null && targetAnimator.runtimeAnimatorController != null)
            {
                targetAnimator.SetFloat(SpeedParam, horizontalSpeed);
                targetAnimator.SetBool(GroundedParam, isGrounded);
                targetAnimator.SetBool(SlidingParam, isSliding);
            }

            if (visualRoot != null)
            {
                // Inclinación visual mínima para sustituto temporal cuando aún no hay Animator Controller PSO.
                float targetPitch = isSliding ? -58f : Mathf.Clamp(horizontalSpeed * 1.15f, 0f, 12f);
                Quaternion desired = Quaternion.Euler(targetPitch, 0f, 0f);
                visualRoot.localRotation = Quaternion.Slerp(visualRoot.localRotation, desired, Time.deltaTime * 10f);
            }
        }

        public void TriggerKick()
        {
            if (targetAnimator != null && targetAnimator.runtimeAnimatorController != null)
            {
                targetAnimator.SetTrigger(KickTrigger);
            }
        }
    }
}
