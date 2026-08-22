// SkillBridge Domain Types
// These types define the skill graph data model and algorithm interfaces.

// --- Skill Graph Schema (matches skill-graph.json) ---

export interface SkillGraph {
  roles: Role[];
  skills: Skill[];
}

export interface Role {
  id: string;
  name: string;
  track: string;
  description: string;
  skills: string[]; // Skill IDs required for this role
}

export interface Skill {
  id: string;
  name: string;
  description: string;
  prerequisites: string[]; // Skill IDs (AND logic)
  resources: SkillResources;
}

export interface SkillResources {
  learn: Resource; // For users at "Not yet" proficiency
  strengthen: Resource; // For users at "Familiar" proficiency
}

export interface Resource {
  title: string;
  url: string;
  provider: string;
  type: ResourceType;
  description: string;
}

export type ResourceType = "course" | "tutorial" | "docs" | "project";

// --- Proficiency and Assessment ---

export type Proficiency = "not-yet" | "familiar" | "comfortable";

export type GapType = "learn" | "strengthen";

export type UserAssessment = Record<string, Proficiency>;

// --- Algorithm Output Types ---

export interface SkillGap {
  skillId: string;
  type: GapType;
}

export interface UnlockInfo {
  directDependents: string[]; // Skills that list this skill as an immediate prerequisite
  transitiveCount: number; // Total downstream reachable skills (including direct)
}

export interface TierSkill {
  skillId: string;
  type: GapType;
  explanation: string;
  unlockInfo: UnlockInfo;
}

export interface Tier {
  level: number; // 1-based tier number
  skills: TierSkill[];
}

// --- Validation ---

export interface ValidationError {
  type:
    | "missing-field"
    | "invalid-resource-type"
    | "missing-resource-url"
    | "missing-resource"
    | "duplicate-skill-id"
    | "duplicate-role-id"
    | "invalid-skill-reference"
    | "invalid-prerequisite-reference"
    | "role-prerequisite-integrity"
    | "cycle-detected";
  message: string;
}

export interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
}
