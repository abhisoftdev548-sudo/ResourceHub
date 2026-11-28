/**
 * Converts a human-readable name into a URL-safe slug.
 * Falls back to a timestamped slug when the input has no usable characters.
 */
export function slugify(input: string): string {
  const slug = input
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug || `category-${Date.now().toString(36)}`;
}

/**
 * Ensures a slug is unique by appending -2, -3, ... on collision.
 */
export function uniqueSlug(base: string, taken: (slug: string) => boolean): string {
  if (!taken(base)) return base;
  let n = 2;
  while (taken(`${base}-${n}`)) n += 1;
  return `${base}-${n}`;
}
