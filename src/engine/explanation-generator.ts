import type { GapType, UnlockInfo, Skill } from './types'

/**
 * Context required to generate an explanation for a skill in the learning path.
 */
export interface ExplanationContext {
  skillId: string
  gapType: GapType
  unlockInfo: UnlockInfo
  roleName: string
  /** Map of skill IDs to their display names, for rendering direct dependent names. */
  skillNames: Map<string, string>
}

/**
 * Generates a deterministic, human-readable explanation for why a skill
 * appears in the learning path at its current position.
 *
 * Rules (applied in priority order):
 * 1. Strengthen skill with direct dependents →
 *    "You're familiar with this. Strengthening it directly supports [X, Y] which build on it."
 * 2. Learn skill with direct dependents →
 *    "Recommended next because [X, Y, Z] directly require it. Learning this unlocks N skill(s) in your path."
 * 3. Terminal skill (no direct dependents in remaining path) →
 *    "A core requirement for [Role Name]."
 *
 * Named skills in explanations are ONLY direct dependents.
 * The unlock count (N) includes all transitive downstream skills.
 *
 * Pure function, no side effects. Wording can be refined here without
 * changing the underlying graph/algorithm logic.
 */
export function generateExplanation(context: ExplanationContext): string {
  const { gapType, unlockInfo, roleName, skillNames } = context
  const { directDependents, transitiveCount } = unlockInfo

  const hasDirectDependents = directDependents.length > 0

  if (gapType === 'strengthen' && hasDirectDependents) {
    return formatStrengthenWithDependents(directDependents, skillNames)
  }

  if (gapType === 'learn' && hasDirectDependents) {
    return formatLearnWithDependents(directDependents, transitiveCount, skillNames)
  }

  if (gapType === 'strengthen' && !hasDirectDependents) {
    return formatStrengthenTerminal(roleName)
  }

  // Terminal: learn with no direct dependents
  return formatLearnTerminal(roleName)
}

// --- Formatting functions (isolated for future wording refinement) ---

function formatStrengthenWithDependents(
  directDependents: string[],
  skillNames: Map<string, string>
): string {
  const names = resolveNames(directDependents, skillNames)
  return `You're familiar with this. Strengthening it directly supports ${formatList(names)} which build on it.`
}

function formatLearnWithDependents(
  directDependents: string[],
  transitiveCount: number,
  skillNames: Map<string, string>
): string {
  const names = resolveNames(directDependents, skillNames)
  return `Recommended next because ${formatList(names)} directly require it. Learning this unlocks ${transitiveCount} skill(s) in your path.`
}

function formatStrengthenTerminal(roleName: string): string {
  return `You're familiar with this. A core requirement for ${roleName}.`
}

function formatLearnTerminal(roleName: string): string {
  return `A core requirement for ${roleName}.`
}

// --- Helpers ---

function resolveNames(skillIds: string[], skillNames: Map<string, string>): string[] {
  return skillIds.map((id) => skillNames.get(id) ?? id)
}

function formatList(items: string[]): string {
  if (items.length === 0) return ''
  if (items.length === 1) return items[0]
  if (items.length === 2) return `${items[0]} and ${items[1]}`
  return `${items.slice(0, -1).join(', ')}, and ${items[items.length - 1]}`
}

/**
 * Convenience function to build the skillNames map from a Skill array,
 * filtering to only skills present in the gap/path context.
 */
export function buildSkillNamesMap(skills: Skill[]): Map<string, string> {
  return new Map(skills.map((s) => [s.id, s.name]))
}
