/** Catalog audio is stored only in supported buckets under its owner's folder. */
export function isOwnedCatalogAudio(userId: string, bucket: unknown, path: unknown): path is string {
  return (bucket === "catalog-audio" || bucket === "artist-assets") &&
    typeof path === "string" && path.startsWith(`${userId}/`) &&
    path.length > userId.length + 1 && !path.includes("\\") && !path.includes("%") &&
    !path.split("/").some(part => part === "." || part === ".." || part === "");
}
