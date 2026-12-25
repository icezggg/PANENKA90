using Panenka90.Animation;
using Panenka90.Ball;
using Panenka90.Core;
using UnityEngine;
using UnityEngine.InputSystem;

namespace Panenka90.Player
{
    /// <summary>
    /// Controlador manual estilo Pro Soccer Online:
    /// WASD movimiento, Shift sprint + stamina, Espacio salto, Ctrl/C barrida,
    /// Click Izq. tiro/conducción cargada, Click Der. pase/control orientado.
    /// Sin auto-aim, sin pases automáticos y sin magnetismo permanente.
    /// </summary>
    [RequireComponent(typeof(CharacterController))]
    public sealed class PanenkaPlayerController : MonoBehaviour
    {
        [Header("Referencias")]
        [SerializeField] private PanenkaPlayerAnimatorBridge animatorBridge;
        [SerializeField] private Transform cameraPivot;

        [Header("Parámetros de Movimiento")]
        [SerializeField] private float walkSpeed = 6.2f;
        [SerializeField] private float sprintSpeed = 9.4f;
        [SerializeField] private float jumpVelocity = 6.6f;
        [SerializeField] private float gravity = -18.5f;
        [SerializeField] private float slideSpeed = 11.8f;
        [SerializeField] private float slideDuration = 0.52f;
        [SerializeField] private float slideCooldown = 0.85f;
        [SerializeField] private float kickRange = 1.75f;

        public PanenkaControlSettings Settings = new PanenkaControlSettings();

        private CharacterController _cc;
        private Vector3 _velocity;
        private float _yaw;
        private float _pitch = -0.08f;
        private float _stamina = 100f;
        private bool _isSliding;
        private float _slideTimer;
        private float _slideCdTimer;
        private Vector3 _slideDir;

        private bool _isCharging;
        private bool _chargeIsPass;
        private float _chargeRatio;
        private float _curveAccum;

        public float Yaw => _yaw;
        public float Pitch => _pitch;
        public float Stamina => _stamina;
        public bool IsCharging => _isCharging;
        public float ChargeRatio => _chargeRatio;
        public bool ChargeIsPass => _chargeIsPass;

        private void Awake()
        {
            _cc = GetComponent<CharacterController>();
            _yaw = transform.eulerAngles.y * Mathf.Deg2Rad;
        }

        private void Update()
        {
            Keyboard kb = Keyboard.current;
            Mouse mouse = Mouse.current;
            if (kb == null) return;

            float dt = Time.deltaTime;
            if (_slideCdTimer > 0f) _slideCdTimer -= dt;

            // Rotación de cámara manual por mouse
            if (mouse != null && Cursor.lockState == CursorLockMode.Locked)
            {
                Vector2 delta = mouse.delta.ReadValue();
                float sens = 0.0024f * Settings.MouseSensitivity;
                _yaw += delta.x * sens;
                _pitch = Mathf.Clamp(_pitch + delta.y * sens, -0.58f, 0.62f);

                if (_isCharging)
                {
                    _curveAccum = Mathf.Clamp(_curveAccum + delta.x * 0.012f, -1f, 1f);
                }
            }
            transform.rotation = Quaternion.Euler(0f, _yaw * Mathf.Rad2Deg, 0f);

            // Lectura de entrada manual WASD
            float fwd = (kb.wKey.isPressed || kb.upArrowKey.isPressed ? 1f : 0f) -
                        (kb.sKey.isPressed || kb.downArrowKey.isPressed ? 1f : 0f);
            float right = (kb.dKey.isPressed || kb.rightArrowKey.isPressed ? 1f : 0f) -
                          (kb.aKey.isPressed || kb.leftArrowKey.isPressed ? 1f : 0f);

            Vector3 wish = (transform.forward * fwd + transform.right * right);
            if (wish.sqrMagnitude > 1f) wish.Normalize();

            // Barrida (Ctrl / C)
            if ((kb.leftCtrlKey.wasPressedThisFrame || kb.cKey.wasPressedThisFrame) &&
                _cc.isGrounded && !_isSliding && _slideCdTimer <= 0f && _stamina >= 18f)
            {
                _isSliding = true;
                _slideTimer = slideDuration;
                _slideCdTimer = slideCooldown;
                _stamina -= 18f;
                _slideDir = wish.sqrMagnitude > 0.01f ? wish : transform.forward;
            }

            if (_isSliding)
            {
                _slideTimer -= dt;
                Vector3 horiz = _slideDir * slideSpeed * Mathf.Clamp01(_slideTimer / slideDuration + 0.25f);
                _velocity.x = horiz.x;
                _velocity.z = horiz.z;
                if (_slideTimer <= 0f) _isSliding = false;
            }
            else
            {
                bool sprinting = (kb.leftShiftKey.isPressed || kb.rightShiftKey.isPressed) && wish.sqrMagnitude > 0.05f && _stamina > 2f;
                float speed = sprinting ? sprintSpeed : walkSpeed;
                _stamina = Mathf.Clamp(_stamina + (sprinting ? -22f : (wish.sqrMagnitude < 0.05f ? 26f : 14f)) * dt, 0f, 100f);
                Vector3 target = wish * speed;
                float blend = 1f - Mathf.Exp(-(_cc.isGrounded ? 11f : 3.5f) * dt);
                _velocity.x = Mathf.Lerp(_velocity.x, target.x, blend);
                _velocity.z = Mathf.Lerp(_velocity.z, target.z, blend);
            }

            if (_cc.isGrounded)
            {
                if (_velocity.y < -1f) _velocity.y = -1f;
                if (kb.spaceKey.wasPressedThisFrame && !_isSliding)
                {
                    _velocity.y = jumpVelocity;
                }
            }
            _velocity.y += gravity * dt;
            _cc.Move(_velocity * dt);

            float horizSpeed = new Vector2(_velocity.x, _velocity.z).magnitude;
            animatorBridge?.PushLocomotion(horizSpeed, _cc.isGrounded, _isSliding);

            HandleKickInput(mouse, dt);
        }

        private void HandleKickInput(Mouse mouse, float dt)
        {
            if (mouse == null) return;

            if (mouse.leftButton.wasPressedThisFrame && !_isCharging)
            {
                _isCharging = true;
                _chargeIsPass = false;
                _chargeRatio = 0.12f;
                _curveAccum = 0f;
            }
            else if (mouse.rightButton.wasPressedThisFrame && !_isCharging)
            {
                _isCharging = true;
                _chargeIsPass = true;
                _chargeRatio = 0.12f;
                _curveAccum = 0f;
            }

            if (_isCharging)
            {
                _chargeRatio = Mathf.Clamp01(_chargeRatio + dt * (_chargeIsPass ? 1.55f : 1.38f));

                bool released = _chargeIsPass ? mouse.rightButton.wasReleasedThisFrame : mouse.leftButton.wasReleasedThisFrame;
                if (released)
                {
                    ExecuteManualKick(_chargeRatio, _chargeIsPass, _curveAccum);
                    _isCharging = false;
                    _chargeRatio = 0f;
                    _curveAccum = 0f;
                }
            }
        }

        private void ExecuteManualKick(float charge, bool isPass, float curveInput)
        {
            PanenkaBallPhysics[] allBalls = FindObjectsByType<PanenkaBallPhysics>(FindObjectsSortMode.None);
            PanenkaBallPhysics closest = null;
            float bestDist = float.MaxValue;
            foreach (PanenkaBallPhysics b in allBalls)
            {
                float d = Vector3.Distance(transform.position + Vector3.up * 0.45f, b.transform.position);
                if (d < bestDist)
                {
                    bestDist = d;
                    closest = b;
                }
            }

            if (closest == null || bestDist > kickRange) return;

            float baseDeg = isPass ? 3f : 6f;
            float liftDeg = Mathf.Clamp(
                baseDeg + (_pitch + 0.12f) * 68f * Settings.KickHeightSensitivity + charge * (isPass ? 8f : 5f),
                0f,
                58f
            );
            float elevRad = liftDeg * Mathf.Deg2Rad;
            float speed = isPass ? Mathf.Lerp(7.5f, 23f, charge) : Mathf.Lerp(11.5f, 33f, charge);

            Vector3 dir = transform.forward * Mathf.Cos(elevRad) + Vector3.up * Mathf.Sin(elevRad);
            Vector3 velocity = dir * speed + new Vector3(_velocity.x, 0f, _velocity.z) * (isPass ? 0.2f : 0.28f);

            float sideSpin = curveInput * (isPass ? 18f : 26f) * Settings.KickCurveSensitivity * (0.45f + 0.55f * charge);
            Vector3 spin = Vector3.up * sideSpin + transform.right * (isPass ? 6f * charge : 2.5f * charge);

            closest.ApplyManualImpulse(velocity, spin);
            animatorBridge?.TriggerKick();
        }
    }
}
