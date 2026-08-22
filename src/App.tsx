import { useMemo } from 'react'
import { useUrlState } from './hooks/useUrlState'
import { RoleSelector } from './components/RoleSelector'
import { SkillAssessment } from './components/SkillAssessment'
import { LearningPath } from './components/LearningPath'
import { analyzeGaps } from './engine/gap-analysis'
import { assignTiers } from './engine/tier-assignment'
import { generateExplanation, buildSkillNamesMap } from './engine/explanation-generator'
import skillGraphData from './data/skill-graph.json'
import type { SkillGraph, Tier } from './engine/types'

const skillGraph = skillGraphData as SkillGraph

function App() {
  const { selectedRoleId, assessment, setRole, setProficiency, clearRole } = useUrlState(skillGraph)

  const selectedRole = useMemo(
    () => skillGraph.roles.find((r) => r.id === selectedRoleId),
    [selectedRoleId]
  )

  // Get the skills for the selected role, in the order defined by the role
  const roleSkills = useMemo(() => {
    if (!selectedRole) return []
    const skillMap = new Map(skillGraph.skills.map((s) => [s.id, s]))
    return selectedRole.skills
      .map((id) => skillMap.get(id))
      .filter((s) => s !== undefined)
  }, [selectedRole])

  // Compute the learning path from the engine
  const tiers: Tier[] = useMemo(() => {
    if (!selectedRole) return []

    const gaps = analyzeGaps(selectedRole.skills, skillGraph.skills, assessment)
    if (gaps.length === 0) return []

    const rawTiers = assignTiers(gaps, skillGraph.skills, assessment)

    // Attach deterministic explanations to each tier skill
    const skillNames = buildSkillNamesMap(skillGraph.skills)

    return rawTiers.map((tier) => ({
      ...tier,
      skills: tier.skills.map((tierSkill) => ({
        ...tierSkill,
        explanation: generateExplanation({
          skillId: tierSkill.skillId,
          gapType: tierSkill.type,
          unlockInfo: tierSkill.unlockInfo,
          roleName: selectedRole.name,
          skillNames,
        }),
      })),
    }))
  }, [selectedRole, assessment])

  // If no valid role selected, show role selection
  if (!selectedRoleId || !selectedRole) {
    return <RoleSelector roles={skillGraph.roles} onSelectRole={setRole} />
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-5xl mx-auto px-4 py-6 sm:py-8">
        <nav className="mb-6 flex items-center justify-between">
          <button
            onClick={clearRole}
            className="inline-flex items-center gap-1 text-sm text-indigo-600 hover:text-indigo-800 hover:bg-indigo-50 rounded-md px-2 py-1 -ml-2 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 transition-colors"
            aria-label="Back to role selection"
          >
            <span aria-hidden="true">←</span>
            <span>Choose a different role</span>
          </button>
          <button
            onClick={clearRole}
            className="focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 rounded"
            aria-label="SkillBridge home"
          >
            <img
              src="/Logo/onlylogo.png"
              alt=""
              aria-hidden="true"
              className="h-7 sm:h-8"
            />
          </button>
        </nav>

        <header className="mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">
            {selectedRole.name}
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            <span className="inline-block bg-indigo-50 text-indigo-700 text-xs font-medium px-2 py-0.5 rounded mr-2">
              {selectedRole.track}
            </span>
            Assess your skills to get a personalized learning path.
          </p>
        </header>

        <div className="grid gap-8 md:grid-cols-5">
          <div className="md:col-span-2">
            <SkillAssessment
              skills={roleSkills}
              assessment={assessment}
              onSetProficiency={setProficiency}
            />
          </div>

          <div className="md:col-span-3">
            <LearningPath
              tiers={tiers}
              skills={skillGraph.skills}
              roleName={selectedRole.name}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

export default App
