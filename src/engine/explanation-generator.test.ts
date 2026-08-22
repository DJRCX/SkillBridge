import { describe, it, expect } from 'vitest'
import { generateExplanation, buildSkillNamesMap, type ExplanationContext } from './explanation-generator'
import type { Skill, UnlockInfo } from './types'

function makeSkill(id: string, name: string, prerequisites: string[] = []): Skill {
  return {
    id,
    name,
    description: `Description for ${id}`,
    prerequisites,
    resources: {
      learn: { title: 'Learn', url: 'https://example.com/learn', provider: 'Test', type: 'tutorial', description: 'Learn resource' },
      strengthen: { title: 'Strengthen', url: 'https://example.com/strengthen', provider: 'Test', type: 'docs', description: 'Strengthen resource' },
    },
  }
}

function makeContext(overrides: Partial<ExplanationContext> = {}): ExplanationContext {
  return {
    skillId: 'test-skill',
    gapType: 'learn',
    unlockInfo: { directDependents: [], transitiveCount: 0 },
    roleName: 'Frontend Developer',
    skillNames: new Map(),
    ...overrides,
  }
}

describe('generateExplanation', () => {
  describe('Learn skill with one direct dependent', () => {
    it('names the single direct dependent and shows unlock count', () => {
      const skillNames = new Map([['react', 'React Fundamentals']])
      const unlockInfo: UnlockInfo = {
        directDependents: ['react'],
        transitiveCount: 1,
      }
      const ctx = makeContext({ gapType: 'learn', unlockInfo, skillNames })
      const explanation = generateExplanation(ctx)

      expect(explanation).toBe(
        'Recommended next because React Fundamentals directly require it. Learning this unlocks 1 skill(s) in your path.'
      )
    })
  })

  describe('Learn skill with multiple direct dependents', () => {
    it('names all direct dependents and shows total unlock count', () => {
      const skillNames = new Map([
        ['css', 'CSS Fundamentals'],
        ['js', 'JavaScript Fundamentals'],
      ])
      const unlockInfo: UnlockInfo = {
        directDependents: ['css', 'js'],
        transitiveCount: 4,
      }
      const ctx = makeContext({ gapType: 'learn', unlockInfo, skillNames })
      const explanation = generateExplanation(ctx)

      expect(explanation).toBe(
        'Recommended next because CSS Fundamentals and JavaScript Fundamentals directly require it. Learning this unlocks 4 skill(s) in your path.'
      )
    })

    it('formats three or more dependents with commas and "and"', () => {
      const skillNames = new Map([
        ['a', 'Alpha'],
        ['b', 'Beta'],
        ['c', 'Charlie'],
      ])
      const unlockInfo: UnlockInfo = {
        directDependents: ['a', 'b', 'c'],
        transitiveCount: 5,
      }
      const ctx = makeContext({ gapType: 'learn', unlockInfo, skillNames })
      const explanation = generateExplanation(ctx)

      expect(explanation).toBe(
        'Recommended next because Alpha, Beta, and Charlie directly require it. Learning this unlocks 5 skill(s) in your path.'
      )
    })
  })

  describe('transitive-only dependents are NOT named', () => {
    it('only names direct dependents even when transitive count is higher', () => {
      // Scenario: html → js → react → testing
      // html's direct dependent is js only
      // transitive count is 3 (js, react, testing)
      const skillNames = new Map([
        ['js', 'JavaScript'],
        ['react', 'React'],
        ['testing', 'Testing'],
      ])
      const unlockInfo: UnlockInfo = {
        directDependents: ['js'], // Only js directly requires html
        transitiveCount: 3, // js, react, testing are all downstream
      }
      const ctx = makeContext({ gapType: 'learn', unlockInfo, skillNames })
      const explanation = generateExplanation(ctx)

      // Should name only JavaScript, not React or Testing
      expect(explanation).toContain('JavaScript')
      expect(explanation).not.toContain('React')
      expect(explanation).not.toContain('Testing')
      expect(explanation).toContain('3 skill(s)')
    })
  })

  describe('Strengthen skill with direct dependents', () => {
    it('states familiarity and names direct dependents', () => {
      const skillNames = new Map([
        ['react', 'React Fundamentals'],
        ['node', 'Node.js'],
      ])
      const unlockInfo: UnlockInfo = {
        directDependents: ['react', 'node'],
        transitiveCount: 3,
      }
      const ctx = makeContext({ gapType: 'strengthen', unlockInfo, skillNames })
      const explanation = generateExplanation(ctx)

      expect(explanation).toBe(
        "You're familiar with this. Strengthening it directly supports React Fundamentals and Node.js which build on it."
      )
    })

    it('works with a single direct dependent', () => {
      const skillNames = new Map([['b', 'Beta Skill']])
      const unlockInfo: UnlockInfo = {
        directDependents: ['b'],
        transitiveCount: 1,
      }
      const ctx = makeContext({ gapType: 'strengthen', unlockInfo, skillNames })
      const explanation = generateExplanation(ctx)

      expect(explanation).toBe(
        "You're familiar with this. Strengthening it directly supports Beta Skill which build on it."
      )
    })
  })

  describe('Terminal skill (no direct dependents)', () => {
    it('Learn terminal: states it is a core requirement', () => {
      const unlockInfo: UnlockInfo = { directDependents: [], transitiveCount: 0 }
      const ctx = makeContext({ gapType: 'learn', unlockInfo, roleName: 'Backend Developer' })
      const explanation = generateExplanation(ctx)

      expect(explanation).toBe('A core requirement for Backend Developer.')
    })

    it('Strengthen terminal: states familiarity and core requirement', () => {
      const unlockInfo: UnlockInfo = { directDependents: [], transitiveCount: 0 }
      const ctx = makeContext({ gapType: 'strengthen', unlockInfo, roleName: 'Data Analyst' })
      const explanation = generateExplanation(ctx)

      expect(explanation).toBe("You're familiar with this. A core requirement for Data Analyst.")
    })
  })

  describe('zero downstream dependencies', () => {
    it('Learn skill with no dependents produces terminal explanation', () => {
      const unlockInfo: UnlockInfo = { directDependents: [], transitiveCount: 0 }
      const ctx = makeContext({ gapType: 'learn', unlockInfo, roleName: 'Frontend Developer' })
      const explanation = generateExplanation(ctx)

      expect(explanation).toBe('A core requirement for Frontend Developer.')
    })
  })

  describe('mixed direct and transitive dependency graph', () => {
    it('correctly handles a complex graph scenario', () => {
      // Scenario: html has direct deps css and js, which each lead to react, then testing
      // html directDependents: [css, js]
      // html transitiveCount: 4 (css, js, react, testing)
      const skillNames = new Map([
        ['html', 'HTML'],
        ['css', 'CSS'],
        ['js', 'JavaScript'],
        ['react', 'React'],
        ['testing', 'Testing'],
      ])
      const unlockInfo: UnlockInfo = {
        directDependents: ['css', 'js'],
        transitiveCount: 4,
      }
      const ctx = makeContext({ gapType: 'learn', unlockInfo, skillNames })
      const explanation = generateExplanation(ctx)

      // Names only css and js (direct), not react or testing (transitive)
      expect(explanation).toContain('CSS')
      expect(explanation).toContain('JavaScript')
      expect(explanation).not.toContain('React')
      expect(explanation).not.toContain('Testing')
      expect(explanation).toContain('4 skill(s)')
    })
  })

  describe('deterministic output', () => {
    it('produces identical output for identical input across multiple calls', () => {
      const skillNames = new Map([
        ['b', 'Beta'],
        ['c', 'Charlie'],
      ])
      const unlockInfo: UnlockInfo = {
        directDependents: ['b', 'c'],
        transitiveCount: 3,
      }
      const ctx = makeContext({ gapType: 'learn', unlockInfo, skillNames })

      const result1 = generateExplanation(ctx)
      const result2 = generateExplanation(ctx)
      const result3 = generateExplanation(ctx)

      expect(result1).toBe(result2)
      expect(result2).toBe(result3)
    })
  })

  describe('edge case: skill name fallback', () => {
    it('uses skill ID as fallback when name is not in the map', () => {
      const skillNames = new Map<string, string>() // Empty map
      const unlockInfo: UnlockInfo = {
        directDependents: ['unknown-skill'],
        transitiveCount: 1,
      }
      const ctx = makeContext({ gapType: 'learn', unlockInfo, skillNames })
      const explanation = generateExplanation(ctx)

      expect(explanation).toContain('unknown-skill')
    })
  })
})

describe('buildSkillNamesMap', () => {
  it('builds a map from skill ID to display name', () => {
    const skills = [
      makeSkill('html', 'HTML Fundamentals'),
      makeSkill('css', 'CSS Fundamentals'),
    ]
    const map = buildSkillNamesMap(skills)

    expect(map.get('html')).toBe('HTML Fundamentals')
    expect(map.get('css')).toBe('CSS Fundamentals')
    expect(map.size).toBe(2)
  })
})
