using Panenka90.Ball;
using UnityEngine;

namespace Panenka90.Match
{
    /// <summary>
    /// Detector físico de gol en cada portería. Solo valida cruces dentro del arco.
    /// </summary>
    [RequireComponent(typeof(BoxCollider))]
    public sealed class PanenkaGoalTrigger : MonoBehaviour
    {
        public enum GoalSide { North, South }
        [SerializeField] private GoalSide side;
        [SerializeField] private PanenkaMatchManager matchManager;

        private float _cooldown;

        private void Awake()
        {
            GetComponent<BoxCollider>().isTrigger = true;
        }

        private void Update()
        {
            if (_cooldown > 0f) _cooldown -= Time.deltaTime;
        }

        private void OnTriggerEnter(Collider other)
        {
            if (_cooldown > 0f) return;
            PanenkaBallPhysics ball = other.GetComponent<PanenkaBallPhysics>();
            if (ball == null) return;

            _cooldown = 3.0f;
            if (matchManager != null)
            {
                matchManager.RegisterGoal(side == GoalSide.North, ball);
            }
        }
    }
}
