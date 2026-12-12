/**
 * Normalizes an Instagram profile URL or handle into a lowercase username.
 *
 * Rules:
 * 1. Trim whitespace and convert to lowercase.
 * 2. Strip query parameters (?...) and hash fragments (#...).
 * 3. Strip https://, http://, www., and instagram.com/.
 * 4. Strip trailing slashes and leading @.
 *
 * Example: "https://www.instagram.com/_surya._003/?igsh=xyz" -> "_surya._003"
 */
export function normalizeInstagramUsername(input: string): string {
  if (!input) return "";

  let value = input.trim().toLowerCase();

  // Strip query parameters and fragments first
  const queryIdx = value.indexOf("?");
  if (queryIdx !== -1) {
    value = value.slice(0, queryIdx);
  }
  const hashIdx = value.indexOf("#");
  if (hashIdx !== -1) {
    value = value.slice(0, hashIdx);
  }

  // Strip protocol and domain prefixes
  value = value
    .replace(/^https?:\/\//, "")
    .replace(/^www\./, "")
    .replace(/^instagram\.com\//, "");

  // Strip any remaining path segments after username (e.g. /reels/)
  if (value.includes("/")) {
    value = value.split("/").filter(Boolean)[0] ?? "";
  }

  // Strip leading @ and trailing slashes
  value = value.replace(/\/+$/, "").replace(/^@+/, "").trim();

  return value;
}

export function isValidInstagramUsername(username: string): boolean {
  if (!username || username.length > 30) return false;
  return /^[a-z0-9._]+$/.test(username);
}

export function toInstagramProfileUrl(username: string): string {
  const normalized = normalizeInstagramUsername(username);
  return `https://www.instagram.com/${normalized}/`;
}
