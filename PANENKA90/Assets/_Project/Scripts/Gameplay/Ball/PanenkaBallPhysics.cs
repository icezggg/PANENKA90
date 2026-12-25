using UnityEngine;

namespace Panenka90.Ball
{
    /// <summary>
    /// Física real del balón basada en Rigidbody: gravedad, arrastre, fricción y efecto Magnus (omega x v).
    /// Nunca mueve el balón con Transform para simular golpes.
    /// </summary>
    [RequireComponent(typeof(Rigidbody), typeof(SphereCollider))]
    public sealed class PanenkaBallPhysics : MonoBehaviour
    {
        [Header("Efecto Magnus y Resistencia")]
        [SerializeField] private float magnusCoefficient = 0.032f;
        [SerializeField] private float airDragFactor = 0.16f;
        [SerializeField] private float spinDecayRate = 0.42f;

        private Rigidbody _rb;
        private Vector3 _extraSpin;
        private float _lastKickSpeedKmh;
        private float _lastKickSpinRpm;
        private Vector3 _lastKickOrigin;

        public Rigidbody Body => _rb;
        public float LastKickSpeedKmh => _lastKickSpeedKmh;
        public float LastKickSpinRpm => _lastKickSpinRpm;
        public Vector3 LastKickOrigin => _lastKickOrigin;

        private void Awake()
        {
            _rb = GetComponent<Rigidbody>();
            _rb.mass = 0.43f; // Balón reglamentario talla 5 (~430 g)
            _rb.linearDamping = airDragFactor;
            _rb.angularDamping = 0.25f;
            _rb.interpolation = RigidbodyInterpolation.Interpolate;
            _rb.collisionDetectionMode = CollisionDetectionMode.ContinuousDynamic;
        }

        private void FixedUpdate()
        {
            if (_rb.isKinematic) return;

            Vector3 velocity = _rb.linearVelocity;
            if (velocity.sqrMagnitude > 0.04f && _extraSpin.sqrMagnitude > 0.01f)
            {
                // Fuerza Magnus: F = k * (omega x v)
                Vector3 magnusForce = Vector3.Cross(_extraSpin, velocity) * magnusCoefficient;
                _rb.AddForce(magnusForce, ForceMode.Force);
            }

            _extraSpin *= Mathf.Exp(-spinDecayRate * Time.fixedDeltaTime);
        }

        public void ApplyManualImpulse(Vector3 impulseVelocity, Vector3 spinRadPerSec)
        {
            _rb.linearVelocity = impulseVelocity;
            _rb.angularVelocity = spinRadPerSec;
            _extraSpin = spinRadPerSec;

            _lastKickSpeedKmh = impulseVelocity.magnitude * 3.6f;
            _lastKickSpinRpm = Mathf.Abs(spinRadPerSec.y) * 60f / (Mathf.PI * 2f);
            _lastKickOrigin = transform.position;
        }

        public void ResetAt(Vector3 position)
        {
            transform.position = position;
            _rb.linearVelocity = Vector3.zero;
            _rb.angularVelocity = Vector3.zero;
            _extraSpin = Vector3.zero;
        }
    }
}
