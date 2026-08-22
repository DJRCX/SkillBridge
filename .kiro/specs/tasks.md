# Implementation Plan: SkillBridge

## Overview

Implementation plan for SkillBridge — a static client-side application that generates personalized, prerequisite-aware learning paths. Tasks are ordered by dependency: scaffolding → data validation → core algorithm → UI → integration → datasets → polish → documentation.

## Tasks

- [x] 1. Project Scaffolding and README Skeleton
  Initialize project with Vite 8 + React 19.2 + TypeScript 7.0. Configure Tailwind CSS 4 and Vitest. Set up directory structure (components/, engine/, data/, hooks/). Create base TypeScript interfaces in engine/types.ts. Create README.md skeleton with all required hackathon sections. Document minimum Node.js requirement (20.19+ or 22.12+). Verify `npm run dev` serves a blank page, `npm run build` succeeds, and `npm run test` runs.

- [x] 2. Skill Graph Schema and Build-Time Validation
  Define skill-graph.json schema as TypeScript types. Create initial skill-graph.json with placeholder data (one role, 4-5 skills with prerequisites). Implement validate-graph.ts checking: no cycles, all prerequisite IDs exist, all role skill IDs exist, role prerequisite integrity (every prerequisite of a role's skill is itself in that role's skill list), all required fields present, all resources have non-empty URLs, all skills have learn and strengthen resources. Integrate into build (fails on error). Write unit tests for all validation rules including integrity violations.

- [x] 3. Core Algorithm — Gap Analysis and Tier Assignment
  Implement gap-analysis.ts (role skills + user assessment → gaps typed Learn/Strengthen). Implement tier-assignment.ts (Familiar/Comfortable satisfy prereqs, Not-yet blocks). Implement unlock-potential.ts distinguishing direct dependents from transitive downstream count. Implement within-tier sort by unlock potential descending, tiebreak alphabetical. Write comprehensive unit tests: all-comfortable (empty), all-not-yet (full path), all-familiar (Tier 1 strengthen), mixed proficiencies, familiar-unlocks-dependent, direct-vs-transitive distinction, deterministic sort.

- [x] 4. Explanation Generator
  Implement explanation-generator.ts producing deterministic explanations from graph data. Rules: skills with direct dependents → "Recommended next because [direct deps] directly require it. Learning this unlocks N skill(s)." Strengthen with dependents → "You're familiar with this. Strengthening it directly supports [deps]." Terminal → "A core requirement for [Role]." Named skills must only be direct dependents, never transitive-only. Write unit tests for each rule and edge cases.

- [x] 5. URL State Management
  Implement useUrlState hook and url-state-codec.ts reading/writing role and proficiency from URL hash. Format: `#role=<id>&<skillId>=<proficiency>`. Encode only non-default proficiencies. Use replaceState. Listen for hashchange event. Defensive parsing: invalid role → role selection, invalid skill IDs → ignore, invalid proficiency → treat as not-yet, malformed hash → role selection. Write unit tests including malformed input.

- [x] 6. UI — Role Selection Screen
  Create RoleSelector component with card-based layout. Each card: role name, track badge, description. Clicking sets role and updates URL. Style with Tailwind, responsive 768-1920px. Keyboard navigation and focus management.

- [x] 7. UI — Skill Assessment
  Create SkillAssessment listing role skills with name, description, and 3-state proficiency toggle (Not yet/Familiar/Comfortable). Changes update URL immediately. Logical skill grouping. Accessible toggles with ARIA labels.

- [x] 8. UI — Learning Path Display
  Create LearningPath component with internal TierSection, SkillCard, and ResourceLink presentational components. Top 3 Tier 1 skills (by unlock potential) get strongest emphasis as "Your Next Steps" (fewer than 3 → all emphasized). Remaining Tier 1 visible with reduced emphasis. Each card: name, Learn/Strengthen badge, explanation, resource link. Later tiers de-emphasized. Handle all-comfortable (congratulations) and all-familiar states. Responsive layout.

- [x] 9. Integration and Live Reactivity
  Wire components in App.tsx with engine pipeline (analyzeGaps → assignTiers → generateExplanation). Path regenerates live on proficiency changes. Navigation back to role selection. Test full journey: select role → assess → see path → change → refresh → state preserved. Verify hashchange sync on back/forward.

- [x] 10. Dataset — Frontend Developer (React Track)
  Curate 10 Frontend skills with 4-tier prerequisite depth. Define genuine prerequisite relationships. Curate learn resource (free, beginner) and strengthen resource (intermediate, meaningfully different) per skill. Verify role prerequisite integrity. Run build validation.

- [x] 11. Dataset — Backend Developer (Python/FastAPI Track)
  Curate 10 Backend skills with 4-tier prerequisite depth. Reuse shared skill IDs (version-control-git, python-fundamentals, sql-databases). Define prerequisites. Curate learn and strengthen resources. Verify role prerequisite integrity. Run build validation.

- [x] 12. Dataset — Data Analyst (Python/SQL Track)
  Curate 9 Data Analyst skills with 5-tier prerequisite depth. Reuse shared skill IDs (python-fundamentals, sql-databases, version-control-git). Define prerequisites. Curate learn and strengthen resources. Verify role prerequisite integrity. Run build validation.

- [x] 13. Resource Validation and Cross-Role Integrity
  Complete cross-role audit: shared skill consistency, no duplicate concepts, role coherence, prerequisite semantic validation, resource quality (50 URLs, all unique, no learn/strengthen duplicates), graph shape analysis per role, UX verification for all three roles with multiple proficiency scenarios. No changes required.

- [x] 14. Polish, Edge Cases, and Final Testing
  Visual polish (responsive layout, button states, navigation affordance, typography hierarchy). Removed unused placeholder files (Layout.tsx, SkillCard.tsx, SkillTier.tsx, useSkillGraph.ts). Cleaned dead props. Verified responsive at mobile/tablet/desktop/wide. Accessibility review passed. Edge cases tested. Production build verified. 191 tests passing.

- [ ] 15. Documentation Completion and Submission
  Finalize README (done). Ensure .kiro directory committed. Initialize Git repository and push to GitHub. Verify production deployment accessible. Record demo video (under 3 minutes). Submit to hackathon.

- [x] 16. Make Existing Personalization Capabilities Discoverable
  Post-release UX improvement to expose existing URL-state and live-recalculation features. Added "Copy My Path" button using Clipboard API with success/failure feedback. Added live-update discovery text to assessment heading. Added ordering explanation to learning path heading. No engine, schema, or architecture changes. 201 tests passing.

## Task Dependency Graph

```json
{
  "waves": [
    ["1"],
    ["2", "5", "6"],
    ["3", "7", "10"],
    ["4", "8", "11"],
    ["9", "12"],
    ["13"],
    ["14"],
    ["15"]
  ]
}
```

- Wave 1: Project scaffolding (Task 1)
- Wave 2: Schema/validation, URL state, and role selection UI can begin in parallel (Tasks 2, 5, 6)
- Wave 3: Core algorithm depends on types from Task 2; skill assessment UI depends on Task 6; first dataset depends on Task 2 (Tasks 3, 7, 10)
- Wave 4: Explanations depend on Task 3; learning path UI depends on Task 7; second dataset depends on Task 10 (Tasks 4, 8, 11)
- Wave 5: Integration requires Tasks 3-5 and 6-8; third dataset depends on Task 11 (Tasks 9, 12)
- Wave 6: Cross-role validation requires all datasets (Task 13)
- Wave 7: Polish requires integration and validated data (Task 14)
- Wave 8: Final documentation (Task 15)

## Notes

- Target approximately 25-30 unique skills across 3 roles. Quality and prerequisite depth matter more than hitting an exact count.
- README is created early (Task 1) and updated incrementally — documentation is not deferred entirely to the end.
- Scope protection: no runtime AI, backend, database, auth, persistence, external APIs, graph visualization, gamification, progress tracking, social features, or additional roles without explicit approval.
