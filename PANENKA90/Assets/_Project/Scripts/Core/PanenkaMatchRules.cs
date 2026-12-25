using UnityEngine;

namespace Panenka90.Core
{
    public enum PanenkaQualityProfile
    {
        Low = 0,
        Medium = 1,
        High = 2,
        Ultra = 3
    }

    public enum PanenkaMouseActionType
    {
        None = 0,
        Shot = 1,           // LMB - Rojo (#FF6475)
        OrientedControl = 2,// RMB - Azul (#65CDE2)
        Lift = 3            // MMB / F - Naranja (#E9B95A)
    }

    public enum PanenkaMatchState
    {
        Kickoff = 0,
        Playing = 1,
        Goal = 2,
        ThrowIn = 3,
        Corner = 4,
        GoalKick = 5,
        Foul = 6,
        FreeKick = 7,
        Penalty = 8,
        FullTime = 9
    }

    public enum PanenkaCardType
    {
        None = 0,
        Yellow = 1,
        Red = 2
    }

    /// <summary>
    /// Hitbox competitiva estandarizada e invariante.
    /// La personalización visual (altura, contextura, peinado) no modifica estas dimensiones.
    /// </summary>
    public static class PanenkaCompetitiveHitbox
    {
        public const float CapsuleRadius = 0.36f;
        public const float CapsuleHeight = 1.80f;
        public const float GroundAcceleration = 18.8f; // ~0.5 s hasta velocidad máxima
        public const float BaseMoveSpeed = 6.9f;
        public const float SprintMoveSpeed = 9.4f;
        public const float LiftApexHeightMeters = 2.0f; // Elevación objetivo para jugador de 1.80 m
    }

    [System.Serializable]
    public sealed class PanenkaMatchRulesConfig
    {
        public int HalfDurationSeconds = 180;
        public bool OffsideEnabled = false;
        public bool CardsEnabled = true;
        public bool FriendlyCollisionsEnabled = true;
        public PanenkaQualityProfile QualityProfile = PanenkaQualityProfile.High;
    }
}
