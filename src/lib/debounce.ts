// src/lib/debounce.ts
//
// Collapse a burst of calls into one call, `wait` ms after the last one.
// Used by the pages' ResizeObservers so a flurry of DOM changes (e.g. syntax
// highlighting a fresh code block) causes one window resize instead of many.
export function debounce<T extends (...args: any[]) => void>(
  fn: T,
  wait: number
): (...args: Parameters<T>) => void {
  let timer: ReturnType<typeof setTimeout> | null = null
  return (...args: Parameters<T>) => {
    if (timer !== null) clearTimeout(timer)
    timer = setTimeout(() => {
      timer = null
      fn(...args)
    }, wait)
  }
}
