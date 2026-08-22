import { describe, it, expect } from 'vitest'
import { computeUnlockPotential, computeAllUnlockPotentials } from './unlock-potential'
import type { Skill, SkillGap } from './types'

function makeSkill(id: string, prerequisites: string[] = []): Skill {
  return {
    id,
    name: `Skill ${id}`,
    description: `Description for ${id}`,
    prerequisites,
    resources: {
      learn: { title: 'Learn', url: 'https://example.com/learn', provider: 'Test', type: 'tutorial', description: 'Learn resource' },
      strengthen: { title: 'Strengthen', url: 'https://example.com/strengthen', provider: 'Test', type: 'docs', description: 'Strengthen resource' },
    },
  }
}

describe('computeUnlockPotential', () => {
  describe('direct dependents', () => {
    it('identifies skills that directly list this skill as a prerequisite', () => {
      const skills = [
        makeSkill('a'),
        makeSkill('b', ['a']),
        makeSkill('c', ['a']),
      ]
      const gaps: SkillGap[] = [
        { skillId: 'a', type: 'learn' },
        { skillId: 'b', type: 'learn' },
        { skillId: 'c', type: 'learn' },
      ]

      const info = computeUnlockPotential('a', gaps, skills)
      expect(info.directDependents).toContain('b')
      expect(info.directDependents).toContain('c')
      expect(info.directDependents).toHaveLength(2)
    })

    it('does not include transitive-only dependents as direct', () => {
      // a → b → c (c depends on b, b depends on a, but c does NOT directly depend on a)
      const skills = [
        makeSkill('a'),
        makeSkill('b', ['a']),
        makeSkill('c', ['b']),
      ]
      const gaps: SkillGap[] = [
        { skillId: 'a', type: 'learn' },
        { skillId: 'b', type: 'learn' },
        { skillId: 'c', type: 'learn' },
      ]

      const info = computeUnlockPotential('a', gaps, skills)
      expect(info.directDependents).toEqual(['b'])
      expect(info.directDependents).not.toContain('c')
    })

    it('returns empty array for terminal skills (no dependents)', () => {
      const skills = [
        makeSkill('a'),
        makeSkill('b', ['a']),
      ]
      const gaps: SkillGap[] = [
        { skillId: 'a', type: 'learn' },
        { skillId: 'b', type: 'learn' },
      ]

      const info = computeUnlockPotential('b', gaps, skills)
      expect(info.directDependents).toEqual([])
    })
  })

  describe('transitive count', () => {
    it('counts all downstream reachable skills transitively', () => {
      // a → b → c → d
      const skills = [
        makeSkill('a'),
        makeSkill('b', ['a']),
        makeSkill('c', ['b']),
        makeSkill('d', ['c']),
      ]
      const gaps: SkillGap[] = [
        { skillId: 'a', type: 'learn' },
        { skillId: 'b', type: 'learn' },
        { skillId: 'c', type: 'learn' },
        { skillId: 'd', type: 'learn' },
      ]

      const info = computeUnlockPotential('a', gaps, skills)
      expect(info.transitiveCount).toBe(3) // b, c, d
    })

    it('counts diamond-shaped dependencies correctly (no double counting)', () => {
      // a → b, a → c, b → d, c → d
      const skills = [
        makeSkill('a'),
        makeSkill('b', ['a']),
        makeSkill('c', ['a']),
        makeSkill('d', ['b', 'c']),
      ]
      const gaps: SkillGap[] = [
        { skillId: 'a', type: 'learn' },
        { skillId: 'b', type: 'learn' },
        { skillId: 'c', type: 'learn' },
        { skillId: 'd', type: 'learn' },
      ]

      const info = computeUnlockPotential('a', gaps, skills)
      expect(info.transitiveCount).toBe(3) // b, c, d (d counted once)
    })

    it('returns 0 for terminal skills', () => {
      const skills = [makeSkill('a'), makeSkill('b', ['a'])]
      const gaps: SkillGap[] = [
        { skillId: 'a', type: 'learn' },
        { skillId: 'b', type: 'learn' },
      ]

      const info = computeUnlockPotential('b', gaps, skills)
      expect(info.transitiveCount).toBe(0)
    })

    it('only counts skills in the gap list (not excluded skills)', () => {
      // a → b → c, but b is not in gaps (comfortable)
      const skills = [
        makeSkill('a'),
        makeSkill('b', ['a']),
        makeSkill('c', ['b']),
      ]
      const gaps: SkillGap[] = [
        { skillId: 'a', type: 'learn' },
        // b is excluded (comfortable)
        { skillId: 'c', type: 'learn' },
      ]

      const info = computeUnlockPotential('a', gaps, skills)
      // b is not in gaps, so the chain a → b → c is broken in the gap context
      // c's prerequisite is b, and b is not in gaps, so c is not reachable from a via gaps
      expect(info.directDependents).toEqual([])
      expect(info.transitiveCount).toBe(0)
    })
  })
})

describe('computeAllUnlockPotentials', () => {
  it('returns a map with entries for every gap skill', () => {
    const skills = [
      makeSkill('a'),
      makeSkill('b', ['a']),
      makeSkill('c', ['b']),
    ]
    const gaps: SkillGap[] = [
      { skillId: 'a', type: 'learn' },
      { skillId: 'b', type: 'learn' },
      { skillId: 'c', type: 'learn' },
    ]

    const potentials = computeAllUnlockPotentials(gaps, skills)
    expect(potentials.size).toBe(3)
    expect(potentials.has('a')).toBe(true)
    expect(potentials.has('b')).toBe(true)
    expect(potentials.has('c')).toBe(true)
  })

  it('correctly distinguishes unlock potential for each skill', () => {
    const skills = [
      makeSkill('a'),
      makeSkill('b', ['a']),
      makeSkill('c', ['a']),
      makeSkill('d', ['b', 'c']),
    ]
    const gaps: SkillGap[] = [
      { skillId: 'a', type: 'learn' },
      { skillId: 'b', type: 'learn' },
      { skillId: 'c', type: 'learn' },
      { skillId: 'd', type: 'learn' },
    ]

    const potentials = computeAllUnlockPotentials(gaps, skills)

    // a unlocks b, c, d (transitiveCount = 3)
    expect(potentials.get('a')!.transitiveCount).toBe(3)
    // b unlocks d (transitiveCount = 1)
    expect(potentials.get('b')!.transitiveCount).toBe(1)
    // c unlocks d (transitiveCount = 1)
    expect(potentials.get('c')!.transitiveCount).toBe(1)
    // d unlocks nothing (transitiveCount = 0)
    expect(potentials.get('d')!.transitiveCount).toBe(0)
  })
})
