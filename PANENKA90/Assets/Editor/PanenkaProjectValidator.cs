using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.Rendering;
using UnityEngine.SceneManagement;

namespace Panenka90.EditorTools
{
    /// <summary>
    /// Herramientas iniciales de verificación y generación de SCN_AssetValidation para PANENKA 90.
    /// Ejecutar desde el menú superior: PANENKA 90 > Validación.
    /// </summary>
    public static class PanenkaProjectValidator
    {
        private const string ValidationScenePath = "Assets/_Project/Scenes/SCN_AssetValidation.unity";

        private static readonly string[] RequiredDirectories =
        {
            "Assets/_Project/Art/Characters",
            "Assets/_Project/Art/Environment",
            "Assets/_Project/Art/Materials",
            "Assets/_Project/Art/Textures",
            "Assets/_Project/Art/UI",
            "Assets/_Project/Audio",
            "Assets/_Project/Animation",
            "Assets/_Project/Input",
            "Assets/_Project/Prefabs",
            "Assets/_Project/Scenes",
            "Assets/_Project/Settings",
            "Assets/_Project/Resources",
            "Assets/_ThirdParty/PSO_Authorized/Characters",
            "Assets/_ThirdParty/PSO_Authorized/Animations",
            "Assets/_ThirdParty/PSO_Authorized/Materials",
            "Assets/_ThirdParty/PSO_Authorized/Environment",
            "Assets/_ThirdParty/PSO_Authorized/Prefabs",
            "Assets/_ThirdParty/External/Models",
            "Assets/_ThirdParty/External/Textures",
            "Assets/_ThirdParty/External/Animations",
            "Assets/_ThirdParty/External/Audio",
            "Assets/Editor"
        };

        [MenuItem("PANENKA 90/Validación/Verificar Estructura y Configuración")]
        public static void RunProjectAudit()
        {
            int missingDirs = 0;
            foreach (string dir in RequiredDirectories)
            {
                if (!AssetDatabase.IsValidFolder(dir))
                {
                    Debug.LogWarning($"[PANENKA 90] Carpeta faltante: {dir}");
                    missingDirs++;
                }
            }

            bool isForceText = EditorSettings.serializationMode == SerializationMode.ForceText;
            bool visibleMeta = VersionControlSettings.mode == "Visible Meta Files";
            bool hasPipeline = GraphicsSettings.defaultRenderPipeline != null;

            Debug.Log(
                $"[PANENKA 90] Resultado de auditoría: " +
                $"Carpetas faltantes={missingDirs} | " +
                $"ForceText={isForceText} | " +
                $"VisibleMetaFiles={visibleMeta} | " +
                $"URP_Asignado={hasPipeline} | " +
                $"Target={EditorUserBuildSettings.activeBuildTarget}"
            );

            CheckMissingScriptsInOpenScene();
        }

        [MenuItem("PANENKA 90/Validación/Crear o Regenerar SCN_AssetValidation")]
        public static void CreateAssetValidationScene()
        {
            Scene scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);

            // Suelo neutro calibrado (escala 1 unidad = 1 metro)
            GameObject floor = GameObject.CreatePrimitive(PrimitiveType.Plane);
            floor.name = "DEV_ONLY_Ground_Neutral";
            floor.transform.position = Vector3.zero;
            floor.transform.localScale = new Vector3(2f, 1f, 2f);

            // Referencia de escala humana 1.80 m (solo DEV_ONLY hasta importar personaje PSO)
            GameObject refRoot = new GameObject("DEV_ONLY_PlayerScaleReference_180cm");
            refRoot.transform.position = Vector3.zero;
            GameObject capsule = GameObject.CreatePrimitive(PrimitiveType.Capsule);
            capsule.name = "DEV_ONLY_PlaceholderBody";
            capsule.transform.SetParent(refRoot.transform, false);
            capsule.transform.localPosition = new Vector3(0f, 0.9f, 0f);
            capsule.transform.localScale = new Vector3(0.45f, 0.9f, 0.45f);

            // Balón reglamentario referencia (diámetro 0.22 m)
            GameObject ball = GameObject.CreatePrimitive(PrimitiveType.Sphere);
            ball.name = "DEV_ONLY_BallReference_Size5";
            ball.transform.position = new Vector3(0.55f, 0.11f, 0.25f);
            ball.transform.localScale = Vector3.one * 0.22f;

            // Luz principal cálida (Key Light)
            GameObject keyLightGo = new GameObject("Light_Key_Warm");
            Light keyLight = keyLightGo.AddComponent<Light>();
            keyLight.type = LightType.Directional;
            keyLight.color = new Color(1.0f, 0.96f, 0.90f);
            keyLight.intensity = 1.6f;
            keyLight.shadows = LightShadows.Soft;
            keyLightGo.transform.rotation = Quaternion.Euler(42f, -35f, 0f);

            // Luz de contorno fría (Rim Light)
            GameObject rimLightGo = new GameObject("Light_Rim_Cool");
            Light rimLight = rimLightGo.AddComponent<Light>();
            rimLight.type = LightType.Directional;
            rimLight.color = new Color(0.75f, 0.85f, 1.0f);
            rimLight.intensity = 0.6f;
            rimLight.shadows = LightShadows.None;
            rimLightGo.transform.rotation = Quaternion.Euler(20f, 150f, 0f);

            // Cámara de inspección
            GameObject camGo = new GameObject("Camera_AssetInspector");
            Camera cam = camGo.AddComponent<Camera>();
            cam.tag = "MainCamera";
            cam.clearFlags = CameraClearFlags.SolidColor;
            cam.backgroundColor = new Color(0.88f, 0.90f, 0.92f);
            cam.fieldOfView = 35f;
            camGo.transform.position = new Vector3(2.4f, 1.55f, 3.8f);
            camGo.transform.LookAt(new Vector3(0f, 0.95f, 0f));

            System.IO.Directory.CreateDirectory("Assets/_Project/Scenes");
            EditorSceneManager.SaveScene(scene, ValidationScenePath);
            Debug.Log($"[PANENKA 90] Escena creada correctamente en: {ValidationScenePath}");
        }

        private static void CheckMissingScriptsInOpenScene()
        {
            GameObject[] objects = Object.FindObjectsByType<GameObject>(FindObjectsInactive.Include, FindObjectsSortMode.None);
            int missingCount = 0;
            foreach (GameObject go in objects)
            {
                Component[] components = go.GetComponents<Component>();
                foreach (Component c in components)
                {
                    if (c == null)
                    {
                        Debug.LogError($"[PANENKA 90] Missing Script detectado en: {go.name}", go);
                        missingCount++;
                    }
                }
            }
            if (missingCount == 0)
            {
                Debug.Log("[PANENKA 90] Sin Missing Scripts en la escena abierta.");
            }
        }
    }
}
