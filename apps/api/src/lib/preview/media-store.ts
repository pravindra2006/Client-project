const previewMediaMap = new Map<
  string,
  { body: ArrayBuffer; contentType: string }
>();

export function putPreviewMediaObject(
  key: string,
  body: ArrayBuffer,
  contentType: string,
): void {
  previewMediaMap.set(key, { body, contentType });
}

export function getPreviewMediaObject(
  key: string,
): { body: ArrayBuffer; contentType: string } | null {
  return previewMediaMap.get(key) ?? null;
}
