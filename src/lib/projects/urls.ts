export function projectUrl(
  value: string | null | undefined,
  local = false
): string | null {
  if (!value) return null;
  if (local && /^\/(?!\/)[^\\\s]*$/.test(value)) return value;
  try {
    return ["http:", "https:"].includes(new URL(value).protocol) ? value : null;
  } catch {
    return null;
  }
}

export function projectThumbnail(
  media: string[],
  partnerPhoto: string | null | undefined
): string | null {
  // Prefer a file that is clearly an image; otherwise any media that isn't a
  // video, since image CDN links often have no file extension.
  const safe = media.filter((url) => projectUrl(url, true));
  const preview =
    safe.find((url) => /\.(png|jpe?g|webp|gif|avif)(?:[?#]|$)/i.test(url)) ??
    safe.find((url) => !/\.(mp4|webm|mov)(?:[?#]|$)/i.test(url));
  return projectUrl(preview || partnerPhoto, true);
}
