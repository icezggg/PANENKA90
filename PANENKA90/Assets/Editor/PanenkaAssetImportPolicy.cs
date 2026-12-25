using UnityEditor;
using UnityEngine;

namespace Panenka90.EditorTools
{
    /// <summary>
    /// Política base de importación para assets autorizados de PSO y recursos externos.
    /// Evita degradación destructiva de texturas y asegura reglas lineales/sRGB correctas para URP.
    /// </summary>
    public sealed class PanenkaAssetImportPolicy : AssetPostprocessor
    {
        private const string PsoAuthorizedRoot = "Assets/_ThirdParty/PSO_Authorized/";
        private const string ExternalRoot = "Assets/_ThirdParty/External/";

        private void OnPreprocessModel()
        {
            bool isManaged = assetPath.StartsWith(PsoAuthorizedRoot) || assetPath.StartsWith(ExternalRoot);
            if (!isManaged) return;

            var importer = (ModelImporter)assetImporter;
            importer.globalScale = 1.0f;
            importer.useFileScale = true;
            importer.isReadable = false; // Activar solo si se requiere en un mesh específico.
            importer.importBlendShapes = true;
            importer.importVisibility = false;
            importer.importCameras = false;
            importer.importLights = false;
            importer.materialImportMode = ModelImporterMaterialImportMode.ImportViaMaterialDescription;
            importer.meshCompression = ModelImporterMeshCompression.Off;

            if (assetPath.Contains("/Characters/"))
            {
                importer.animationType = ModelImporterAnimationType.Human;
                importer.avatarSetup = ModelImporterAvatarSetup.CreateFromThisModel;
            }
        }

        private void OnPreprocessTexture()
        {
            bool isManaged = assetPath.StartsWith(PsoAuthorizedRoot) || assetPath.StartsWith(ExternalRoot);
            if (!isManaged) return;

            var importer = (TextureImporter)assetImporter;
            string lowerPath = assetPath.ToLowerInvariant();

            if (lowerPath.Contains("_normal") || lowerPath.Contains("_nrm") || lowerPath.Contains("_norm"))
            {
                importer.textureType = TextureImporterType.NormalMap;
                importer.sRGBTexture = false;
            }
            else if (lowerPath.Contains("_rough") || lowerPath.Contains("_metal") || lowerPath.Contains("_ao") || lowerPath.Contains("_mask"))
            {
                importer.sRGBTexture = false;
            }
            else
            {
                importer.sRGBTexture = true;
            }

            // No reducir indiscriminadamente texturas de alta resolución.
            importer.maxTextureSize = Mathf.Max(importer.maxTextureSize, 2048);
            importer.mipmapEnabled = true;
            importer.anisoLevel = 4;
        }
    }
}
