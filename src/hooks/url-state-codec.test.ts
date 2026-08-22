import { describe, it, expect } from 'vitest'
import { encodeUrlState, decodeUrlState } from './url-state-codec'
import type { UserAssessment } from '../engine/types'

const VALID_ROLES = new Set(['frontend-developer', 'backend-developer', 'data-analyst'])
const VALID_SKILLS = new Set(['html', 'css', 'javascript', 'react', 'git', 'python', 'sql'])

describe('encodeUrlState', () => {
  it('encodes a role with no proficiency overrides', () => {
    const result = encodeUrlState('frontend-developer', {})
    expect(result).toBe('#role=frontend-developer')
  })

  it('encodes non-default proficiencies only', () => {
    const assessment: UserAssessment = {
      html: 'comfortable',
      css: 'familiar',
      javascript: 'not-yet', // Should be omitted (default)
    }
    const result = encodeUrlState('frontend-developer', assessment)
    expect(result).toContain('role=frontend-developer')
    expect(result).toContain('css=familiar')
    expect(result).toContain('html=comfortable')
    expect(result).not.toContain('javascript')
  })

  it('returns empty string when roleId is null', () => {
    const result = encodeUrlState(null, { html: 'comfortable' })
    expect(result).toBe('')
  })

  it('produces deterministic output regardless of object key order', () => {
    const assessment1: UserAssessment = { html: 'comfortable', css: 'familiar' }
    const assessment2: UserAssessment = { css: 'familiar', html: 'comfortable' }

    const result1 = encodeUrlState('frontend-developer', assessment1)
    const result2 = encodeUrlState('frontend-developer', assessment2)

    expect(result1).toBe(result2)
  })

  it('sorts skill IDs alphabetically in the encoded output', () => {
    const assessment: UserAssessment = {
      react: 'familiar',
      css: 'comfortable',
      html: 'familiar',
    }
    const result = encodeUrlState('frontend-developer', assessment)
    const parts = result.slice(1).split('&') // Remove # and split
    // First part is role, then skills in alphabetical order
    expect(parts[0]).toBe('role=frontend-developer')
    expect(parts[1]).toBe('css=comfortable')
    expect(parts[2]).toBe('html=familiar')
    expect(parts[3]).toBe('react=familiar')
  })

  it('encodes special characters in IDs', () => {
    const result = encodeUrlState('front end', { 'my skill': 'familiar' })
    expect(result).toContain('role=front%20end')
    expect(result).toContain('my%20skill=familiar')
  })
})

describe('decodeUrlState', () => {
  describe('valid state', () => {
    it('decodes a role with no proficiency parameters', () => {
      const result = decodeUrlState('#role=frontend-developer', VALID_ROLES, VALID_SKILLS)
      expect(result.roleId).toBe('frontend-developer')
      expect(result.assessment).toEqual({})
    })

    it('decodes role with proficiency parameters', () => {
      const hash = '#role=frontend-developer&html=comfortable&css=familiar'
      const result = decodeUrlState(hash, VALID_ROLES, VALID_SKILLS)

      expect(result.roleId).toBe('frontend-developer')
      expect(result.assessment).toEqual({
        html: 'comfortable',
        css: 'familiar',
      })
    })

    it('omits not-yet values from the decoded assessment', () => {
      const hash = '#role=frontend-developer&html=not-yet&css=familiar'
      const result = decodeUrlState(hash, VALID_ROLES, VALID_SKILLS)

      // not-yet is the default, so it should not appear in assessment
      expect(result.assessment).toEqual({ css: 'familiar' })
      expect('html' in result.assessment).toBe(false)
    })
  })

  describe('default/not-yet values', () => {
    it('treats missing skills as not-yet (not included in assessment)', () => {
      const hash = '#role=frontend-developer'
      const result = decodeUrlState(hash, VALID_ROLES, VALID_SKILLS)
      expect(result.assessment).toEqual({})
    })
  })

  describe('unknown role', () => {
    it('returns null roleId for unknown role', () => {
      const hash = '#role=unknown-role&html=comfortable'
      const result = decodeUrlState(hash, VALID_ROLES, VALID_SKILLS)
      expect(result.roleId).toBeNull()
      expect(result.assessment).toEqual({})
    })

    it('returns null roleId when role parameter is missing', () => {
      const hash = '#html=comfortable&css=familiar'
      const result = decodeUrlState(hash, VALID_ROLES, VALID_SKILLS)
      expect(result.roleId).toBeNull()
    })
  })

  describe('unknown skill IDs', () => {
    it('ignores unknown skill IDs silently', () => {
      const hash = '#role=frontend-developer&unknown-skill=comfortable&html=familiar'
      const result = decodeUrlState(hash, VALID_ROLES, VALID_SKILLS)

      expect(result.roleId).toBe('frontend-developer')
      expect(result.assessment).toEqual({ html: 'familiar' })
      expect('unknown-skill' in result.assessment).toBe(false)
    })
  })

  describe('invalid proficiency', () => {
    it('ignores parameters with invalid proficiency values', () => {
      const hash = '#role=frontend-developer&html=expert&css=familiar'
      const result = decodeUrlState(hash, VALID_ROLES, VALID_SKILLS)

      expect(result.roleId).toBe('frontend-developer')
      expect(result.assessment).toEqual({ css: 'familiar' })
      expect('html' in result.assessment).toBe(false)
    })

    it('ignores empty proficiency values', () => {
      const hash = '#role=frontend-developer&html=&css=familiar'
      const result = decodeUrlState(hash, VALID_ROLES, VALID_SKILLS)

      expect(result.assessment).toEqual({ css: 'familiar' })
    })
  })

  describe('malformed hash', () => {
    it('returns null roleId for empty hash', () => {
      const result = decodeUrlState('', VALID_ROLES, VALID_SKILLS)
      expect(result.roleId).toBeNull()
      expect(result.assessment).toEqual({})
    })

    it('returns null roleId for hash with only #', () => {
      const result = decodeUrlState('#', VALID_ROLES, VALID_SKILLS)
      expect(result.roleId).toBeNull()
      expect(result.assessment).toEqual({})
    })

    it('handles null/undefined input gracefully', () => {
      const result = decodeUrlState(null as unknown as string, VALID_ROLES, VALID_SKILLS)
      expect(result.roleId).toBeNull()
      expect(result.assessment).toEqual({})
    })

    it('handles hash without # prefix', () => {
      const hash = 'role=frontend-developer&html=comfortable'
      const result = decodeUrlState(hash, VALID_ROLES, VALID_SKILLS)
      expect(result.roleId).toBe('frontend-developer')
      expect(result.assessment).toEqual({ html: 'comfortable' })
    })
  })

  describe('mixed valid and invalid parameters', () => {
    it('preserves valid state while ignoring invalid entries', () => {
      const hash = '#role=frontend-developer&html=comfortable&fake=familiar&css=bogus&javascript=familiar'
      const result = decodeUrlState(hash, VALID_ROLES, VALID_SKILLS)

      expect(result.roleId).toBe('frontend-developer')
      // html=comfortable → valid
      // fake=familiar → unknown skill, ignored
      // css=bogus → invalid proficiency, ignored
      // javascript=familiar → valid
      expect(result.assessment).toEqual({
        html: 'comfortable',
        javascript: 'familiar',
      })
    })

    it('returns only role when all proficiency params are invalid', () => {
      const hash = '#role=backend-developer&unknown=familiar&html=bogus'
      const result = decodeUrlState(hash, VALID_ROLES, VALID_SKILLS)

      expect(result.roleId).toBe('backend-developer')
      expect(result.assessment).toEqual({})
    })
  })

  describe('roundtrip encode/decode', () => {
    it('decoding an encoded state reproduces the original state', () => {
      const originalRole = 'frontend-developer'
      const originalAssessment: UserAssessment = {
        html: 'comfortable',
        css: 'familiar',
        react: 'comfortable',
      }

      const encoded = encodeUrlState(originalRole, originalAssessment)
      const decoded = decodeUrlState(encoded, VALID_ROLES, VALID_SKILLS)

      expect(decoded.roleId).toBe(originalRole)
      expect(decoded.assessment).toEqual(originalAssessment)
    })

    it('a fresh context decoding the same URL gets the same state', () => {
      const hash = '#role=data-analyst&sql=comfortable&python=familiar'
      const result1 = decodeUrlState(hash, VALID_ROLES, VALID_SKILLS)
      const result2 = decodeUrlState(hash, VALID_ROLES, VALID_SKILLS)

      expect(result1).toEqual(result2)
    })
  })
})
