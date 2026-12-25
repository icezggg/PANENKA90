using Panenka90.Ball;
using Panenka90.Player;
using UnityEngine;
using UnityEngine.InputSystem;

namespace Panenka90.Match
{
    /// <summary>
    /// Gestor de estado de partido: marcador, cronómetro, reinicio de balón (R) y balón extra (B).
    /// </summary>
    public sealed class PanenkaMatchManager : MonoBehaviour
    {
        [SerializeField] private PanenkaPlayerController player;
        [SerializeField] private PanenkaBallPhysics primaryBall;
        [SerializeField] private GameObject ballPrefab;

        public int HomeScore { get; private set; }
        public int AwayScore { get; private set; }
        public float MatchSeconds { get; private set; }
        public string LastGoalBanner { get; private set; } = string.Empty;

        private float _bannerTimer;
        private int _extraBalls;

        private void Update()
        {
            MatchSeconds += Time.deltaTime;
            if (_bannerTimer > 0f)
            {
                _bannerTimer -= Time.deltaTime;
                if (_bannerTimer <= 0f) LastGoalBanner = string.Empty;
            }

            Keyboard kb = Keyboard.current;
            if (kb == null || player == null) return;

            if (kb.rKey.wasPressedThisFrame && primaryBall != null)
            {
                primaryBall.ResetAt(player.transform.position + player.transform.forward * 1.45f + Vector3.up * 0.14f);
            }
            if (kb.bKey.wasPressedThisFrame && ballPrefab != null && _extraBalls < 4)
            {
                Vector3 spawnPos = player.transform.position + player.transform.forward * 1.8f + Vector3.up * 0.35f;
                Instantiate(ballPrefab, spawnPos, Quaternion.identity);
                _extraBalls++;
            }
        }

        public void RegisterGoal(bool northGoal, PanenkaBallPhysics ball)
        {
            if (northGoal) HomeScore++;
            else AwayScore++;

            float dist = Vector3.Distance(ball.LastKickOrigin, ball.transform.position);
            LastGoalBanner = $"¡GOL! {Mathf.RoundToInt(ball.LastKickSpeedKmh)} km/h · {Mathf.RoundToInt(ball.LastKickSpinRpm)} RPM · {dist:F1} m";
            _bannerTimer = 3.2f;
        }
    }
}
