import { useState, useEffect, useCallback, useMemo } from 'react'
import type { Proficiency, UserAssessment, SkillGraph } from '../engine/types'
import { encodeUrlState, decodeUrlState, writeHashToUrl } from './url-state-codec'

export interface UrlStateResult {
  selectedRoleId: string | null
  assessment: UserAssessment
  setRole: (roleId: string) => void
  setProficiency: (skillId: string, proficiency: Proficiency) => void
  clearRole: () => void
}

/**
 * React hook that synchronizes application state with the URL hash.
 *
 * - Reads initial state from window.location.hash on mount
 * - Updates the URL via history.replaceState on state changes
 * - Listens to hashchange for external URL edits and back/forward navigation
 * - Validates role and skill IDs against the provided skill graph
 * - Resets assessment when role changes
 */
export function useUrlState(graph: SkillGraph): UrlStateResult {
  const validRoleIds = useMemo(() => new Set(graph.roles.map((r) => r.id)), [graph])
  const validSkillIds = useMemo(() => new Set(graph.skills.map((s) => s.id)), [graph])

  // Initialize state from current URL hash
  const [state, setState] = useState<{ roleId: string | null; assessment: UserAssessment }>(() => {
    const hash = typeof window !== 'undefined' ? window.location.hash : ''
    return decodeUrlState(hash, validRoleIds, validSkillIds)
  })

  // Sync URL whenever state changes
  useEffect(() => {
    const hash = encodeUrlState(state.roleId, state.assessment)
    writeHashToUrl(hash)
  }, [state])

  // Listen for hashchange (manual URL edits, back/forward navigation)
  useEffect(() => {
    function handleHashChange() {
      const parsed = decodeUrlState(window.location.hash, validRoleIds, validSkillIds)
      setState(parsed)
    }

    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [validRoleIds, validSkillIds])

  const setRole = useCallback((roleId: string) => {
    // Reset assessment when changing roles
    setState({ roleId, assessment: {} })
  }, [])

  const setProficiency = useCallback((skillId: string, proficiency: Proficiency) => {
    setState((prev) => ({
      ...prev,
      assessment: {
        ...prev.assessment,
        [skillId]: proficiency,
      },
    }))
  }, [])

  const clearRole = useCallback(() => {
    setState({ roleId: null, assessment: {} })
  }, [])

  return {
    selectedRoleId: state.roleId,
    assessment: state.assessment,
    setRole,
    setProficiency,
    clearRole,
  }
}
