using Panenka90.Player;
using UnityEngine;
using UnityEngine.InputSystem;

namespace Panenka90.Presentation
{
    /// <summary>
    /// Cámara competitiva en 1.ª y 3.ª persona (tecla V) con prevención de clipping y transición suave.
    /// </summary>
    [RequireComponent(typeof(Camera))]
    public sealed class PanenkaPlayerCamera : MonoBehaviour
    {
        [SerializeField] private PanenkaPlayerController player;
        [SerializeField] private LayerMask collisionMask = ~0;

        private Camera _cam;
        private bool _firstPerson;
        private float _currentDist = 5.2f;

        public bool IsFirstPerson => _firstPerson;

        private void Awake()
        {
            _cam = GetComponent<Camera>();
            Cursor.lockState = CursorLockMode.Locked;
            Cursor.visible = false;
        }

        private void LateUpdate()
        {
            if (player == null) return;

            Keyboard kb = Keyboard.current;
            if (kb != null)
            {
                if (kb.vKey.wasPressedThisFrame) _firstPerson = !_firstPerson;
                if (kb.escapeKey.wasPressedThisFrame)
                {
                    bool locked = Cursor.lockState == CursorLockMode.Locked;
                    Cursor.lockState = locked ? CursorLockMode.None : CursorLockMode.Locked;
                    Cursor.visible = locked;
                }
            }

            if (_firstPerson)
            {
                Vector3 eye = player.transform.position + Vector3.up * 1.66f;
                transform.position = eye;
                transform.rotation = Quaternion.Euler(-player.Pitch * Mathf.Rad2Deg, player.Yaw * Mathf.Rad2Deg, 0f);
                _cam.fieldOfView = Mathf.Lerp(_cam.fieldOfView, player.Settings.FirstPersonFov, Time.deltaTime * 8f);
            }
            else
            {
                Vector3 anchor = player.transform.position + Vector3.up * 1.55f;
                Vector3 back = -player.transform.forward;
                float desired = player.Settings.ThirdPersonDistance;

                if (Physics.SphereCast(anchor, 0.25f, back, out RaycastHit hit, desired, collisionMask, QueryTriggerInteraction.Ignore))
                {
                    desired = Mathf.Max(1.6f, hit.distance - 0.25f);
                }

                _currentDist = Mathf.Lerp(_currentDist, desired, Time.deltaTime * 10f);
                Vector3 offset = back * _currentDist + Vector3.up * Mathf.Clamp(0.45f - player.Pitch * 2.2f, 0.1f, 3.0f);
                transform.position = Vector3.Lerp(transform.position, anchor + offset, Time.deltaTime * 12f);
                transform.LookAt(player.transform.position + player.transform.forward * 6.5f + Vector3.up * (1.2f + Mathf.Sin(player.Pitch) * 4.5f));
                _cam.fieldOfView = Mathf.Lerp(_cam.fieldOfView, player.Settings.ThirdPersonFov, Time.deltaTime * 6f);
            }
        }
    }
}
