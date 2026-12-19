// G7.66 • Trial only. Use character level and actual class separately.
export const GENERAL_MIN = 5
export const CLASS_MIN = 10
export function minimumLevel(previous: number, classOnly: boolean) {
  return Math.max(previous, classOnly ? CLASS_MIN : GENERAL_MIN)
}
