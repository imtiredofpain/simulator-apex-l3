export function downloadBlobFile(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.click();
  URL.revokeObjectURL(url);
}

export function getFileNameFromContentDisposition(
  contentDisposition: string | undefined,
  fallbackFileName: string,
) {
  if (!contentDisposition) return fallbackFileName;

  const encodedFileName = contentDisposition.match(/filename\*\s*=\s*(?:UTF-8'')?([^;\s]+)/i)?.[1];
  if (encodedFileName) {
    try {
      return decodeURIComponent(encodedFileName.replace(/^"|"$/g, ""));
    } catch {
      return encodedFileName.replace(/^"|"$/g, "");
    }
  }

  const fileName = contentDisposition.match(/filename\s*=\s*(?:"([^"]+)"|([^;\s]+))/i);
  return fileName?.[1] ?? fileName?.[2] ?? fallbackFileName;
}
