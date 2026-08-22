import { describe, it, expect } from 'vitest'
import type { SkillGraph, Proficiency } from './types'

describe('types', () => {
  it('SkillGraph interface accepts valid structure', () => {
    const graph: SkillGraph = {
      roles: [],
      skills: [],
    }
    expect(graph.roles).toEqual([])
    expect(graph.skills).toEqual([])
  })

  it('Proficiency type accepts valid values', () => {
    const values: Proficiency[] = ['not-yet', 'familiar', 'comfortable']
    expect(values).toHaveLength(3)
  })
})
