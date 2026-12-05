/** Join class names, skipping falsy values. (No clsx dependency needed for this.) */
export function cn(...classes: (string | false | null | undefined)[]): string {
  return classes.filter(Boolean).join(" ");
}
