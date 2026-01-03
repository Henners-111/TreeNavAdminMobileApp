import * as ImageManipulator from "expo-image-manipulator";

export type UploadFile = { uri: string; name: string; type: string };

function extFromMime(mime: string | undefined) {
  const m = (mime ?? "").toLowerCase();
  if (m.includes("png")) return "png";
  if (m.includes("webp")) return "webp";
  if (m.includes("jpg") || m.includes("jpeg")) return "jpg";
  if (m.includes("heic") || m.includes("heif")) return "heic";
  return "jpg";
}

function isHeicLike(asset: { uri: string; mimeType?: string | null; fileName?: string | null }) {
  const uri = (asset.uri ?? "").toLowerCase();
  const mime = (asset.mimeType ?? "").toLowerCase();
  const name = (asset.fileName ?? "").toLowerCase();
  return (
    mime.includes("heic") ||
    mime.includes("heif") ||
    name.endsWith(".heic") ||
    name.endsWith(".heif") ||
    uri.endsWith(".heic") ||
    uri.endsWith(".heif")
  );
}

function stripExt(filename: string) {
  const i = filename.lastIndexOf(".");
  if (i <= 0) return filename;
  return filename.slice(0, i);
}

/**
 * Turn an Expo ImagePicker asset into an UploadFile object.
 * - If the asset is HEIC/HEIF, converts it to PNG first.
 * - Otherwise keeps the original uri/type.
 */
export async function toUploadFileFromPickedAsset(
  asset: { uri: string; mimeType?: string | null; fileName?: string | null },
  fallbackBaseName: string
): Promise<UploadFile> {
  if (!asset?.uri) {
    throw new Error("Invalid image asset");
  }

  // Convert HEIC/HEIF to PNG (common on iOS)
  if (isHeicLike(asset)) {
    const out = await ImageManipulator.manipulateAsync(
      asset.uri,
      [],
      { compress: 1, format: ImageManipulator.SaveFormat.PNG }
    );
    const base = asset.fileName ? stripExt(asset.fileName) : fallbackBaseName;
    return { uri: out.uri, name: `${base}.png`, type: "image/png" };
  }

  const mimeType = asset.mimeType ?? undefined;
  const ext = extFromMime(mimeType) || "jpg";
  const name = asset.fileName ?? `${fallbackBaseName}.${ext}`;
  const type = mimeType ?? (ext === "png" ? "image/png" : ext === "webp" ? "image/webp" : "image/jpeg");
  return { uri: asset.uri, name, type };
}





