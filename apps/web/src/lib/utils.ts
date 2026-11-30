/** Minimal utility — avoids adding clsx/tailwind-merge as a dependency */
export function cn(...classes: (string | undefined | null | false)[]) {
  return classes.filter(Boolean).join(" ");
}
