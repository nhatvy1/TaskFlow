import { generateKeyBetween, generateNKeysBetween } from 'fractional-indexing'

export const MAX_POSITION_LENGTH = 64

export function positionBetween(
  previous: string | null | undefined,
  next: string | null | undefined,
): string {
  return generateKeyBetween(previous ?? null, next ?? null)
}

export function initialPositions(count: number): string[] {
  return generateNKeysBetween(null, null, count)
}

export function needsRebalance(position: string): boolean {
  return position.length > MAX_POSITION_LENGTH
}

export function comparePositions(left: string, right: string): number {
  return left < right ? -1 : left > right ? 1 : 0
}

/**
 * Temporary position used while reindexing rows in two phases so the unique
 * (group_id, position) index never sees transient duplicates.
 */
export function temporaryPosition(id: number): string {
  return `~${id}`
}
