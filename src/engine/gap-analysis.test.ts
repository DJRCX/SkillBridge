import { describe, it, expect } from 'vitest'
import { analyzeGaps } from './gap-analysis'
import type { Skill, UserAssessment } from './types'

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

describe('analyzeGaps', () => {
  const skills = [
    makeSkill('html'),
    makeSkill('css', ['html']),
    makeSkill('js', ['html']),
    makeSkill('react', ['js', 'css']),
  ]

  const roleSkillIds = ['html', 'css', 'js', 'react']

  it('returns empty array when all skills are comfortable', () => {
    const assessment: UserAssessment = {
      html: 'comfortable',
      css: 'comfortable',
      js: 'comfortable',
      react: 'comfortable',
    }
    const gaps = analyzeGaps(roleSkillIds, skills, assessment)
    expect(gaps).toHaveLength(0)
  })

  it('marks all skills as Learn when all are not-yet', () => {
    const assessment: UserAssessment = {}
    const gaps = analyzeGaps(roleSkillIds, skills, assessment)
    expect(gaps).toHaveLength(4)
    expect(gaps.every((g) => g.type === 'learn')).toBe(true)
  })

  it('marks all skills as Strengthen when all are familiar', () => {
    const assessment: UserAssessment = {
      html: 'familiar',
      css: 'familiar',
      js: 'familiar',
      react: 'familiar',
    }
    const gaps = analyzeGaps(roleSkillIds, skills, assessment)
    expect(gaps).toHaveLength(4)
    expect(gaps.every((g) => g.type === 'strengthen')).toBe(true)
  })

  it('excludes comfortable skills and categorizes others correctly', () => {
    const assessment: UserAssessment = {
      html: 'comfortable',
      css: 'familiar',
      js: 'not-yet',
      react: 'not-yet',
    }
    const gaps = analyzeGaps(roleSkillIds, skills, assessment)
    expect(gaps).toHaveLength(3)
    expect(gaps.find((g) => g.skillId === 'html')).toBeUndefined()
    expect(gaps.find((g) => g.skillId === 'css')).toEqual({ skillId: 'css', type: 'strengthen' })
    expect(gaps.find((g) => g.skillId === 'js')).toEqual({ skillId: 'js', type: 'learn' })
    expect(gaps.find((g) => g.skillId === 'react')).toEqual({ skillId: 'react', type: 'learn' })
  })

  it('treats missing assessment entries as not-yet', () => {
    const assessment: UserAssessment = { html: 'comfortable' }
    const gaps = analyzeGaps(roleSkillIds, skills, assessment)
    expect(gaps).toHaveLength(3)
    expect(gaps.every((g) => g.type === 'learn')).toBe(true)
  })

  it('returns gaps in role skill order', () => {
    const assessment: UserAssessment = {}
    const gaps = analyzeGaps(roleSkillIds, skills, assessment)
    expect(gaps.map((g) => g.skillId)).toEqual(['html', 'css', 'js', 'react'])
  })
})
