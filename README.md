# SkillBridge

Personalized, prerequisite-aware learning paths for self-taught and early-career developers.

## Project Overview

SkillBridge is a static client-side web application that generates personalized learning paths based on a user's target technical role and current skill proficiency.

**The problem:** A self-taught or junior developer knows the role they want but doesn't know what skills they're missing, what to learn first, or which resources match their gaps. Existing roadmaps show everything to everyone — SkillBridge shows *you* what *you* need next.

**Who it's for:** Self-taught or early-career developers with uneven technical skills who want to level up toward a specific technical role.

**Core value proposition:** Given where you are now and where you want to go, here's what to learn next and in what order — with explanations of why.

## Key Features

- **Role selection** — Choose from three curated technical tracks: Frontend Developer (React), Backend Developer (Python/FastAPI), Data Analyst (Python/SQL)
- **Three-state skill assessment** — Rate each skill as Not yet, Familiar, or Comfortable
- **Prerequisite-aware personalized path** — Skills are organized into tiers based on genuine prerequisite dependencies, not arbitrary ordering
- **Next 1–3 emphasis** — The top skills by unlock potential are visually highlighted as your immediate starting point
- **Deterministic explanations** — Every recommendation includes a factual explanation derived from the prerequisite graph (e.g., "Recommended next because React Fundamentals and Frontend Testing directly require it")
- **Learn vs Strengthen resources** — Not-yet skills get beginner resources; Familiar skills get intermediate resources
- **URL-based state persistence** — Your role and assessment are encoded in the URL hash. Refresh, bookmark, or share — the state survives

## How It Works

```
Role selection
    ↓
Skill assessment (3-state proficiency per skill)
    ↓
Gap analysis (exclude Comfortable, categorize Learn/Strengthen)
    ↓
Tier assignment (topological sort respecting prerequisites)
    ↓
Within-tier ranking (unlock potential: skills that unblock the most downstream)
    ↓
Deterministic explanations (direct dependents named, transitive count shown)
    ↓
Proficiency-appropriate curated resources
```

The entire pipeline is deterministic. There is no runtime AI, no LLM, no external API calls. The same inputs always produce the same output. The skill graph is a static JSON dataset validated at build time.

## Technical Architecture

| Technology | Version | Purpose |
|-----------|---------|---------|
| TypeScript | 7.0 | Language (native Go compiler) |
| React | 19.2 | UI framework |
| Vite | 8.2 | Build tool (Rolldown bundler) |
| Tailwind CSS | 4.3 | Styling |
| Vitest | 4.1 | Test framework |

**Architecture:** Fully client-side single-page application. No backend, no database, no authentication, no external APIs at runtime. All computation happens in the browser using a static skill graph dataset bundled at build time.

**Module structure:**
- `src/engine/` — Pure TypeScript algorithm functions (gap analysis, tier assignment, unlock potential, explanation generation, graph validation)
- `src/components/` — React UI components (RoleSelector, SkillAssessment, LearningPath)
- `src/hooks/` — React hooks and URL state codec
- `src/data/` — Static skill graph JSON (3 roles, 25 skills)
- `scripts/` — Build-time data validation

## Setup

**Prerequisites:**
- Node.js 20.19+ or 22.12+
- npm

**Install and run:**
```bash
git clone https://github.com/DJRCX/SkillBridge.git
cd SkillBridge
npm install
npm run dev
```

The application will be available at `http://localhost:5173`.

**Run tests:**
```bash
npm run test
```

**Production build:**
```bash
npm run build
npm run preview
```

The production build runs data validation → TypeScript type checking → Vite bundling. If the skill graph data is invalid, the build fails with a descriptive error.

## Usage

1. **Select a role** — Choose Frontend Developer, Backend Developer, or Data Analyst from the landing page
2. **Assess your skills** — For each skill in the role's track, select your proficiency level:
   - **Not yet** — You haven't learned this skill
   - **Familiar** — You've used it but need more practice
   - **Comfortable** — You can use it independently
3. **View your learning path** — The path updates live as you change proficiency levels:
   - Skills are organized into prerequisite tiers
   - Your top 1–3 next steps are visually emphasized
   - Each skill includes an explanation of why it's recommended in that order
   - Each skill links to an appropriate free learning resource
4. **Bookmark or share** — The URL encodes your complete state. Reload or share it to restore exactly where you were.

## Testing

The project has 191 automated tests covering:

- **Engine unit tests** — Gap analysis, tier assignment, unlock potential (direct vs transitive), explanation generation, graph validation (cycle detection, referential integrity, role prerequisite integrity)
- **URL state tests** — Encoding, decoding, defensive parsing, malformed input handling, hashchange rehydration
- **Component tests** — Role selection, skill assessment, learning path rendering
- **Integration tests** — Full user flow including proficiency changes, path recomputation, URL persistence, role switching, and the complete specified E2E scenario

```bash
npm run test        # Run all tests (191 passing)
npm run test:watch  # Watch mode during development
```

Current verification status:
- 191 tests passing
- TypeScript strict mode — zero type errors
- Build-time data validation — passes
- Production build — succeeds

## Kiro Usage

This project was built using [Kiro](https://kiro.dev) as a specification-driven development workflow. Kiro was used throughout the entire development lifecycle — not as a code generator, but as a structured engineering partner.

### Development process

The `.kiro/specs/` directory contains the complete specification artifacts:

1. **Phase 1 — Exploration:** Product direction, primary user definition, scope decisions, differentiation analysis, data strategy, and AI strategy — all conducted through structured conversation before writing any specification
2. **Phase 2 — Specification:** Formal requirements (FR-1 through FR-8, NFR-1 through NFR-4), design document with architecture, data models, algorithm design, and correctness properties
3. **Phase 3 — Implementation:** 15 tasks executed sequentially following the specification, with verification at each step

### Concrete Kiro-assisted engineering

- **Graph validation system** — Build-time validator with cycle detection (DFS), referential integrity, and role prerequisite integrity invariant
- **Tier assignment algorithm** — Topological layering with proficiency-aware prerequisite satisfaction (Kahn's algorithm variant)
- **Unlock potential computation** — Distinguishing direct dependents from transitive downstream count to avoid misleading explanations
- **Deterministic explanation generation** — Rule-based explanations that only name direct dependents, never transitive-only relationships
- **URL state codec** — Defensive parsing with graceful degradation for malformed input, hashchange event handling
- **Dataset curation** — Three complete role tracks with cross-role validation, shared skill integrity, and resource quality audit
- **Release readiness** — Responsive testing, accessibility review, edge-case verification, and production build validation

### What makes this meaningful

Kiro usage is not bolted on — it shaped the product architecture. The specification was written *before* implementation, and decisions documented in Phase 1 (such as "no runtime AI" and "deterministic explanations only name direct dependents") directly influenced the final code. The `.kiro/specs/` directory is a genuine engineering artifact, not a post-hoc document.

## Data Sources and Attribution

SkillBridge links to free third-party educational resources. It does not reproduce or host their content.

**Resource providers referenced in the skill graph:**

| Provider | Resources used |
|----------|---------------|
| [web.dev](https://web.dev) | HTML, CSS, Responsive Design courses |
| [MDN Web Docs](https://developer.mozilla.org) | HTML, CSS, HTTP, Fetch API references |
| [freeCodeCamp](https://www.freecodecamp.org) | JavaScript, Git, Data Analysis courses |
| [React](https://react.dev) | React tutorials and API reference |
| [TypeScript](https://www.typescriptlang.org) | TypeScript handbook and quickstart |
| [The Odin Project](https://www.theodinproject.com) | API consumption tutorial |
| [Vitest](https://vitest.dev) | Testing guide |
| [Testing Library](https://testing-library.com) | React testing docs |
| [javascript.info](https://javascript.info) | JavaScript deep-dive tutorial |
| [Python.org](https://docs.python.org) | Python tutorial and data structures |
| [py4e.com](https://www.py4e.com) | Python for Everybody course |
| [Real Python](https://realpython.com) | OOP, pytest, data cleaning tutorials |
| [SQLBolt](https://sqlbolt.com) | Interactive SQL lessons |
| [PostgreSQL Tutorial](https://www.postgresqltutorial.com) | Advanced SQL tutorial |
| [FastAPI](https://fastapi.tiangolo.com) | Framework tutorial, security, testing, deployment |
| [SQLAlchemy](https://docs.sqlalchemy.org) | ORM tutorial and Alembic migrations |
| [OWASP](https://cheatsheetseries.owasp.org) | Authentication cheat sheet |
| [Docker](https://docs.docker.com) | Getting started guide |
| [restfulapi.net](https://restfulapi.net) | REST design best practices |
| [pandas](https://pandas.pydata.org) | Getting started tutorials, user guide, missing data |
| [Matplotlib](https://matplotlib.org) | Plotting tutorials |
| [Seaborn](https://seaborn.pydata.org) | Statistical visualization tutorial |
| [Khan Academy](https://www.khanacademy.org) | Statistics and probability course |
| [Green Tea Press](https://greenteapress.com) | Think Stats (free online book) |
| [Jake VanderPlas](https://jakevdp.github.io/PythonDataScienceHandbook/) | Python Data Science Handbook |
| [Dataquest](https://www.dataquest.io) | Jupyter notebook tutorial |
| [Google / Coursera](https://www.coursera.org) | Data storytelling lecture |
| [Storytelling with Data](https://www.storytellingwithdata.com) | Chart guide |
| [git-scm.com](https://git-scm.com) | Pro Git book |

All linked resources are free to access at the time of curation.

## Third-Party Dependencies

| Package | Version | License | Purpose |
|---------|---------|---------|---------|
| react | 19.2 | MIT | UI framework |
| react-dom | 19.2 | MIT | React DOM renderer |
| typescript | 7.0 | Apache-2.0 | Language |
| vite | 8.2 | MIT | Build tool |
| @vitejs/plugin-react | 6.x | MIT | React Vite plugin |
| tailwindcss | 4.3 | MIT | CSS framework |
| @tailwindcss/vite | 4.3 | MIT | Tailwind Vite integration |
| vitest | 4.1 | MIT | Test runner |
| @testing-library/react | 16.x | MIT | Component testing |
| @testing-library/jest-dom | 7.x | MIT | DOM assertions |
| jsdom | 30.x | MIT | Test DOM environment |
| tsx | latest | MIT | TypeScript script execution |

## Limitations

- **Self-assessment is user-provided** — SkillBridge trusts the user's proficiency ratings. It does not verify or test skill levels.
- **Three role tracks** — Only Frontend Developer (React), Backend Developer (Python/FastAPI), and Data Analyst (Python/SQL) are currently covered.
- **Curated prerequisite relationships** — The prerequisite graph represents credible learning dependencies, not universally authoritative claims. Reasonable people may disagree on some orderings.
- **Resource snapshots** — Linked resources were verified at curation time. External URLs may change or become unavailable independently of SkillBridge.
- **No persistence** — State exists only in the URL. There are no user accounts or saved progress.

## License

MIT
