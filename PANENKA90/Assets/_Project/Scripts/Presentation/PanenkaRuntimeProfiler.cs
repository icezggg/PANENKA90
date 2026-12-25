using UnityEngine;
using UnityEngine.InputSystem;
using UnityEngine.Profiling;

namespace Panenka90.Presentation
{
    /// <summary>
    /// Diagnóstico ligero en tiempo real (tecla F3) para validar 60 FPS en hardware real
    /// (ej. Ryzen 5 5600G + RTX 3060 Ti). Sin dependencias externas ni overhead cuando está oculto.
    /// </summary>
    public sealed class PanenkaRuntimeProfiler : MonoBehaviour
    {
        [SerializeField] private bool visibleOnStart = false;

        private bool _visible;
        private float _smoothedDelta = 1f / 60f;
        private GUIStyle _panelStyle;

        private void Awake()
        {
            _visible = visibleOnStart;
        }

        private void Update()
        {
            if (Keyboard.current != null && Keyboard.current.f3Key.wasPressedThisFrame)
            {
                _visible = !_visible;
            }

            _smoothedDelta = Mathf.Lerp(_smoothedDelta, Time.unscaledDeltaTime, 0.1f);
        }

        private void OnGUI()
        {
            if (!_visible) return;

            if (_panelStyle == null)
            {
                _panelStyle = new GUIStyle(GUI.skin.box)
                {
                    fontSize = 13,
                    alignment = TextAnchor.UpperLeft,
                    normal = { textColor = new Color(0.97f, 0.98f, 0.97f) }
                };
            }

            float frameMs = _smoothedDelta * 1000f;
            float fps = frameMs > 0.001f ? 1000f / frameMs : 0f;
            float allocMb = Profiler.GetTotalAllocatedMemoryLong() / (1024f * 1024f);
            string target = fps >= 58f ? "OK (>=60 FPS)" : "OPTIMIZAR (<60 FPS)";

            string text =
                $"PANENKA 90 — PERFILADOR (F3)\n" +
                $"FPS: {fps:F1} ({frameMs:F2} ms) | {target}\n" +
                $"RAM Unity: {allocMb:F1} MB\n" +
                $"GPU: {SystemInfo.graphicsDeviceName}\n" +
                $"CPU: {SystemInfo.processorType}";

            GUI.Box(new Rect(16f, 16f, 430f, 112f), text, _panelStyle);
        }
    }
}
