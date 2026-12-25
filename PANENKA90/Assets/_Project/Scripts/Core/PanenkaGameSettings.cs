using UnityEngine;

namespace Panenka90.Core
{
    /// <summary>
    /// Configuración compartida y constantes reglamentarias para PANENKA 90.
    /// Filosofía manual inspirada en Pro Soccer Online: sin auto-aim ni magnetismo.
    /// </summary>
    public static class PanenkaPitchConstants
    {
        public const float HalfLength = 34f;
        public const float HalfWidth = 22f;
        public const float GoalHalfWidth = 3.66f;
        public const float GoalHeight = 2.44f;
        public const float GoalDepth = 2.4f;
        public const float BallRadius = 0.115f;
    }

    [System.Serializable]
    public sealed class PanenkaControlSettings
    {
        [Range(0.2f, 3.0f)] public float MouseSensitivity = 1.0f;
        [Range(0.3f, 2.5f)] public float KickHeightSensitivity = 1.0f;
        [Range(0.3f, 2.5f)] public float KickCurveSensitivity = 1.0f;
        [Range(3.0f, 9.0f)] public float ThirdPersonDistance = 5.2f;
        [Range(45f, 90f)] public float ThirdPersonFov = 62f;
        [Range(60f, 100f)] public float FirstPersonFov = 78f;
    }
}
