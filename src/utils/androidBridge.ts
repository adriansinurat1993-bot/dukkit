export interface AndroidBridgeInterface {
  saveFileBase64: (base64Data: string, filename: string, mimeType: string) => void;
  showToast?: (message: string) => void;
}

declare global {
  interface Window {
    AndroidBridge?: AndroidBridgeInterface;
  }
}

export function isAndroidWebView(): boolean {
  return typeof window !== 'undefined' && typeof window.AndroidBridge?.saveFileBase64 === 'function';
}

export async function blobToBase64(blob: Blob): Promise<string> {
  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

export async function saveBlobWithBridgeOrBrowser(
  blob: Blob,
  filename: string,
  mimeType: string
): Promise<void> {
  if (isAndroidWebView() && window.AndroidBridge) {
    const base64 = await blobToBase64(blob);
    window.AndroidBridge.saveFileBase64(base64, filename, mimeType);
    return;
  }

  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
