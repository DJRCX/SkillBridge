import { describe, it, expect, beforeEach, vi } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useUrlState } from './useUrlState'
import type { SkillGraph } from '../engine/types'

const mockGraph: SkillGraph = {
  roles: [
    { id: 'frontend', name: 'Frontend Developer', track: 'React', description: 'Builds UIs', skills: ['html', 'css', 'js'] },
    { id: 'backend', name: 'Backend Developer', track: 'Python', description: 'Builds APIs', skills: ['python', 'sql'] },
  ],
  skills: [
    { id: 'html', name: 'HTML', description: 'HTML', prerequisites: [], resources: { learn: { title: 'L', url: 'https://x.com', provider: 'P', type: 'tutorial', description: 'd' }, strengthen: { title: 'S', url: 'https://x.com', provider: 'P', type: 'docs', description: 'd' } } },
    { id: 'css', name: 'CSS', description: 'CSS', prerequisites: ['html'], resources: { learn: { title: 'L', url: 'https://x.com', provider: 'P', type: 'tutorial', description: 'd' }, strengthen: { title: 'S', url: 'https://x.com', provider: 'P', type: 'docs', description: 'd' } } },
    { id: 'js', name: 'JavaScript', description: 'JS', prerequisites: ['html'], resources: { learn: { title: 'L', url: 'https://x.com', provider: 'P', type: 'tutorial', description: 'd' }, strengthen: { title: 'S', url: 'https://x.com', provider: 'P', type: 'docs', description: 'd' } } },
    { id: 'python', name: 'Python', description: 'Python', prerequisites: [], resources: { learn: { title: 'L', url: 'https://x.com', provider: 'P', type: 'tutorial', description: 'd' }, strengthen: { title: 'S', url: 'https://x.com', provider: 'P', type: 'docs', description: 'd' } } },
    { id: 'sql', name: 'SQL', description: 'SQL', prerequisites: [], resources: { learn: { title: 'L', url: 'https://x.com', provider: 'P', type: 'tutorial', description: 'd' }, strengthen: { title: 'S', url: 'https://x.com', provider: 'P', type: 'docs', description: 'd' } } },
  ],
}

describe('useUrlState', () => {
  beforeEach(() => {
    // Reset URL hash before each test
    window.location.hash = ''
    vi.restoreAllMocks()
  })

  describe('initial state from URL', () => {
    it('reads role and assessment from URL hash on mount', () => {
      window.location.hash = '#role=frontend&html=comfortable&css=familiar'

      const { result } = renderHook(() => useUrlState(mockGraph))

      expect(result.current.selectedRoleId).toBe('frontend')
      expect(result.current.assessment).toEqual({
        html: 'comfortable',
        css: 'familiar',
      })
    })

    it('returns null role when hash is empty', () => {
      window.location.hash = ''

      const { result } = renderHook(() => useUrlState(mockGraph))

      expect(result.current.selectedRoleId).toBeNull()
      expect(result.current.assessment).toEqual({})
    })

    it('returns null role for invalid role in hash', () => {
      window.location.hash = '#role=nonexistent&html=familiar'

      const { result } = renderHook(() => useUrlState(mockGraph))

      expect(result.current.selectedRoleId).toBeNull()
    })
  })

  describe('setRole', () => {
    it('updates the selected role', () => {
      const { result } = renderHook(() => useUrlState(mockGraph))

      act(() => {
        result.current.setRole('frontend')
      })

      expect(result.current.selectedRoleId).toBe('frontend')
    })

    it('resets assessment when changing roles', () => {
      window.location.hash = '#role=frontend&html=comfortable&css=familiar'

      const { result } = renderHook(() => useUrlState(mockGraph))
      expect(result.current.assessment).toEqual({ html: 'comfortable', css: 'familiar' })

      act(() => {
        result.current.setRole('backend')
      })

      expect(result.current.selectedRoleId).toBe('backend')
      expect(result.current.assessment).toEqual({})
    })

    it('updates the URL hash', () => {
      const { result } = renderHook(() => useUrlState(mockGraph))

      act(() => {
        result.current.setRole('frontend')
      })

      expect(window.location.hash).toBe('#role=frontend')
    })
  })

  describe('setProficiency', () => {
    it('updates proficiency for a skill', () => {
      const { result } = renderHook(() => useUrlState(mockGraph))

      act(() => {
        result.current.setRole('frontend')
      })

      act(() => {
        result.current.setProficiency('html', 'comfortable')
      })

      expect(result.current.assessment.html).toBe('comfortable')
    })

    it('updates the URL with the new proficiency', () => {
      const { result } = renderHook(() => useUrlState(mockGraph))

      act(() => {
        result.current.setRole('frontend')
      })

      act(() => {
        result.current.setProficiency('css', 'familiar')
      })

      expect(window.location.hash).toContain('css=familiar')
    })

    it('uses replaceState so history is not polluted', () => {
      const replaceSpy = vi.spyOn(window.history, 'replaceState')

      const { result } = renderHook(() => useUrlState(mockGraph))

      act(() => {
        result.current.setRole('frontend')
      })

      act(() => {
        result.current.setProficiency('html', 'familiar')
      })

      expect(replaceSpy).toHaveBeenCalled()
      // pushState should NOT have been called
      const pushSpy = vi.spyOn(window.history, 'pushState')
      act(() => {
        result.current.setProficiency('css', 'comfortable')
      })
      expect(pushSpy).not.toHaveBeenCalled()
    })
  })

  describe('clearRole', () => {
    it('resets to role selection state', () => {
      window.location.hash = '#role=frontend&html=comfortable'

      const { result } = renderHook(() => useUrlState(mockGraph))

      act(() => {
        result.current.clearRole()
      })

      expect(result.current.selectedRoleId).toBeNull()
      expect(result.current.assessment).toEqual({})
    })
  })

  describe('hashchange rehydration', () => {
    it('updates state when hashchange event fires', () => {
      const { result } = renderHook(() => useUrlState(mockGraph))

      expect(result.current.selectedRoleId).toBeNull()

      // Simulate external hash change
      act(() => {
        window.location.hash = '#role=backend&python=comfortable'
        window.dispatchEvent(new HashChangeEvent('hashchange'))
      })

      expect(result.current.selectedRoleId).toBe('backend')
      expect(result.current.assessment).toEqual({ python: 'comfortable' })
    })

    it('falls back to role selection when hash becomes invalid', () => {
      window.location.hash = '#role=frontend&html=comfortable'
      const { result } = renderHook(() => useUrlState(mockGraph))

      expect(result.current.selectedRoleId).toBe('frontend')

      act(() => {
        window.location.hash = '#role=invalid'
        window.dispatchEvent(new HashChangeEvent('hashchange'))
      })

      expect(result.current.selectedRoleId).toBeNull()
    })
  })
})
