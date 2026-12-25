using Panenka90.Ball;
using Panenka90.Core;
using Panenka90.Match;
using Panenka90.Player;
using Panenka90.Presentation;
using UnityEditor;
using UnityEditor.SceneManagement;
using UnityEngine;
using UnityEngine.SceneManagement;

namespace Panenka90.EditorTools
{
    /// <summary>
    /// Constructor en un clic de SCN_PSOReferenceGameplay dentro de Unity Editor.
    /// Crea cancha nocturna reglamentaria, arcos, balón físico, futbolista controlable y cámara 1P/3P.
    /// Menú: PANENKA 90 > Escenas > Crear SCN_PSOReferenceGameplay
    /// </summary>
    public static class PanenkaGameplaySceneBuilder
    {
        private const string ScenePath = "Assets/_Project/Scenes/SCN_PSOReferenceGameplay.unity";

        [MenuItem("PANENKA 90/Escenas/Crear SCN_PSOReferenceGameplay")]
        public static void BuildPlayableScene()
        {
            Scene scene = EditorSceneManager.NewScene(NewSceneSetup.EmptyScene, NewSceneMode.Single);

            // Césped y piso físico
            GameObject pitch = GameObject.CreatePrimitive(PrimitiveType.Plane);
            pitch.name = "Pitch_ElectricGrass";
            pitch.transform.position = Vector3.zero;
            pitch.transform.localScale = new Vector3((PanenkaPitchConstants.HalfWidth + 5f) * 0.2f, 1f, (PanenkaPitchConstants.HalfLength + 5f) * 0.2f);
            SetColor(pitch, new Color(0.06f, 0.29f, 0.16f));

            // Iluminación de estadio nocturno
            GameObject keyLight = new GameObject("Light_StadiumKey");
            Light kl = keyLight.AddComponent<Light>();
            kl.type = LightType.Directional;
            kl.intensity = 1.65f;
            kl.color = new Color(1.0f, 0.97f, 0.91f);
            kl.shadows = LightShadows.Soft;
            keyLight.transform.rotation = Quaternion.Euler(48f, -32f, 0f);

            // Balón físico reglamentario
            GameObject ballGo = GameObject.CreatePrimitive(PrimitiveType.Sphere);
            ballGo.name = "Ball_Match_Size5";
            ballGo.transform.position = new Vector3(0f, PanenkaPitchConstants.BallRadius, 2.2f);
            ballGo.transform.localScale = Vector3.one * (PanenkaPitchConstants.BallRadius * 2f);
            SetColor(ballGo, new Color(0.97f, 0.98f, 0.97f));
            PanenkaBallPhysics ball = ballGo.AddComponent<PanenkaBallPhysics>();

            // Futbolista controlable (sustituto DEV_ONLY hasta importar modelo PSO)
            GameObject playerGo = new GameObject("Player_Panenka90_DEV_ONLY");
            playerGo.transform.position = new Vector3(0f, 0f, 6.5f);
            CharacterController cc = playerGo.AddComponent<CharacterController>();
            cc.height = PanenkaCompetitiveHitbox.CapsuleHeight;
            cc.radius = PanenkaCompetitiveHitbox.CapsuleRadius;
            cc.center = new Vector3(0f, PanenkaCompetitiveHitbox.CapsuleHeight * 0.5f, 0f);
            GameObject body = GameObject.CreatePrimitive(PrimitiveType.Capsule);
            body.name = "Visual_Body_DEV_ONLY";
            Object.DestroyImmediate(body.GetComponent<Collider>());
            body.transform.SetParent(playerGo.transform, false);
            body.transform.localPosition = new Vector3(0f, 0.9f, 0f);
            body.transform.localScale = new Vector3(0.62f, 0.9f, 0.45f);
            SetColor(body, new Color(0.05f, 0.24f, 0.16f));
            PanenkaPlayerController playerCtrl = playerGo.AddComponent<PanenkaPlayerController>();
            playerGo.AddComponent<PanenkaMouseActionMachine>();

            // Match Manager
            GameObject mgrGo = new GameObject("MatchManager");
            PanenkaMatchManager mgr = mgrGo.AddComponent<PanenkaMatchManager>();
            mgrGo.AddComponent<PanenkaRuntimeProfiler>();

            // Arcos Norte y Sur con detectores de gol
            CreateGoal("Goal_North", -PanenkaPitchConstants.HalfLength, mgr);
            CreateGoal("Goal_South", PanenkaPitchConstants.HalfLength, mgr);

            // Cámara 1.ª / 3.ª persona
            GameObject camGo = new GameObject("Camera_Player");
            Camera cam = camGo.AddComponent<Camera>();
            cam.tag = "MainCamera";
            cam.clearFlags = CameraClearFlags.SolidColor;
            cam.backgroundColor = new Color(0.03f, 0.07f, 0.05f);
            camGo.AddComponent<PanenkaPlayerCamera>();

            // Asignar referencias serializadas
            SerializedObject mgrSo = new SerializedObject(mgr);
            mgrSo.FindProperty("player").objectReferenceValue = playerCtrl;
            mgrSo.FindProperty("primaryBall").objectReferenceValue = ball;
            mgrSo.ApplyModifiedPropertiesWithoutUndo();

            SerializedObject camSo = new SerializedObject(camGo.GetComponent<PanenkaPlayerCamera>());
            camSo.FindProperty("player").objectReferenceValue = playerCtrl;
            camSo.ApplyModifiedPropertiesWithoutUndo();

            System.IO.Directory.CreateDirectory("Assets/_Project/Scenes");
            EditorSceneManager.SaveScene(scene, ScenePath);
            Debug.Log($"[PANENKA 90] Escena jugable creada en: {ScenePath}");
        }

        private static void CreateGoal(string name, float zPos, PanenkaMatchManager mgr)
        {
            GameObject root = new GameObject(name);
            root.transform.position = new Vector3(0f, 0f, zPos);

            float hw = PanenkaPitchConstants.GoalHalfWidth;
            float gh = PanenkaPitchConstants.GoalHeight;
            float gd = PanenkaPitchConstants.GoalDepth;
            float dir = zPos < 0f ? -1f : 1f;
            float netThick = 0.08f;

            CreatePost(root.transform, "Post_Left", new Vector3(-hw, gh * 0.5f, 0f), new Vector3(0.13f, gh, 0.13f));
            CreatePost(root.transform, "Post_Right", new Vector3(hw, gh * 0.5f, 0f), new Vector3(0.13f, gh, 0.13f));
            CreatePost(root.transform, "Crossbar", new Vector3(0f, gh, 0f), new Vector3(hw * 2f + 0.13f, 0.13f, 0.13f));

            // Redes sólidas bidireccionales: bloquean balón y jugadores desde dentro y fuera
            CreateNetCollider(root.transform, "Net_Back_Solid", new Vector3(0f, gh * 0.5f, dir * gd), new Vector3(hw * 2f + netThick, gh, netThick));
            CreateNetCollider(root.transform, "Net_Left_Solid", new Vector3(-hw, gh * 0.5f, dir * gd * 0.5f), new Vector3(netThick, gh, gd));
            CreateNetCollider(root.transform, "Net_Right_Solid", new Vector3(hw, gh * 0.5f, dir * gd * 0.5f), new Vector3(netThick, gh, gd));
            CreateNetCollider(root.transform, "Net_Top_Solid", new Vector3(0f, gh, dir * gd * 0.5f), new Vector3(hw * 2f + netThick, netThick, gd));

            GameObject triggerGo = new GameObject("Trigger_GoalLine");
            triggerGo.transform.SetParent(root.transform, false);
            triggerGo.transform.localPosition = new Vector3(0f, gh * 0.5f, dir * (gd * 0.5f));
            BoxCollider box = triggerGo.AddComponent<BoxCollider>();
            box.isTrigger = true;
            box.size = new Vector3(hw * 2f - 0.15f, gh - 0.15f, gd);
            PanenkaGoalTrigger trigger = triggerGo.AddComponent<PanenkaGoalTrigger>();
            SerializedObject tSo = new SerializedObject(trigger);
            tSo.FindProperty("matchManager").objectReferenceValue = mgr;
            tSo.FindProperty("side").enumValueIndex = zPos < 0f ? 0 : 1;
            tSo.ApplyModifiedPropertiesWithoutUndo();
        }

        private static void CreateNetCollider(Transform parent, string name, Vector3 pos, Vector3 size)
        {
            GameObject net = new GameObject(name);
            net.transform.SetParent(parent, false);
            net.transform.localPosition = pos;
            BoxCollider bc = net.AddComponent<BoxCollider>();
            bc.isTrigger = false;
            bc.size = size;
        }

        private static void CreatePost(Transform parent, string name, Vector3 pos, Vector3 scale)
        {
            GameObject p = GameObject.CreatePrimitive(PrimitiveType.Cube);
            p.name = name;
            p.transform.SetParent(parent, false);
            p.transform.localPosition = pos;
            p.transform.localScale = scale;
            SetColor(p, Color.white);
        }

        private static void SetColor(GameObject go, Color color)
        {
            Shader urpLit = Shader.Find("Universal Render Pipeline/Lit") ?? Shader.Find("Standard");
            Material m = new Material(urpLit) { color = color };
            go.GetComponent<Renderer>().sharedMaterial = m;
        }
    }
}
