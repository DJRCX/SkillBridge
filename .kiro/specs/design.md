# Design Document

## Overview

SkillBridge is a fully client-side single-page application (SPA) that computes personalized learning paths from a static skill graph. All computation — skill gap analysis, prerequisite resolution, topological sorting, and tier assignment — happens in the browser. The skill graph data is bundled as a static JSON asset at build time. There is no backend, no database, and no external API communication at runtime.

## Architecture

```
┌─────────────────────────────────────────────────┐
│                   Browser                        │
│                                                  │
│  ┌──────────┐  ┌──────────────┐  ┌───────────┐ │
│  │   UI     │→ │  Path Engine │→ │  URL State│ │
│  │  (React) │← │  (Algorithm) │← │  (Sync)   │ │
│  └──────────┘  └──────────────┘  └───────────┘ │
│        ↑                ↑                        │
│        └────────────────┘                        │
│                 ↑                                 │
│        ┌────────────────┐                        │
│        │ skill-graph.json│                       │
│        │   (static asset)│                       │
│        └────────────────┘                        │
└─────────────────────────────────────────────────┘
```

**Technology Stack:**

| Layer | Technology | Version | Rationale |
|-------|-----------|---------|-----------|
| Language | TypeScript | 7.0 | Native Go compiler (Corsa), 8-12x faster builds, type safety |
| UI Framework | React | 19.2 | Component model, hooks for state, confirmed TS 7 compatibility |
| Build Tool | Vite | 8.x | Rolldown bundler, fast dev server, optimized production builds |
| Styling | Tailwind CSS | 4.x | Rapid UI development, consistent design, small bundle |
| Testing | Vitest | Latest stable | Native Vite integration, fast, TypeScript-first |
| Deployment | Static files | Any static host | Vercel, Netlify, GitHub Pages, or local `npm run preview` |
| Node.js | Node.js | 20.19+ or 22.12+ | Minimum required by Vite 8 |

**Module Structure:**

```
src/
├── components/          # React UI components
│   ├── RoleSelector.tsx
│   ├── SkillAssessment.tsx
│   └── LearningPath.tsx     # Contains TierSection, SkillCard, ResourceLink internally
├── engine/              # Core algorithm (pure functions, no React dependency)
│   ├── gap-analysis.ts
│   ├── tier-assignment.ts
│   ├── unlock-potential.ts
│   ├── explanation-generator.ts
│   ├── validate-graph.ts
│   └── types.ts
├── data/
│   └── skill-graph.json
├── hooks/               # React hooks
│   ├── useUrlState.ts
│   └── url-state-codec.ts  # Pure URL encoding/decoding logic
├── App.tsx
├── main.tsx
└── index.css
```

The `engine/` directory contains pure TypeScript functions with no React or DOM dependencies — deterministic, side-effect-free, and unit-testable in isolation.

## Components and Interfaces

### UI Components

**RoleSelector** — Displays available roles as cards. Each card shows role name, track badge, and description. Clicking sets the selected role via URL state.

**SkillAssessment** — Lists all skills for the selected role with 3-state proficiency toggles (Not yet / Familiar / Comfortable). Changes update URL state immediately and trigger live path recalculation.

**LearningPath** — Renders the computed tier-based path. Contains internal presentational components:
- **TierSection** — Renders a single tier grouping with appropriate visual emphasis (strongest for top 3 in Tier 1, reduced for remaining Tier 1, de-emphasized for later tiers).
- **SkillCard** — Renders an individual skill with name, Learn/Strengthen badge, explanation, and resource link.
- **ResourceLink** — Renders a resource with title, provider, type icon, and external link behavior.

Also includes an **EmptyState** component for the all-comfortable completion case.

### Engine Interfaces

```typescript
// gap-analysis.ts
function analyzeGaps(roleSkillIds: string[], skills: Skill[], assessment: UserAssessment): SkillGap[];

// tier-assignment.ts
function assignTiers(gaps: SkillGap[], skills: Skill[], assessment: UserAssessment): Tier[];

// unlock-potential.ts
function computeUnlockPotential(skillId: string, gaps: SkillGap[], skills: Skill[]): UnlockInfo;

interface UnlockInfo {
  directDependents: string[];   // Skills that list this skill as immediate prerequisite
  transitiveCount: number;      // Total downstream reachable skills (including direct)
}

// explanation-generator.ts
function generateExplanation(skillId: string, gapType: GapType, unlockInfo: UnlockInfo, roleName: string): string;

// validate-graph.ts
function validateGraph(graph: SkillGraph): ValidationResult;
```

### Hook Interfaces

```typescript
// useUrlState.ts
function useUrlState(graph: SkillGraph): {
  selectedRoleId: string | null;
  assessment: UserAssessment;
  setRole: (roleId: string) => void;
  setProficiency: (skillId: string, proficiency: Proficiency) => void;
  clearRole: () => void;
};

// url-state-codec.ts (pure functions, no React dependency)
function encodeUrlState(roleId: string | null, assessment: UserAssessment): string;
function decodeUrlState(hash: string, validRoleIds: Set<string>, validSkillIds: Set<string>): ParsedUrlState;
function writeHashToUrl(hash: string): void;
```

## Data Models

### skill-graph.json Schema

```typescript
interface SkillGraph {
  roles: Role[];
  skills: Skill[];
}

interface Role {
  id: string;                    // e.g., "frontend-developer"
  name: string;                  // e.g., "Frontend Developer"
  track: string;                 // e.g., "React"
  description: string;           // Brief description of what this role does
  skills: string[];              // Skill IDs required for this role
}

interface Skill {
  id: string;                    // e.g., "javascript-fundamentals"
  name: string;                  // e.g., "JavaScript Fundamentals"
  description: string;           // Brief description of what this skill covers
  prerequisites: string[];       // IDs of prerequisite skills (AND logic)
  resources: SkillResources;
}

interface SkillResources {
  learn: Resource;               // For users at "Not yet" proficiency
  strengthen: Resource;          // For users at "Familiar" proficiency
}

interface Resource {
  title: string;                 // e.g., "JavaScript Algorithms and Data Structures"
  url: string;                   // Direct link to the resource
  provider: string;              // e.g., "freeCodeCamp"
  type: ResourceType;            // course | tutorial | docs | project
  description: string;           // One-line description
}

type ResourceType = "course" | "tutorial" | "docs" | "project";
```

### Proficiency and Assessment Models

```typescript
type Proficiency = "not-yet" | "familiar" | "comfortable";
type GapType = "learn" | "strengthen";
type UserAssessment = Record<string, Proficiency>;

interface SkillGap {
  skillId: string;
  type: GapType;
}

interface Tier {
  level: number;                 // 1-based tier number
  skills: TierSkill[];           // Skills in this tier, sorted by unlock potential
}

interface TierSkill {
  skillId: string;
  type: GapType;
  explanation: string;
  unlockInfo: UnlockInfo;
}
```

### URL State Format

```
#role=<roleId>&<skillId>=<proficiency>&<skillId>=<proficiency>...
```

Example: `#role=frontend-developer&html=comfortable&css=familiar`

Only non-default proficiencies encoded (default is "not-yet").

## Correctness Properties

### Property 1: Data Acyclicity
The prerequisite graph must be a DAG — no cycles allowed. Validated at build time.
**Validates: NFR-4**

### Property 2: Referential Integrity
All prerequisite IDs and role skill IDs must reference existing skills. Validated at build time.
**Validates: NFR-4**

### Property 3: Role Prerequisite Integrity
For every role, every prerequisite of every skill in that role must itself belong to that role's skill set. Validated at build time.
**Validates: NFR-4**

### Property 4: Resource Completeness
Every skill must have both learn and strengthen resources with non-empty URLs. Validated at build time.
**Validates: FR-6**

### Property 5: Algorithm Determinism
Same inputs (role, assessment) must always produce identical outputs (tiers, ordering, explanations).
**Validates: FR-3, FR-5**

### Property 6: Tier Correctness
No skill may appear in a tier before all its unsatisfied prerequisites appear in earlier tiers.
**Validates: FR-3**

### Property 7: Proficiency Semantics
Comfortable → excluded from path. Familiar → unlocks dependents AND appears as Strengthen. Not-yet → blocks dependents AND appears as Learn.
**Validates: FR-3**

### Property 8: Explanation Accuracy
Named skills in explanations must only be direct dependents (skills whose prerequisites array contains the referenced skill ID), never transitive-only dependents.
**Validates: FR-5**

### Property 9: Sort Stability
Within-tier sort is deterministic: unlock potential descending, then alphabetical by name.
**Validates: FR-3, FR-4**

### Property 10: URL Resilience
Malformed URL state must never crash the application. Invalid values are silently ignored or treated as defaults.
**Validates: FR-7**

## Error Handling

### Build-Time Errors
- Invalid skill-graph.json fails the build with a descriptive error message identifying the specific violation.
- Missing or malformed resources fail the build.

### Runtime Error Handling
- Malformed URL hash → fall back to role selection (no crash, no error displayed to user).
- Unknown role ID in URL → fall back to role selection.
- Unknown skill IDs in URL → silently ignore, proceed with recognized state.
- Invalid proficiency value in URL → treat as "not-yet."
- Empty skill graph (edge case) → display informative message rather than blank screen.

### Algorithm Edge Cases
- All skills comfortable → display congratulations/completion state.
- All skills familiar → all appear in Tier 1 as Strengthen recommendations.
- Single skill in role → appears in Tier 1 alone.
- No prerequisites in entire role → all skills in Tier 1.

## Algorithm Design

### Step 1: Gap Analysis

```
for each skillId in role.skills:
  if assessment[skillId] == "comfortable" → exclude
  if assessment[skillId] == "familiar" → gap type = "strengthen"
  if assessment[skillId] == "not-yet" or undefined → gap type = "learn"
```

### Step 2: Tier Assignment

```
satisfied(skillId) = assessment[skillId] is "familiar" or "comfortable"
                     OR skillId not in gap list (because comfortable)

Tier 1: gaps where ALL prerequisites are satisfied
Tier N: gaps where ALL prerequisites are either satisfied OR in Tiers 1..N-1
```

### Step 3: Within-Tier Sorting

Sort by unlock potential (total transitive downstream count, descending). Tiebreak: alphabetical by skill name.

### Step 4: Explanation Generation

Uses direct dependents only for named skills:
1. Has direct dependents in path → "Recommended next because [direct deps] directly require it. Learning this unlocks N skill(s) in your path."
2. Strengthen with direct dependents → "You're familiar with this. Strengthening it directly supports [direct deps] which build on it."
3. Terminal (no direct dependents in path) → "A core requirement for [Role Name]."

## Build-Time Validation

Validation runs as part of `npm run build` and fails on any violation:
- No cycles in prerequisite graph (DFS-based detection)
- All prerequisite references point to existing skill IDs
- All role skill references point to existing skill IDs
- Role prerequisite integrity for every role
- All resources have non-empty URLs
- All skills have both learn and strengthen resources
- Schema validation (all required fields present and non-empty)

## Testing Strategy

- **Unit tests** for all engine functions (gap analysis, tier assignment, unlock potential, explanation generation, validation)
- **URL state tests** including encoding/decoding and malformed input handling
- **Data validation tests** for skill-graph.json integrity
- **Edge case tests**: all comfortable, all not-yet, all familiar, single skill, no prerequisites
- Component tests are optional for MVP; engine tests are essential

## Deployment

- `npm run build` produces a `dist/` directory with static assets
- Deployable to any static file server (Vercel, Netlify, GitHub Pages)
- No environment variables needed
- No build-time API calls
- Judges can run locally with `npm install && npm run dev`
