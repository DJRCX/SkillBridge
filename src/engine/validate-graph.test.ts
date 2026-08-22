import { describe, it, expect } from 'vitest'
import { validateGraph } from './validate-graph'
import type { SkillGraph, Skill, Role } from './types'

// --- Helpers ---

function makeResource(overrides: Partial<{ title: string; url: string; provider: string; type: string; description: string }> = {}) {
  return {
    title: overrides.title ?? 'Test Resource',
    url: overrides.url ?? 'https://example.com/resource',
    provider: overrides.provider ?? 'Test Provider',
    type: overrides.type ?? 'tutorial',
    description: overrides.description ?? 'A test resource',
  }
}

function makeSkill(id: string, prerequisites: string[] = []): Skill {
  return {
    id,
    name: `Skill ${id}`,
    description: `Description for ${id}`,
    prerequisites,
    resources: {
      learn: makeResource() as Skill['resources']['learn'],
      strengthen: makeResource({ title: 'Strengthen Resource', url: 'https://example.com/strengthen' }) as Skill['resources']['strengthen'],
    },
  }
}

function makeRole(id: string, skillIds: string[]): Role {
  return {
    id,
    name: `Role ${id}`,
    track: 'Test Track',
    description: `Description for role ${id}`,
    skills: skillIds,
  }
}

function makeValidGraph(): SkillGraph {
  return {
    roles: [makeRole('test-role', ['skill-a', 'skill-b', 'skill-c'])],
    skills: [
      makeSkill('skill-a', []),
      makeSkill('skill-b', ['skill-a']),
      makeSkill('skill-c', ['skill-b']),
    ],
  }
}

// --- Tests ---

describe('validateGraph', () => {
  describe('valid data', () => {
    it('passes with a valid graph', () => {
      const result = validateGraph(makeValidGraph())
      expect(result.valid).toBe(true)
      expect(result.errors).toHaveLength(0)
    })

    it('passes with multiple roles sharing skills', () => {
      const graph: SkillGraph = {
        roles: [
          makeRole('role-a', ['skill-a', 'skill-b']),
          makeRole('role-b', ['skill-a', 'skill-c']),
        ],
        skills: [
          makeSkill('skill-a', []),
          makeSkill('skill-b', ['skill-a']),
          makeSkill('skill-c', ['skill-a']),
        ],
      }
      const result = validateGraph(graph)
      expect(result.valid).toBe(true)
    })

    it('passes with skills that have no prerequisites', () => {
      const graph: SkillGraph = {
        roles: [makeRole('role-a', ['skill-a', 'skill-b'])],
        skills: [makeSkill('skill-a', []), makeSkill('skill-b', [])],
      }
      const result = validateGraph(graph)
      expect(result.valid).toBe(true)
    })

    it('passes with an empty roles array and empty skills array', () => {
      const graph: SkillGraph = { roles: [], skills: [] }
      const result = validateGraph(graph)
      expect(result.valid).toBe(true)
    })
  })

  describe('missing top-level fields', () => {
    it('fails when roles is not an array', () => {
      const result = validateGraph({ roles: 'not-array', skills: [] } as unknown as SkillGraph)
      expect(result.valid).toBe(false)
      expect(result.errors).toContainEqual(
        expect.objectContaining({ type: 'missing-field', message: expect.stringContaining('roles') })
      )
    })

    it('fails when skills is not an array', () => {
      const result = validateGraph({ roles: [], skills: null } as unknown as SkillGraph)
      expect(result.valid).toBe(false)
      expect(result.errors).toContainEqual(
        expect.objectContaining({ type: 'missing-field', message: expect.stringContaining('skills') })
      )
    })
  })

  describe('skill field validation', () => {
    it('fails when a skill is missing an id', () => {
      const graph: SkillGraph = {
        roles: [],
        skills: [{ ...makeSkill('test'), id: '' }],
      }
      const result = validateGraph(graph)
      expect(result.valid).toBe(false)
      expect(result.errors).toContainEqual(
        expect.objectContaining({ type: 'missing-field', message: expect.stringContaining('id') })
      )
    })

    it('fails when a skill is missing a name', () => {
      const graph: SkillGraph = {
        roles: [],
        skills: [{ ...makeSkill('test'), name: '' }],
      }
      const result = validateGraph(graph)
      expect(result.valid).toBe(false)
      expect(result.errors).toContainEqual(
        expect.objectContaining({ type: 'missing-field', message: expect.stringContaining('name') })
      )
    })

    it('fails when a skill is missing a description', () => {
      const graph: SkillGraph = {
        roles: [],
        skills: [{ ...makeSkill('test'), description: '' }],
      }
      const result = validateGraph(graph)
      expect(result.valid).toBe(false)
      expect(result.errors).toContainEqual(
        expect.objectContaining({ type: 'missing-field', message: expect.stringContaining('description') })
      )
    })

    it('fails on duplicate skill IDs', () => {
      const graph: SkillGraph = {
        roles: [],
        skills: [makeSkill('duplicate'), makeSkill('duplicate')],
      }
      const result = validateGraph(graph)
      expect(result.valid).toBe(false)
      expect(result.errors).toContainEqual(
        expect.objectContaining({ type: 'duplicate-skill-id', message: expect.stringContaining('duplicate') })
      )
    })
  })

  describe('resource validation', () => {
    it('fails when learn resource is missing', () => {
      const skill = makeSkill('test')
      ;(skill.resources as unknown as Record<string, unknown>).learn = null
      const graph: SkillGraph = { roles: [], skills: [skill] }
      const result = validateGraph(graph)
      expect(result.valid).toBe(false)
      expect(result.errors).toContainEqual(
        expect.objectContaining({ type: 'missing-resource', message: expect.stringContaining('learn') })
      )
    })

    it('fails when strengthen resource is missing', () => {
      const skill = makeSkill('test')
      ;(skill.resources as unknown as Record<string, unknown>).strengthen = undefined
      const graph: SkillGraph = { roles: [], skills: [skill] }
      const result = validateGraph(graph)
      expect(result.valid).toBe(false)
      expect(result.errors).toContainEqual(
        expect.objectContaining({ type: 'missing-resource', message: expect.stringContaining('strengthen') })
      )
    })

    it('fails when resource URL is empty', () => {
      const skill = makeSkill('test')
      skill.resources.learn = { ...skill.resources.learn, url: '' }
      const graph: SkillGraph = { roles: [], skills: [skill] }
      const result = validateGraph(graph)
      expect(result.valid).toBe(false)
      expect(result.errors).toContainEqual(
        expect.objectContaining({
          type: 'missing-resource-url',
          message: expect.stringContaining('test'),
        })
      )
    })

    it('fails when resource type is invalid', () => {
      const skill = makeSkill('test')
      ;(skill.resources.learn as unknown as Record<string, unknown>).type = 'video'
      const graph: SkillGraph = { roles: [], skills: [skill] }
      const result = validateGraph(graph)
      expect(result.valid).toBe(false)
      expect(result.errors).toContainEqual(
        expect.objectContaining({
          type: 'invalid-resource-type',
          message: expect.stringContaining('video'),
        })
      )
    })

    it('fails when resource title is missing', () => {
      const skill = makeSkill('test')
      skill.resources.learn = { ...skill.resources.learn, title: '' }
      const graph: SkillGraph = { roles: [], skills: [skill] }
      const result = validateGraph(graph)
      expect(result.valid).toBe(false)
      expect(result.errors).toContainEqual(
        expect.objectContaining({ type: 'missing-field', message: expect.stringContaining('title') })
      )
    })

    it('fails when resource provider is missing', () => {
      const skill = makeSkill('test')
      skill.resources.strengthen = { ...skill.resources.strengthen, provider: '' }
      const graph: SkillGraph = { roles: [], skills: [skill] }
      const result = validateGraph(graph)
      expect(result.valid).toBe(false)
      expect(result.errors).toContainEqual(
        expect.objectContaining({ type: 'missing-field', message: expect.stringContaining('provider') })
      )
    })

    it('fails when resource description is missing', () => {
      const skill = makeSkill('test')
      skill.resources.learn = { ...skill.resources.learn, description: '' }
      const graph: SkillGraph = { roles: [], skills: [skill] }
      const result = validateGraph(graph)
      expect(result.valid).toBe(false)
      expect(result.errors).toContainEqual(
        expect.objectContaining({ type: 'missing-field', message: expect.stringContaining('description') })
      )
    })
  })

  describe('role validation', () => {
    it('fails when a role is missing an id', () => {
      const graph: SkillGraph = {
        roles: [{ ...makeRole('test', []), id: '' }],
        skills: [],
      }
      const result = validateGraph(graph)
      expect(result.valid).toBe(false)
      expect(result.errors).toContainEqual(
        expect.objectContaining({ type: 'missing-field', message: expect.stringContaining('id') })
      )
    })

    it('fails when a role is missing a name', () => {
      const graph: SkillGraph = {
        roles: [{ ...makeRole('test', []), name: '' }],
        skills: [],
      }
      const result = validateGraph(graph)
      expect(result.valid).toBe(false)
      expect(result.errors).toContainEqual(
        expect.objectContaining({ type: 'missing-field', message: expect.stringContaining('name') })
      )
    })

    it('fails when a role is missing a track', () => {
      const graph: SkillGraph = {
        roles: [{ ...makeRole('test', []), track: '' }],
        skills: [],
      }
      const result = validateGraph(graph)
      expect(result.valid).toBe(false)
      expect(result.errors).toContainEqual(
        expect.objectContaining({ type: 'missing-field', message: expect.stringContaining('track') })
      )
    })

    it('fails when a role is missing a description', () => {
      const graph: SkillGraph = {
        roles: [{ ...makeRole('test', []), description: '' }],
        skills: [],
      }
      const result = validateGraph(graph)
      expect(result.valid).toBe(false)
      expect(result.errors).toContainEqual(
        expect.objectContaining({ type: 'missing-field', message: expect.stringContaining('description') })
      )
    })

    it('fails on duplicate role IDs', () => {
      const graph: SkillGraph = {
        roles: [makeRole('dup-role', []), makeRole('dup-role', [])],
        skills: [],
      }
      const result = validateGraph(graph)
      expect(result.valid).toBe(false)
      expect(result.errors).toContainEqual(
        expect.objectContaining({ type: 'duplicate-role-id', message: expect.stringContaining('dup-role') })
      )
    })

    it('fails when a role references a non-existent skill', () => {
      const graph: SkillGraph = {
        roles: [makeRole('test-role', ['nonexistent-skill'])],
        skills: [makeSkill('other-skill')],
      }
      const result = validateGraph(graph)
      expect(result.valid).toBe(false)
      expect(result.errors).toContainEqual(
        expect.objectContaining({
          type: 'invalid-skill-reference',
          message: expect.stringMatching(/test-role.*nonexistent-skill/),
        })
      )
    })
  })

  describe('role prerequisite integrity', () => {
    it('fails when a prerequisite is not in the role skill list', () => {
      const graph: SkillGraph = {
        roles: [makeRole('test-role', ['skill-b'])], // skill-b requires skill-a, but skill-a not in role
        skills: [
          makeSkill('skill-a', []),
          makeSkill('skill-b', ['skill-a']),
        ],
      }
      const result = validateGraph(graph)
      expect(result.valid).toBe(false)
      expect(result.errors).toContainEqual(
        expect.objectContaining({
          type: 'role-prerequisite-integrity',
          message: expect.stringMatching(/test-role.*skill-b.*skill-a/),
        })
      )
    })

    it('passes when all prerequisites are in the role skill list', () => {
      const graph: SkillGraph = {
        roles: [makeRole('test-role', ['skill-a', 'skill-b'])],
        skills: [
          makeSkill('skill-a', []),
          makeSkill('skill-b', ['skill-a']),
        ],
      }
      const result = validateGraph(graph)
      expect(result.valid).toBe(true)
    })

    it('identifies the specific role and skills involved in the violation', () => {
      const graph: SkillGraph = {
        roles: [
          makeRole('role-alpha', ['skill-x', 'skill-y']),
          makeRole('role-beta', ['skill-y']), // skill-y requires skill-x, not included here
        ],
        skills: [
          makeSkill('skill-x', []),
          makeSkill('skill-y', ['skill-x']),
        ],
      }
      const result = validateGraph(graph)
      expect(result.valid).toBe(false)

      // Only role-beta should have the violation
      const integrityErrors = result.errors.filter((e) => e.type === 'role-prerequisite-integrity')
      expect(integrityErrors).toHaveLength(1)
      expect(integrityErrors[0].message).toContain('role-beta')
      expect(integrityErrors[0].message).toContain('skill-y')
      expect(integrityErrors[0].message).toContain('skill-x')
    })
  })

  describe('prerequisite reference validation', () => {
    it('fails when a prerequisite references a non-existent skill', () => {
      const graph: SkillGraph = {
        roles: [],
        skills: [makeSkill('skill-a', ['ghost-skill'])],
      }
      const result = validateGraph(graph)
      expect(result.valid).toBe(false)
      expect(result.errors).toContainEqual(
        expect.objectContaining({
          type: 'invalid-prerequisite-reference',
          message: expect.stringMatching(/skill-a.*ghost-skill/),
        })
      )
    })

    it('identifies the skill with the bad prerequisite', () => {
      const graph: SkillGraph = {
        roles: [],
        skills: [
          makeSkill('valid-skill', []),
          makeSkill('broken-skill', ['missing-prereq']),
        ],
      }
      const result = validateGraph(graph)
      const prereqErrors = result.errors.filter((e) => e.type === 'invalid-prerequisite-reference')
      expect(prereqErrors).toHaveLength(1)
      expect(prereqErrors[0].message).toContain('broken-skill')
      expect(prereqErrors[0].message).toContain('missing-prereq')
    })
  })

  describe('cycle detection', () => {
    it('detects a simple two-node cycle', () => {
      const graph: SkillGraph = {
        roles: [],
        skills: [
          makeSkill('skill-a', ['skill-b']),
          makeSkill('skill-b', ['skill-a']),
        ],
      }
      const result = validateGraph(graph)
      expect(result.valid).toBe(false)
      expect(result.errors).toContainEqual(
        expect.objectContaining({ type: 'cycle-detected' })
      )
    })

    it('detects a three-node cycle', () => {
      const graph: SkillGraph = {
        roles: [],
        skills: [
          makeSkill('skill-a', ['skill-c']),
          makeSkill('skill-b', ['skill-a']),
          makeSkill('skill-c', ['skill-b']),
        ],
      }
      const result = validateGraph(graph)
      expect(result.valid).toBe(false)
      const cycleErrors = result.errors.filter((e) => e.type === 'cycle-detected')
      expect(cycleErrors.length).toBeGreaterThan(0)
      // The error message should show the cycle path
      expect(cycleErrors[0].message).toContain('→')
    })

    it('detects a self-referencing skill', () => {
      const graph: SkillGraph = {
        roles: [],
        skills: [makeSkill('skill-a', ['skill-a'])],
      }
      const result = validateGraph(graph)
      expect(result.valid).toBe(false)
      expect(result.errors).toContainEqual(
        expect.objectContaining({
          type: 'cycle-detected',
          message: expect.stringContaining('skill-a'),
        })
      )
    })

    it('does not report a cycle for a valid DAG', () => {
      const graph: SkillGraph = {
        roles: [],
        skills: [
          makeSkill('a', []),
          makeSkill('b', ['a']),
          makeSkill('c', ['a']),
          makeSkill('d', ['b', 'c']),
        ],
      }
      const result = validateGraph(graph)
      const cycleErrors = result.errors.filter((e) => e.type === 'cycle-detected')
      expect(cycleErrors).toHaveLength(0)
    })

    it('includes the cycle path in the error message', () => {
      const graph: SkillGraph = {
        roles: [],
        skills: [
          makeSkill('html', ['react']),
          makeSkill('css', ['html']),
          makeSkill('react', ['css']),
        ],
      }
      const result = validateGraph(graph)
      const cycleErrors = result.errors.filter((e) => e.type === 'cycle-detected')
      expect(cycleErrors.length).toBeGreaterThan(0)
      // Should contain all three skills in the cycle
      const msg = cycleErrors.map((e) => e.message).join(' ')
      expect(msg).toContain('html')
      expect(msg).toContain('css')
      expect(msg).toContain('react')
    })
  })

  describe('multiple errors', () => {
    it('reports all errors found, not just the first', () => {
      const graph: SkillGraph = {
        roles: [makeRole('role', ['missing-1', 'missing-2'])],
        skills: [],
      }
      const result = validateGraph(graph)
      expect(result.valid).toBe(false)
      expect(result.errors.length).toBeGreaterThanOrEqual(2)
    })
  })
})
