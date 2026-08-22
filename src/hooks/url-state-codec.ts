import type { Proficiency, UserAssessment } from '../engine/types'

/**
 * Parsed URL state — the result of decoding a URL hash.
 */
export interface ParsedUrlState {
  roleId: string | null
  assessment: UserAssessment
}

const VALID_PROFICIENCIES: Set<string> = new Set(['not-yet', 'familiar', 'comfortable'])

/**
 * Encodes application state into a URL hash string.
 *
 * - Only non-default proficiencies (familiar, comfortable) are encoded.
 * - Default proficiency (not-yet) is omitted to keep URLs short.
 * - Format: #role=<roleId>&<skillId>=<proficiency>&...
 *
 * Pure function, no side effects.
 */
export function encodeUrlState(roleId: string | null, assessment: UserAssessment): string {
  if (!roleId) return ''

  const parts: string[] = [`role=${encodeURIComponent(roleId)}`]

  // Sort skill IDs for deterministic encoding
  const sortedSkillIds = Object.keys(assessment).sort()

  for (const skillId of sortedSkillIds) {
    const proficiency = assessment[skillId]
    // Only encode non-default values
    if (proficiency && proficiency !== 'not-yet') {
      parts.push(`${encodeURIComponent(skillId)}=${encodeURIComponent(proficiency)}`)
    }
  }

  return `#${parts.join('&')}`
}

/**
 * Decodes a URL hash string into application state.
 *
 * Defensive parsing:
 * - Unknown role → roleId = null (role selection)
 * - Unknown skill IDs → ignored (not included in assessment)
 * - Invalid proficiency → treated as not-yet (omitted from assessment)
 * - Malformed hash → roleId = null (role selection)
 * - Never throws
 *
 * @param hash - The URL hash string (e.g., "#role=frontend-developer&html=comfortable")
 * @param validRoleIds - Set of valid role IDs to validate against
 * @param validSkillIds - Set of valid skill IDs to validate against
 */
export function decodeUrlState(
  hash: string,
  validRoleIds: Set<string>,
  validSkillIds: Set<string>
): ParsedUrlState {
  const result: ParsedUrlState = { roleId: null, assessment: {} }

  if (!hash || typeof hash !== 'string') return result

  // Remove leading # if present
  const stripped = hash.startsWith('#') ? hash.slice(1) : hash

  if (!stripped) return result

  let params: URLSearchParams
  try {
    params = new URLSearchParams(stripped)
  } catch {
    // Completely malformed → fall back to role selection
    return result
  }

  // Extract role
  const roleValue = params.get('role')
  if (roleValue && validRoleIds.has(roleValue)) {
    result.roleId = roleValue
  } else {
    // Invalid or missing role → role selection state
    return result
  }

  // Extract skill proficiencies
  for (const [key, value] of params.entries()) {
    if (key === 'role') continue

    // Validate skill ID
    const decodedKey = key
    if (!validSkillIds.has(decodedKey)) continue

    // Validate proficiency value
    if (!VALID_PROFICIENCIES.has(value)) continue

    // Only store non-default values
    if (value !== 'not-yet') {
      result.assessment[decodedKey] = value as Proficiency
    }
  }

  return result
}

/**
 * Writes the encoded hash to the URL using history.replaceState.
 * Does not pollute browser history.
 */
export function writeHashToUrl(hash: string): void {
  const newUrl = hash
    ? `${window.location.pathname}${window.location.search}${hash}`
    : `${window.location.pathname}${window.location.search}`

  window.history.replaceState(null, '', newUrl)
}
