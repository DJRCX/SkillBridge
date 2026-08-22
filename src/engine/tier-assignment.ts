import type { Skill, UserAssessment, SkillGap, Tier, TierSkill, UnlockInfo } from './types'
import { computeAllUnlockPotentials } from './unlock-potential'

/**
 * Assigns skill gaps to prerequisite-based tiers using topological layering.
 *
 * Tier semantics:
 * - Tier 1: All gap skills whose prerequisites are fully satisfied
 * - Tier N: Gap skills whose unsatisfied prerequisites all appear in tiers 1..N-1
 *
 * Prerequisite satisfaction:
 * - "comfortable" → satisfies prerequisite (skill excluded from path)
 * - "familiar" → satisfies prerequisite (skill appears as Strengthen but unlocks dependents)
 * - "not-yet" → does NOT satisfy prerequisite (blocks dependent skills)
 *
 * Within-tier sorting:
 * - Primary: total transitive downstream unlock potential (descending)
 * - Tiebreaker: alphabetical by skill name (deterministic)
 *
 * Pure function, no side effects.
 */
export function assignTiers(
  gaps: SkillGap[],
  skills: Skill[],
  assessment: UserAssessment
): Tier[] {
  if (gaps.length === 0) return []

  const skillMap = new Map(skills.map((s) => [s.id, s]))
  const gapSet = new Set(gaps.map((g) => g.skillId))
  const gapTypeMap = new Map(gaps.map((g) => [g.skillId, g.type]))

  // Compute unlock potentials for all gaps
  const unlockPotentials = computeAllUnlockPotentials(gaps, skills)

  // Determine which prerequisites are already satisfied before tier assignment
  // A prerequisite is satisfied if:
  //   - It's not in the gap set (user is comfortable with it), OR
  //   - User is familiar with it (it's in the gap set as "strengthen" but still satisfies prereqs)
  function isPrereqSatisfied(prereqId: string): boolean {
    const proficiency = assessment[prereqId] ?? 'not-yet'
    return proficiency === 'comfortable' || proficiency === 'familiar'
  }

  // Iterative tier assignment (Kahn's algorithm variant for topological layering)
  const tiers: Tier[] = []
  const assigned = new Set<string>() // Skills already placed in a tier
  const remaining = new Set(gapSet)

  while (remaining.size > 0) {
    const currentTierSkills: string[] = []

    for (const skillId of remaining) {
      const skill = skillMap.get(skillId)
      if (!skill) continue

      // Check if all prerequisites are satisfied
      const allPrereqsSatisfied = skill.prerequisites.every((prereqId) => {
        // Prereq is satisfied if:
        // 1. User is comfortable or familiar with it (satisfied from the start)
        // 2. The prereq is a gap skill that was assigned to an earlier tier
        if (isPrereqSatisfied(prereqId)) return true
        if (assigned.has(prereqId)) return true
        return false
      })

      if (allPrereqsSatisfied) {
        currentTierSkills.push(skillId)
      }
    }

    // Safety: if no skills can be placed, there's a dependency issue
    // (should not happen if validation passed — no cycles, all prereqs in role)
    if (currentTierSkills.length === 0) {
      // Place all remaining as a final tier to avoid infinite loop
      const fallbackSkills = sortWithinTier(
        [...remaining],
        skillMap,
        gapTypeMap,
        unlockPotentials
      )
      tiers.push({ level: tiers.length + 1, skills: fallbackSkills })
      break
    }

    // Sort within this tier
    const sortedTierSkills = sortWithinTier(
      currentTierSkills,
      skillMap,
      gapTypeMap,
      unlockPotentials
    )

    tiers.push({ level: tiers.length + 1, skills: sortedTierSkills })

    // Mark these skills as assigned
    for (const skillId of currentTierSkills) {
      assigned.add(skillId)
      remaining.delete(skillId)
    }
  }

  return tiers
}

/**
 * Sorts skills within a tier by:
 * 1. Total transitive downstream unlock potential (descending)
 * 2. Alphabetical by skill name (tiebreaker)
 */
function sortWithinTier(
  skillIds: string[],
  skillMap: Map<string, Skill>,
  gapTypeMap: Map<string, string>,
  unlockPotentials: Map<string, UnlockInfo>
): TierSkill[] {
  const tierSkills: TierSkill[] = skillIds.map((skillId) => {
    const unlockInfo = unlockPotentials.get(skillId) ?? {
      directDependents: [],
      transitiveCount: 0,
    }

    return {
      skillId,
      type: (gapTypeMap.get(skillId) ?? 'learn') as 'learn' | 'strengthen',
      explanation: '', // Placeholder — explanation generation is Task 4
      unlockInfo,
    }
  })

  tierSkills.sort((a, b) => {
    // Primary sort: transitive unlock potential descending
    const potentialDiff = b.unlockInfo.transitiveCount - a.unlockInfo.transitiveCount
    if (potentialDiff !== 0) return potentialDiff

    // Tiebreaker: alphabetical by skill name
    const nameA = skillMap.get(a.skillId)?.name ?? a.skillId
    const nameB = skillMap.get(b.skillId)?.name ?? b.skillId
    return nameA.localeCompare(nameB)
  })

  return tierSkills
}
