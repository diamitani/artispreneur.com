/**
 * Is the public artist directory (/artists) open for business?
 *
 * false = "soft hidden": the pages still work if you know the URL (so you can
 * import artists and check how it looks), but there are no links to it in the
 * nav bar, footer, directory page or sitemap, and search engines are told not
 * to index it.
 *
 * When the directory looks ready, change this to `true` and deploy. That one
 * switch puts every link back.
 */
export const ARTIST_DIRECTORY_LISTED = false;
