export type ClassValue =
  | string
  | number
  | boolean
  | null
  | undefined
  | ClassValue[]
  | Record<string, boolean | null | undefined>;

function toVal(mix: ClassValue): string {
  if (typeof mix === "string" || typeof mix === "number") {
    return String(mix);
  }

  if (Array.isArray(mix)) {
    const parts: string[] = [];
    for (const item of mix) {
      if (!item && item !== 0) continue;
      const resolved = toVal(item);
      if (resolved) parts.push(resolved);
    }
    return parts.join(" ");
  }

  if (typeof mix === "object" && mix !== null) {
    const parts: string[] = [];
    for (const [key, value] of Object.entries(mix)) {
      if (value) parts.push(key);
    }
    return parts.join(" ");
  }

  return "";
}

/**
 * Joins conditional class names into a single space-separated string.
 */
export function cn(...inputs: ClassValue[]): string {
  return toVal(inputs);
}
