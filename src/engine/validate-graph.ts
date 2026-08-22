import type { SkillGraph, Skill, Role, ValidationError, ValidationResult } from './types'

const VALID_RESOURCE_TYPES = ['course', 'tutorial', 'docs', 'project'] as const

/**
 * Validates a SkillGraph for structural integrity.
 * Pure function — no side effects, no DOM dependency.
 */
export function validateGraph(graph: SkillGraph): ValidationResult {
  const errors: ValidationError[] = []

  // Basic structure check
  if (!graph || typeof graph !== 'object') {
    errors.push({ type: 'missing-field', message: 'Graph must be a non-null object' })
    return { valid: false, errors }
  }

  if (!Array.isArray(graph.roles)) {
    errors.push({ type: 'missing-field', message: 'Graph must have a "roles" array' })
  }

  if (!Array.isArray(graph.skills)) {
    errors.push({ type: 'missing-field', message: 'Graph must have a "skills" array' })
  }

  if (errors.length > 0) {
    return { valid: false, errors }
  }

  // Build skill ID set for reference checking
  const skillIds = new Set<string>()

  // Validate skills and collect IDs
  validateSkills(graph.skills, skillIds, errors)

  // Validate roles
  validateRoles(graph.roles, skillIds, graph.skills, errors)

  // Validate prerequisite references
  validatePrerequisiteReferences(graph.skills, skillIds, errors)

  // Validate acyclicity
  validateAcyclicity(graph.skills, errors)

  return { valid: errors.length === 0, errors }
}

function validateSkills(
  skills: Skill[],
  skillIds: Set<string>,
  errors: ValidationError[]
): void {
  for (const skill of skills) {
    // Check required fields
    if (!skill.id || typeof skill.id !== 'string') {
      errors.push({
        type: 'missing-field',
        message: `Skill is missing a valid "id" field: ${JSON.stringify(skill)}`,
      })
      continue
    }

    // Check for duplicate skill IDs
    if (skillIds.has(skill.id)) {
      errors.push({
        type: 'duplicate-skill-id',
        message: `Duplicate skill ID: "${skill.id}"`,
      })
    }
    skillIds.add(skill.id)

    if (!skill.name || typeof skill.name !== 'string') {
      errors.push({
        type: 'missing-field',
        message: `Skill "${skill.id}" is missing a valid "name" field`,
      })
    }

    if (!skill.description || typeof skill.description !== 'string') {
      errors.push({
        type: 'missing-field',
        message: `Skill "${skill.id}" is missing a valid "description" field`,
      })
    }

    if (!Array.isArray(skill.prerequisites)) {
      errors.push({
        type: 'missing-field',
        message: `Skill "${skill.id}" is missing a valid "prerequisites" array`,
      })
    }

    // Validate resources
    validateSkillResources(skill, errors)
  }
}

function validateSkillResources(skill: Skill, errors: ValidationError[]): void {
  if (!skill.resources || typeof skill.resources !== 'object') {
    errors.push({
      type: 'missing-resource',
      message: `Skill "${skill.id}" is missing a "resources" object`,
    })
    return
  }

  // Validate learn resource
  if (!skill.resources.learn || typeof skill.resources.learn !== 'object') {
    errors.push({
      type: 'missing-resource',
      message: `Skill "${skill.id}" is missing a "learn" resource`,
    })
  } else {
    validateResource(skill.id, 'learn', skill.resources.learn, errors)
  }

  // Validate strengthen resource
  if (!skill.resources.strengthen || typeof skill.resources.strengthen !== 'object') {
    errors.push({
      type: 'missing-resource',
      message: `Skill "${skill.id}" is missing a "strengthen" resource`,
    })
  } else {
    validateResource(skill.id, 'strengthen', skill.resources.strengthen, errors)
  }
}

function validateResource(
  skillId: string,
  resourceKind: string,
  resource: { title?: string; url?: string; provider?: string; type?: string; description?: string },
  errors: ValidationError[]
): void {
  if (!resource.title || typeof resource.title !== 'string') {
    errors.push({
      type: 'missing-field',
      message: `Skill "${skillId}" ${resourceKind} resource is missing a valid "title"`,
    })
  }

  if (!resource.url || typeof resource.url !== 'string') {
    errors.push({
      type: 'missing-resource-url',
      message: `Skill "${skillId}" ${resourceKind} resource has an empty or missing "url"`,
    })
  }

  if (!resource.provider || typeof resource.provider !== 'string') {
    errors.push({
      type: 'missing-field',
      message: `Skill "${skillId}" ${resourceKind} resource is missing a valid "provider"`,
    })
  }

  if (!resource.type || !VALID_RESOURCE_TYPES.includes(resource.type as typeof VALID_RESOURCE_TYPES[number])) {
    errors.push({
      type: 'invalid-resource-type',
      message: `Skill "${skillId}" ${resourceKind} resource has invalid type "${resource.type}". Must be one of: ${VALID_RESOURCE_TYPES.join(', ')}`,
    })
  }

  if (!resource.description || typeof resource.description !== 'string') {
    errors.push({
      type: 'missing-field',
      message: `Skill "${skillId}" ${resourceKind} resource is missing a valid "description"`,
    })
  }
}

function validateRoles(
  roles: Role[],
  skillIds: Set<string>,
  skills: Skill[],
  errors: ValidationError[]
): void {
  const roleIds = new Set<string>()

  for (const role of roles) {
    // Check required fields
    if (!role.id || typeof role.id !== 'string') {
      errors.push({
        type: 'missing-field',
        message: `Role is missing a valid "id" field: ${JSON.stringify(role)}`,
      })
      continue
    }

    if (roleIds.has(role.id)) {
      errors.push({
        type: 'duplicate-role-id',
        message: `Duplicate role ID: "${role.id}"`,
      })
    }
    roleIds.add(role.id)

    if (!role.name || typeof role.name !== 'string') {
      errors.push({
        type: 'missing-field',
        message: `Role "${role.id}" is missing a valid "name" field`,
      })
    }

    if (!role.track || typeof role.track !== 'string') {
      errors.push({
        type: 'missing-field',
        message: `Role "${role.id}" is missing a valid "track" field`,
      })
    }

    if (!role.description || typeof role.description !== 'string') {
      errors.push({
        type: 'missing-field',
        message: `Role "${role.id}" is missing a valid "description" field`,
      })
    }

    if (!Array.isArray(role.skills)) {
      errors.push({
        type: 'missing-field',
        message: `Role "${role.id}" is missing a valid "skills" array`,
      })
      continue
    }

    // Validate skill references
    for (const skillId of role.skills) {
      if (!skillIds.has(skillId)) {
        errors.push({
          type: 'invalid-skill-reference',
          message: `Role "${role.id}" references non-existent skill: "${skillId}"`,
        })
      }
    }

    // Validate role prerequisite integrity:
    // Every prerequisite of every skill in this role must itself be in this role's skill set
    const roleSkillSet = new Set(role.skills)
    const skillMap = new Map(skills.map((s) => [s.id, s]))

    for (const skillId of role.skills) {
      const skill = skillMap.get(skillId)
      if (!skill) continue // Already caught by invalid-skill-reference

      for (const prereqId of skill.prerequisites) {
        if (!roleSkillSet.has(prereqId)) {
          errors.push({
            type: 'role-prerequisite-integrity',
            message: `Role "${role.id}": skill "${skillId}" has prerequisite "${prereqId}" which is not in this role's skill list`,
          })
        }
      }
    }
  }
}

function validatePrerequisiteReferences(
  skills: Skill[],
  skillIds: Set<string>,
  errors: ValidationError[]
): void {
  for (const skill of skills) {
    if (!Array.isArray(skill.prerequisites)) continue

    for (const prereqId of skill.prerequisites) {
      if (!skillIds.has(prereqId)) {
        errors.push({
          type: 'invalid-prerequisite-reference',
          message: `Skill "${skill.id}" has prerequisite "${prereqId}" which does not exist`,
        })
      }
    }
  }
}

function validateAcyclicity(skills: Skill[], errors: ValidationError[]): void {
  // DFS-based cycle detection
  const skillMap = new Map(skills.map((s) => [s.id, s]))
  const visited = new Set<string>()
  const inStack = new Set<string>()

  function dfs(skillId: string, path: string[]): boolean {
    if (inStack.has(skillId)) {
      // Found a cycle — report the cycle path
      const cycleStart = path.indexOf(skillId)
      const cyclePath = [...path.slice(cycleStart), skillId]
      errors.push({
        type: 'cycle-detected',
        message: `Prerequisite cycle detected: ${cyclePath.join(' → ')}`,
      })
      return true
    }

    if (visited.has(skillId)) return false

    visited.add(skillId)
    inStack.add(skillId)

    const skill = skillMap.get(skillId)
    if (skill && Array.isArray(skill.prerequisites)) {
      for (const prereqId of skill.prerequisites) {
        // Only traverse edges to skills that exist (missing references caught elsewhere)
        if (skillMap.has(prereqId)) {
          dfs(prereqId, [...path, skillId])
        }
      }
    }

    inStack.delete(skillId)
    return false
  }

  for (const skill of skills) {
    if (!visited.has(skill.id)) {
      dfs(skill.id, [])
    }
  }
}
