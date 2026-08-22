import type { Skill, SkillGap, UnlockInfo } from './types'

/**
 * Computes direct dependents and transitive downstream count for a skill,
 * scoped to the skills remaining in the gap list.
 *
 * - directDependents: skills in the gap list that list this skill as an immediate prerequisite
 * - transitiveCount: total number of skills reachable downstream (including direct dependents)
 *
 * Pure function, no side effects.
 */
export function computeUnlockPotential(
  skillId: string,
  gaps: SkillGap[],
  skills: Skill[]
): UnlockInfo {
  const skillMap = new Map(skills.map((s) => [s.id, s]))

  // Find direct dependents: gap skills whose prerequisites array contains skillId
  const directDependents: string[] = []
  for (const gap of gaps) {
    if (gap.skillId === skillId) continue
    const skill = skillMap.get(gap.skillId)
    if (skill && skill.prerequisites.includes(skillId)) {
      directDependents.push(gap.skillId)
    }
  }

  // Compute transitive downstream count via BFS/DFS from this skill
  const transitiveSet = new Set<string>()
  const queue = [skillId]

  while (queue.length > 0) {
    const current = queue.pop()!
    // Find all gap skills that have `current` as a direct prerequisite
    for (const gap of gaps) {
      if (gap.skillId === skillId) continue // Don't count self
      if (transitiveSet.has(gap.skillId)) continue
      const skill = skillMap.get(gap.skillId)
      if (skill && skill.prerequisites.includes(current)) {
        transitiveSet.add(gap.skillId)
        queue.push(gap.skillId)
      }
    }
  }

  return {
    directDependents,
    transitiveCount: transitiveSet.size,
  }
}

/**
 * Computes unlock potential for all skills in the gap list.
 * Returns a map from skill ID to UnlockInfo.
 */
export function computeAllUnlockPotentials(
  gaps: SkillGap[],
  skills: Skill[]
): Map<string, UnlockInfo> {
  const result = new Map<string, UnlockInfo>()
  for (const gap of gaps) {
    result.set(gap.skillId, computeUnlockPotential(gap.skillId, gaps, skills))
  }
  return result
}
