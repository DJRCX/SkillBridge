# Requirements Document

## Introduction

SkillBridge is a static client-side web application that generates personalized, prerequisite-aware learning paths for self-taught and early-career developers who want to level up toward a specific technical role.

The application takes two inputs — a target role and the user's current skill proficiency — and produces one output: a tier-organized learning path with curated resources, emphasizing the user's next 1-3 recommended skills with deterministic explanations of why each skill is recommended in that order.

**Primary User:** Self-taught or early-career developer with uneven technical skills who wants to level up toward a specific technical role. This user has scattered knowledge, may have gaps in fundamentals, and needs structure — not just a list of courses, but a sequence that respects prerequisites.

**Core Value Proposition:** "Given where you are now and where you want to go, here's what to learn next and in what order — with explanations of why."

## Glossary

- **Role**: A concrete, recognizable technical job title that a junior/self-taught developer could target (e.g., Frontend Developer, Backend Developer, Data Analyst). Each role has a single technology track.
- **Skill**: A discrete, learnable technical competency representing approximately 1-4 weeks of focused study (e.g., JavaScript Fundamentals, SQL & Querying).
- **Proficiency**: A user's self-assessed level for a skill — one of Not yet, Familiar, or Comfortable.
- **Prerequisite**: A genuine technical dependency between skills (AND logic). A skill's prerequisites must all be satisfied before it appears in an early tier.
- **Tier**: A group of skills in the learning path that share the same prerequisite depth. All skills in a tier can be learned in parallel.
- **Unlock Potential**: The number of downstream skills (direct + transitive) that depend on a given skill.
- **Direct Dependent**: A skill that lists another skill as an immediate prerequisite in its prerequisites array.
- **Transitive Dependent**: A skill reachable downstream through a chain of prerequisites, but not a direct dependent.
- **Gap**: A skill required by the target role that the user has not yet marked as Comfortable.
- **Learn Resource**: A beginner-level learning resource for users who marked a skill as "Not yet."
- **Strengthen Resource**: An intermediate-level resource for users who marked a skill as "Familiar" — meaningfully different from the learn resource.

## Requirements

### FR-1: Role Selection
The user must be able to select a target role from a predefined list of available roles.

**Acceptance criteria:**
- Display all available roles with name and brief description
- Each role indicates its technology track (e.g., "Frontend Developer — React track")
- Selecting a role navigates to the skill assessment for that role
- Initial roles: Frontend Developer (React), Backend Developer (Python/FastAPI), Data Analyst (Python/pandas)

### FR-2: Skill Assessment
The user must be able to assess their current proficiency for each skill required by the selected role.

**Acceptance criteria:**
- Display all skills relevant to the selected role
- Each skill shows its name and a brief description
- User can set proficiency to one of three states: Not yet, Familiar, Comfortable
- Default state for all skills is "Not yet"
- User can change proficiency at any time before or after generating the path
- Skills should be presented in a logical grouping (not random order)

### FR-3: Learning Path Generation
The application must generate a personalized learning path based on skill gaps and prerequisites.

**Acceptance criteria:**
- Skills marked "Comfortable" are excluded from the path entirely
- Skills marked "Familiar" appear as "Strengthen" recommendations
- Skills marked "Not yet" appear as "Learn" recommendations
- Skills are organized into prerequisite tiers:
  - Tier 1: Skills with all prerequisites satisfied (immediately learnable)
  - Tier 2: Skills unlocked after Tier 1 completion
  - Tier N: Skills unlocked after Tier N-1 completion
- "Familiar" skills satisfy prerequisites for downstream skills (they unlock dependents)
- "Not yet" skills do NOT satisfy prerequisites (they block dependents)
- Within a tier, skills are sorted by unlock potential (descending) — skills that are prerequisites for more downstream skills appear first. Unlock potential counts both direct and transitive downstream dependencies.
- If all skills are "Comfortable," display a completion/congratulations state
- If all skills are "Familiar," all appear as Tier 1 "Strengthen" recommendations

### FR-4: Next Steps Emphasis
The learning path must visually emphasize the user's immediate next 1-3 skills.

**Acceptance criteria:**
- Tier 1 contains ALL immediately available skills (no skills are hidden)
- The top 3 skills in Tier 1 (after within-tier unlock-potential sorting) receive the strongest visual emphasis as "Your Next Steps"
- If Tier 1 contains fewer than 3 skills, all Tier 1 skills receive full emphasis
- Remaining Tier 1 skills (beyond the top 3) are visible but with slightly reduced emphasis
- Subsequent tiers are visible but further visually de-emphasized
- Each emphasized skill shows: name, type (Learn or Strengthen), and the "why" explanation
- The user can scan the full path without interaction but is drawn to the top next steps first

### FR-5: Deterministic Explanations
Each skill in the learning path must include a brief explanation of why it is recommended and why it appears in its current position.

**Acceptance criteria:**
- Explanations are generated deterministically from graph data (not AI-generated)
- Explanations must distinguish between direct dependents (skills that list this skill as an immediate prerequisite) and transitive unlock potential (total downstream skills reachable through the dependency chain)
- For skills with direct dependents in the path: "Recommended because [X, Y, Z] directly require it. Learning this unlocks N skill(s) in your path."
  - [X, Y, Z] must only list skills that have this skill as a direct prerequisite, never transitive-only dependents
- For "Strengthen" skills with direct dependents: "You're familiar with this. Strengthening it directly supports [X, Y] which build on it."
- For terminal skills (no direct dependents in the remaining path): "A core requirement for [Role Name]."
- Explanations must be factually derived from the prerequisite graph, never invented
- The unlock count (N) may include transitive dependents but the named skills must only be direct dependents

### FR-6: Proficiency-Appropriate Resources
Each skill in the learning path must display relevant learning resources appropriate to the user's proficiency gap.

**Acceptance criteria:**
- Skills marked "Not yet" display a "learn" resource (beginner-level)
- Skills marked "Familiar" display a "strengthen" resource (intermediate-level)
- Each resource shows: title, provider, type (course/tutorial/docs/project), and a link
- Resources must be free to access without a paywall
- Resources must be currently accessible (valid URLs)

### FR-7: URL-Based State Persistence
The application must persist the user's selections in the URL so that refreshing or bookmarking preserves state.

**Acceptance criteria:**
- The selected role is encoded in the URL
- Skill proficiency selections are encoded in the URL
- Navigating to a URL with encoded state restores the full application state
- Changing selections updates the URL without a full page reload
- The URL is human-readable where practical but correctness takes priority over readability
- The application listens for the browser `hashchange` event to stay synchronized with manual URL edits or back/forward navigation
- Invalid role IDs in the URL are ignored and the application falls back to role selection
- Invalid skill IDs in the URL are silently ignored (do not crash or corrupt valid state)
- Invalid proficiency values in the URL are silently ignored (treated as default "not-yet")
- Malformed URL state must never crash the application

### FR-8: Responsive Design
The application must be usable on desktop and tablet screen sizes.

**Acceptance criteria:**
- Layout adapts to viewport widths from 768px to 1920px
- Content is readable without horizontal scrolling
- Interactive elements are accessible at all supported sizes
- Mobile (< 768px) is not required for MVP but should not be completely broken

### NFR-1: Performance
- Initial page load under 2 seconds on a typical broadband connection
- Path generation is instantaneous (< 100ms) — all computation is client-side
- No external API calls at runtime

### NFR-2: Reliability
- Application functions without a backend server
- No runtime dependencies on external services
- Deployable as static files to any static hosting provider

### NFR-3: Accessibility
- Semantic HTML structure
- Keyboard navigable
- Sufficient color contrast (WCAG AA)
- Screen reader compatible labels for interactive elements

### NFR-4: Data Integrity
- All skill relationships, prerequisites, and resources are version-controlled in the repository
- The skill graph is validated at build time (no cycles, no orphan references, all prerequisites exist)
- Role prerequisite integrity: for every role, every prerequisite of every skill in that role must itself be in that role's skill list
- The application never presents AI-generated or hallucinated skill recommendations

### DR-1: Skill Graph Structure
A single `skill-graph.json` file containing:
- Role definitions (id, name, description, track, required skill IDs)
- Skill definitions (id, name, description, prerequisites as skill IDs)
- Resource definitions per skill (learn resource, strengthen resource — each with title, url, provider, type, description)

### DR-2: Initial Dataset
- 3 roles: Frontend Developer (React), Backend Developer (Python/FastAPI), Data Analyst (Python/pandas)
- Approximately 25-30 unique skills with meaningful prerequisite depth (3-5 levels)
- Quality and credible prerequisite depth are more important than hitting an exact skill count
- Shared skills across roles where appropriate (e.g., Git, Python Fundamentals)
- 2 resources per skill (1 learn, 1 strengthen)
- All resources must be free, currently accessible, and in English

### DR-3: Skill Curation Rules
- Skills must be concretely learnable (not soft skills or personality traits)
- Skills must be self-assessable at the three proficiency levels
- Each skill represents approximately 1-4 weeks of focused study
- Prerequisites must be genuine technical dependencies
- Shared skills use the same ID and definition across roles

### DR-4: Resource Curation Rules
- Resources must be free to access without a paywall
- Resources must be currently accessible (valid URLs) and in English
- The learn resource must be appropriate for someone with no prior experience with the skill
- The strengthen resource must be meaningfully appropriate for someone already familiar — must NOT duplicate the learn resource
- Strengthen resources should target intermediate depth: official documentation, project-based exercises, deeper concept explanations, or advanced tutorials
- Each resource includes: title, url, provider, type (course/tutorial/docs/project), description

### Constraints
- No runtime AI or LLM usage
- No authentication or user accounts
- No database or server-side persistence
- No external API calls at runtime
- No technology alternatives within a role's track
- No graph visualization
- No gamification or progress tracking
- No social features
- No additional role tracks beyond the initial 3 without explicit approval
- TypeScript 7.0 + React 19.2 + Vite 8.x + Tailwind CSS 4.x
- Minimum Node.js version: 20.19+ or 22.12+ (required by Vite 8)
- Fully static deployment
- Must be functional for judges without setup beyond `npm install && npm run dev`
