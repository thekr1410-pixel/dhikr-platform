export type UploadedEvidenceType = "صورة" | "فيديو" | "PDF" | "Word" | "أخرى";

export function getUploadedEvidenceType(mimeType: string, fileName: string): UploadedEvidenceType {
  if (mimeType.startsWith("image/")) return "صورة";
  if (mimeType.startsWith("video/") || /\.(mp4|mov|webm|avi|mkv|m4v)$/i.test(fileName)) return "فيديو";
  if (mimeType === "application/pdf" || fileName.endsWith(".pdf")) return "PDF";
  if (mimeType.includes("word") || /\.(doc|docx)$/i.test(fileName)) return "Word";
  return "أخرى";
}
