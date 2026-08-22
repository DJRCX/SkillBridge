import { describe, it, expect } from 'vitest'
import { assignTiers } from './tier-assignment'
import { analyzeGaps } from './gap-analysis'
import type { Skill, UserAssessment, SkillGap } from './types'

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

describe('assignTiers', () => {
  describe('empty and trivial cases', () => {
    it('returns empty array when all skills are comfortable (no gaps)', () => {
      const skills = [makeSkill('a', 'Alpha')]
      const assessment: UserAssessment = { a: 'comfortable' }
      const gaps = analyzeGaps(['a'], skills, assessment)
      const tiers = assignTiers(gaps, skills, assessment)
      expect(tiers).toHaveLength(0)
    })

    it('returns empty array when gaps list is empty', () => {
      const skills = [makeSkill('a', 'Alpha')]
      const assessment: UserAssessment = {}
      const tiers = assignTiers([], skills, assessment)
      expect(tiers).toHaveLength(0)
    })

    it('places a single skill with no prerequisites in Tier 1', () => {
      const skills = [makeSkill('a', 'Alpha')]
      const gaps: SkillGap[] = [{ skillId: 'a', type: 'learn' }]
      const assessment: UserAssessment = { a: 'not-yet' }
      const tiers = assignTiers(gaps, skills, assessment)
      expect(tiers).toHaveLength(1)
      expect(tiers[0].level).toBe(1)
      expect(tiers[0].skills).toHaveLength(1)
      expect(tiers[0].skills[0].skillId).toBe('a')
      expect(tiers[0].skills[0].type).toBe('learn')
    })
  })

  describe('all Not yet', () => {
    it('produces correct tier ordering for a linear chain', () => {
      // a → b → c → d
      const skills = [
        makeSkill('a', 'Alpha'),
        makeSkill('b', 'Beta', ['a']),
        makeSkill('c', 'Charlie', ['b']),
        makeSkill('d', 'Delta', ['c']),
      ]
      const assessment: UserAssessment = {}
      const gaps = analyzeGaps(['a', 'b', 'c', 'd'], skills, assessment)
      const tiers = assignTiers(gaps, skills, assessment)

      expect(tiers).toHaveLength(4)
      expect(tiers[0].skills[0].skillId).toBe('a')
      expect(tiers[1].skills[0].skillId).toBe('b')
      expect(tiers[2].skills[0].skillId).toBe('c')
      expect(tiers[3].skills[0].skillId).toBe('d')
    })

    it('places independent skills in the same tier', () => {
      const skills = [
        makeSkill('a', 'Alpha'),
        makeSkill('b', 'Beta'),
        makeSkill('c', 'Charlie'),
      ]
      const assessment: UserAssessment = {}
      const gaps = analyzeGaps(['a', 'b', 'c'], skills, assessment)
      const tiers = assignTiers(gaps, skills, assessment)

      expect(tiers).toHaveLength(1)
      expect(tiers[0].skills).toHaveLength(3)
    })
  })

  describe('all Familiar', () => {
    it('places all skills in Tier 1 as Strengthen', () => {
      const skills = [
        makeSkill('a', 'Alpha'),
        makeSkill('b', 'Beta', ['a']),
        makeSkill('c', 'Charlie', ['b']),
      ]
      const assessment: UserAssessment = {
        a: 'familiar',
        b: 'familiar',
        c: 'familiar',
      }
      const gaps = analyzeGaps(['a', 'b', 'c'], skills, assessment)
      const tiers = assignTiers(gaps, skills, assessment)

      // All familiar means all prerequisites are satisfied → all in Tier 1
      expect(tiers).toHaveLength(1)
      expect(tiers[0].skills).toHaveLength(3)
      expect(tiers[0].skills.every((s) => s.type === 'strengthen')).toBe(true)
    })
  })

  describe('proficiency semantics', () => {
    it('Familiar satisfies prerequisites for downstream skills', () => {
      // a → b → c; a is Familiar, b and c are Not yet
      const skills = [
        makeSkill('a', 'Alpha'),
        makeSkill('b', 'Beta', ['a']),
        makeSkill('c', 'Charlie', ['b']),
      ]
      const assessment: UserAssessment = {
        a: 'familiar',
        b: 'not-yet',
        c: 'not-yet',
      }
      const gaps = analyzeGaps(['a', 'b', 'c'], skills, assessment)
      const tiers = assignTiers(gaps, skills, assessment)

      // a (Familiar) satisfies prereqs → b can be in Tier 1 alongside a
      // c depends on b which is Not yet → c in Tier 2
      expect(tiers).toHaveLength(2)

      const tier1Ids = tiers[0].skills.map((s) => s.skillId)
      expect(tier1Ids).toContain('a') // Strengthen
      expect(tier1Ids).toContain('b') // Learn — because a satisfies its prereq

      const tier2Ids = tiers[1].skills.map((s) => s.skillId)
      expect(tier2Ids).toContain('c')
    })

    it('Not yet blocks downstream skills', () => {
      // a → b; both Not yet
      const skills = [
        makeSkill('a', 'Alpha'),
        makeSkill('b', 'Beta', ['a']),
      ]
      const assessment: UserAssessment = { a: 'not-yet', b: 'not-yet' }
      const gaps = analyzeGaps(['a', 'b'], skills, assessment)
      const tiers = assignTiers(gaps, skills, assessment)

      expect(tiers).toHaveLength(2)
      expect(tiers[0].skills[0].skillId).toBe('a')
      expect(tiers[1].skills[0].skillId).toBe('b')
    })

    it('Comfortable satisfies prerequisites (skill excluded from path)', () => {
      // a → b; a is Comfortable, b is Not yet
      const skills = [
        makeSkill('a', 'Alpha'),
        makeSkill('b', 'Beta', ['a']),
      ]
      const assessment: UserAssessment = { a: 'comfortable', b: 'not-yet' }
      const gaps = analyzeGaps(['a', 'b'], skills, assessment)
      const tiers = assignTiers(gaps, skills, assessment)

      // a excluded from path, b's prereq (a) satisfied → b in Tier 1
      expect(tiers).toHaveLength(1)
      expect(tiers[0].skills).toHaveLength(1)
      expect(tiers[0].skills[0].skillId).toBe('b')
      expect(tiers[0].skills[0].type).toBe('learn')
    })
  })

  describe('specified test case: JS → React → Testing', () => {
    it('JS Familiar remains Tier 1 Strengthen, React Tier 1 Learn, Testing later tier', () => {
      const skills = [
        makeSkill('javascript', 'JavaScript', []),
        makeSkill('react', 'React', ['javascript']),
        makeSkill('testing', 'Testing', ['react']),
      ]
      const assessment: UserAssessment = {
        javascript: 'familiar',
        react: 'not-yet',
        testing: 'not-yet',
      }
      const gaps = analyzeGaps(['javascript', 'react', 'testing'], skills, assessment)
      const tiers = assignTiers(gaps, skills, assessment)

      // JavaScript is Familiar → satisfies React's prereq
      // React's prereq (javascript) is satisfied → React in Tier 1
      // Testing's prereq (react) is NOT satisfied (not-yet) → Testing in Tier 2

      expect(tiers).toHaveLength(2)

      // Tier 1: JavaScript (Strengthen) and React (Learn)
      const tier1 = tiers[0]
      expect(tier1.level).toBe(1)
      expect(tier1.skills).toHaveLength(2)

      const jsSkill = tier1.skills.find((s) => s.skillId === 'javascript')
      expect(jsSkill).toBeDefined()
      expect(jsSkill!.type).toBe('strengthen')

      const reactSkill = tier1.skills.find((s) => s.skillId === 'react')
      expect(reactSkill).toBeDefined()
      expect(reactSkill!.type).toBe('learn')

      // Tier 2: Testing (Learn)
      const tier2 = tiers[1]
      expect(tier2.level).toBe(2)
      expect(tier2.skills).toHaveLength(1)
      expect(tier2.skills[0].skillId).toBe('testing')
      expect(tier2.skills[0].type).toBe('learn')
    })
  })

  describe('multiple dependency branches', () => {
    it('handles diamond dependencies correctly', () => {
      // a → b, a → c, b → d, c → d
      const skills = [
        makeSkill('a', 'Alpha'),
        makeSkill('b', 'Beta', ['a']),
        makeSkill('c', 'Charlie', ['a']),
        makeSkill('d', 'Delta', ['b', 'c']),
      ]
      const assessment: UserAssessment = {}
      const gaps = analyzeGaps(['a', 'b', 'c', 'd'], skills, assessment)
      const tiers = assignTiers(gaps, skills, assessment)

      expect(tiers).toHaveLength(3)
      expect(tiers[0].skills[0].skillId).toBe('a')

      const tier2Ids = tiers[1].skills.map((s) => s.skillId)
      expect(tier2Ids).toContain('b')
      expect(tier2Ids).toContain('c')

      expect(tiers[2].skills[0].skillId).toBe('d')
    })

    it('handles skills with shared prerequisites', () => {
      // a is prereq for both b and c; b and c are prereqs for d
      const skills = [
        makeSkill('a', 'Alpha'),
        makeSkill('b', 'Beta', ['a']),
        makeSkill('c', 'Charlie', ['a']),
        makeSkill('d', 'Delta', ['b', 'c']),
      ]
      const assessment: UserAssessment = { a: 'familiar' }
      const gaps = analyzeGaps(['a', 'b', 'c', 'd'], skills, assessment)
      const tiers = assignTiers(gaps, skills, assessment)

      // a is Familiar → satisfies b and c's prereqs
      // b and c in Tier 1 alongside a
      // d depends on b and c (both Not yet) → d in Tier 2
      expect(tiers).toHaveLength(2)

      const tier1Ids = tiers[0].skills.map((s) => s.skillId)
      expect(tier1Ids).toContain('a')
      expect(tier1Ids).toContain('b')
      expect(tier1Ids).toContain('c')

      expect(tiers[1].skills[0].skillId).toBe('d')
    })
  })

  describe('transitive dependency chains', () => {
    it('does not assume dependencies must occur in adjacent tiers', () => {
      // a → b → c → d → e; a and c are comfortable
      const skills = [
        makeSkill('a', 'Alpha'),
        makeSkill('b', 'Beta', ['a']),
        makeSkill('c', 'Charlie', ['b']),
        makeSkill('d', 'Delta', ['c']),
        makeSkill('e', 'Echo', ['d']),
      ]
      const assessment: UserAssessment = {
        a: 'comfortable',
        b: 'not-yet',
        c: 'comfortable',
        d: 'not-yet',
        e: 'not-yet',
      }
      const gaps = analyzeGaps(['a', 'b', 'c', 'd', 'e'], skills, assessment)
      const tiers = assignTiers(gaps, skills, assessment)

      // a comfortable → b's prereq satisfied → b in Tier 1
      // c comfortable → d's prereq satisfied → d in Tier 1
      // e depends on d (not-yet) → e in Tier 2
      expect(tiers).toHaveLength(2)

      const tier1Ids = tiers[0].skills.map((s) => s.skillId)
      expect(tier1Ids).toContain('b')
      expect(tier1Ids).toContain('d')

      expect(tiers[1].skills[0].skillId).toBe('e')
    })

    it('handles long chains with mixed proficiencies', () => {
      // a → b → c → d
      // a: familiar, b: not-yet, c: not-yet, d: not-yet
      const skills = [
        makeSkill('a', 'Alpha'),
        makeSkill('b', 'Beta', ['a']),
        makeSkill('c', 'Charlie', ['b']),
        makeSkill('d', 'Delta', ['c']),
      ]
      const assessment: UserAssessment = {
        a: 'familiar',
        b: 'not-yet',
        c: 'not-yet',
        d: 'not-yet',
      }
      const gaps = analyzeGaps(['a', 'b', 'c', 'd'], skills, assessment)
      const tiers = assignTiers(gaps, skills, assessment)

      // a familiar → satisfies b's prereq → a and b in Tier 1
      // c depends on b (not-yet) → c in Tier 2
      // d depends on c (not-yet) → d in Tier 3
      expect(tiers).toHaveLength(3)

      const tier1Ids = tiers[0].skills.map((s) => s.skillId)
      expect(tier1Ids).toContain('a')
      expect(tier1Ids).toContain('b')

      expect(tiers[1].skills[0].skillId).toBe('c')
      expect(tiers[2].skills[0].skillId).toBe('d')
    })
  })

  describe('prerequisite satisfaction across multiple tiers', () => {
    it('a skill blocked by Tier 1 moves to Tier 2 after Tier 1 resolves', () => {
      const skills = [
        makeSkill('a', 'Alpha'),
        makeSkill('b', 'Beta', ['a']),
      ]
      const assessment: UserAssessment = { a: 'not-yet', b: 'not-yet' }
      const gaps = analyzeGaps(['a', 'b'], skills, assessment)
      const tiers = assignTiers(gaps, skills, assessment)

      expect(tiers).toHaveLength(2)
      expect(tiers[0].skills[0].skillId).toBe('a')
      expect(tiers[1].skills[0].skillId).toBe('b')
    })

    it('skill with multiple prerequisites waits for all to be resolved', () => {
      // d requires both b and c; b requires a
      const skills = [
        makeSkill('a', 'Alpha'),
        makeSkill('b', 'Beta', ['a']),
        makeSkill('c', 'Charlie'),
        makeSkill('d', 'Delta', ['b', 'c']),
      ]
      const assessment: UserAssessment = {}
      const gaps = analyzeGaps(['a', 'b', 'c', 'd'], skills, assessment)
      const tiers = assignTiers(gaps, skills, assessment)

      // Tier 1: a, c (no prereqs)
      // Tier 2: b (requires a, resolved in Tier 1)
      // Tier 3: d (requires b from Tier 2 and c from Tier 1)
      expect(tiers).toHaveLength(3)

      const tier1Ids = tiers[0].skills.map((s) => s.skillId)
      expect(tier1Ids).toContain('a')
      expect(tier1Ids).toContain('c')

      expect(tiers[1].skills[0].skillId).toBe('b')
      expect(tiers[2].skills[0].skillId).toBe('d')
    })
  })

  describe('within-tier ordering', () => {
    it('sorts by unlock potential descending', () => {
      // a has 3 transitive downstream, b has 1, c has 0
      // a → d, a → e, a → f (direct)
      // b → g (direct)
      // c has nothing downstream
      const skills = [
        makeSkill('a', 'Alpha'),
        makeSkill('b', 'Beta'),
        makeSkill('c', 'Charlie'),
        makeSkill('d', 'Delta', ['a']),
        makeSkill('e', 'Echo', ['a']),
        makeSkill('f', 'Foxtrot', ['a']),
        makeSkill('g', 'Golf', ['b']),
      ]
      const assessment: UserAssessment = {}
      const gaps = analyzeGaps(
        ['a', 'b', 'c', 'd', 'e', 'f', 'g'],
        skills,
        assessment
      )
      const tiers = assignTiers(gaps, skills, assessment)

      // Tier 1: a (unlock 3), b (unlock 1), c (unlock 0)
      const tier1 = tiers[0]
      expect(tier1.skills[0].skillId).toBe('a') // highest unlock
      expect(tier1.skills[1].skillId).toBe('b') // second highest
      expect(tier1.skills[2].skillId).toBe('c') // lowest
    })

    it('uses alphabetical name as tiebreaker when unlock potential is equal', () => {
      // Three independent skills with no downstream, same unlock potential (0)
      const skills = [
        makeSkill('z-skill', 'Zebra'),
        makeSkill('a-skill', 'Alpha'),
        makeSkill('m-skill', 'Mango'),
      ]
      const assessment: UserAssessment = {}
      const gaps = analyzeGaps(['z-skill', 'a-skill', 'm-skill'], skills, assessment)
      const tiers = assignTiers(gaps, skills, assessment)

      expect(tiers).toHaveLength(1)
      const names = tiers[0].skills.map((s) => s.skillId)
      // Alphabetical by name: Alpha, Mango, Zebra
      expect(names).toEqual(['a-skill', 'm-skill', 'z-skill'])
    })

    it('is deterministic across multiple calls', () => {
      const skills = [
        makeSkill('x', 'X-ray'),
        makeSkill('y', 'Yankee'),
        makeSkill('z', 'Zulu'),
        makeSkill('w', 'Whiskey', ['x', 'y']),
      ]
      const assessment: UserAssessment = {}
      const gaps = analyzeGaps(['x', 'y', 'z', 'w'], skills, assessment)

      const tiers1 = assignTiers(gaps, skills, assessment)
      const tiers2 = assignTiers(gaps, skills, assessment)
      const tiers3 = assignTiers(gaps, skills, assessment)

      expect(tiers1).toEqual(tiers2)
      expect(tiers2).toEqual(tiers3)
    })
  })

  describe('independent skills mixed with dependent skills', () => {
    it('independent skills always appear in Tier 1 regardless of other dependencies', () => {
      const skills = [
        makeSkill('git', 'Version Control'),
        makeSkill('html', 'HTML'),
        makeSkill('css', 'CSS', ['html']),
        makeSkill('js', 'JavaScript', ['html']),
        makeSkill('react', 'React', ['js', 'css']),
      ]
      const assessment: UserAssessment = {}
      const gaps = analyzeGaps(['git', 'html', 'css', 'js', 'react'], skills, assessment)
      const tiers = assignTiers(gaps, skills, assessment)

      // Tier 1: git (no prereqs), html (no prereqs)
      const tier1Ids = tiers[0].skills.map((s) => s.skillId)
      expect(tier1Ids).toContain('git')
      expect(tier1Ids).toContain('html')
      // html has higher unlock potential (css, js, react downstream) than git (0)
      expect(tiers[0].skills[0].skillId).toBe('html')
    })
  })

  describe('gap type preservation', () => {
    it('preserves Learn vs Strengthen type through tier assignment', () => {
      const skills = [
        makeSkill('a', 'Alpha'),
        makeSkill('b', 'Beta', ['a']),
        makeSkill('c', 'Charlie', ['a']),
      ]
      const assessment: UserAssessment = {
        a: 'familiar',
        b: 'not-yet',
        c: 'familiar',
      }
      const gaps = analyzeGaps(['a', 'b', 'c'], skills, assessment)
      const tiers = assignTiers(gaps, skills, assessment)

      // All should be in Tier 1 (a familiar satisfies prereqs for b and c)
      expect(tiers).toHaveLength(1)

      const aSkill = tiers[0].skills.find((s) => s.skillId === 'a')
      expect(aSkill!.type).toBe('strengthen')

      const bSkill = tiers[0].skills.find((s) => s.skillId === 'b')
      expect(bSkill!.type).toBe('learn')

      const cSkill = tiers[0].skills.find((s) => s.skillId === 'c')
      expect(cSkill!.type).toBe('strengthen')
    })
  })
})
