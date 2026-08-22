import type { Skill, UserAssessment, SkillGap } from './types'

/**
 * Computes skill gaps given a role's skill IDs and the user's proficiency assessment.
 *
 * - Comfortable → excluded (no gap)
 * - Familiar → gap type "strengthen"
 * - Not yet (or absent from assessment) → gap type "learn"
 *
 * Pure function, no side effects.
 */
export function analyzeGaps(
  roleSkillIds: string[],
  _skills: Skill[],
  assessment: UserAssessment
): SkillGap[] {
  const gaps: SkillGap[] = []

  for (const skillId of roleSkillIds) {
    const proficiency = assessment[skillId] ?? 'not-yet'

    switch (proficiency) {
      case 'comfortable':
        // Excluded from path — no gap
        break
      case 'familiar':
        gaps.push({ skillId, type: 'strengthen' })
        break
      case 'not-yet':
        gaps.push({ skillId, type: 'learn' })
        break
    }
  }

  return gaps
}
