import type { Skill, Proficiency, UserAssessment } from '../engine/types'

interface SkillAssessmentProps {
  skills: Skill[]
  assessment: UserAssessment
  onSetProficiency: (skillId: string, proficiency: Proficiency) => void
}

const PROFICIENCY_OPTIONS: { value: Proficiency; label: string; hint: string }[] = [
  { value: 'not-yet', label: 'Not yet', hint: "I don't know this yet." },
  { value: 'familiar', label: 'Familiar', hint: "I've seen/used this, but need more practice." },
  { value: 'comfortable', label: 'Comfortable', hint: 'I can use this independently.' },
]

export function SkillAssessment({
  skills,
  assessment,
  onSetProficiency,
}: SkillAssessmentProps) {
  return (
    <section aria-label="Skill assessment">
      <h2 className="text-lg font-semibold text-gray-800 mb-2">
        Assess your skills
      </h2>
      <p className="text-xs text-gray-500 mb-4">
        Rate each skill honestly — this drives your personalized path.
      </p>

      <div className="space-y-3" role="list" aria-label="Skills to assess">
        {skills.map((skill) => (
          <SkillRow
            key={skill.id}
            skill={skill}
            currentProficiency={assessment[skill.id] ?? 'not-yet'}
            onSetProficiency={onSetProficiency}
          />
        ))}
      </div>
    </section>
  )
}

interface SkillRowProps {
  skill: Skill
  currentProficiency: Proficiency
  onSetProficiency: (skillId: string, proficiency: Proficiency) => void
}

function SkillRow({ skill, currentProficiency, onSetProficiency }: SkillRowProps) {
  return (
    <fieldset
      className="bg-white rounded-lg border border-gray-200 p-3 shadow-sm"
      role="listitem"
    >
      <legend className="sr-only">
        Proficiency for {skill.name}
      </legend>
      <div className="flex flex-col gap-2">
        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-gray-900">
            {skill.name}
          </h3>
          <p className="mt-0.5 text-xs text-gray-500 leading-relaxed">
            {skill.description}
          </p>
        </div>

        <div
          className="flex flex-wrap gap-1"
          role="radiogroup"
          aria-label={`Proficiency level for ${skill.name}`}
        >
          {PROFICIENCY_OPTIONS.map((option) => (
            <ProficiencyButton
              key={option.value}
              skillId={skill.id}
              option={option}
              isSelected={currentProficiency === option.value}
              onSelect={onSetProficiency}
            />
          ))}
        </div>
      </div>
    </fieldset>
  )
}

interface ProficiencyButtonProps {
  skillId: string
  option: { value: Proficiency; label: string; hint: string }
  isSelected: boolean
  onSelect: (skillId: string, proficiency: Proficiency) => void
}

function ProficiencyButton({ skillId, option, isSelected, onSelect }: ProficiencyButtonProps) {
  const baseClasses = 'px-2.5 py-1 text-xs font-medium rounded-md border transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-1 cursor-pointer'

  const selectedClasses: Record<Proficiency, string> = {
    'not-yet': 'bg-gray-700 text-white border-gray-700',
    'familiar': 'bg-amber-500 text-white border-amber-500',
    'comfortable': 'bg-emerald-600 text-white border-emerald-600',
  }

  const unselectedClasses = 'bg-white text-gray-600 border-gray-300 hover:border-gray-400 hover:bg-gray-50'

  return (
    <button
      type="button"
      role="radio"
      aria-checked={isSelected}
      aria-label={`${option.label}: ${option.hint}`}
      title={option.hint}
      onClick={() => onSelect(skillId, option.value)}
      className={`${baseClasses} ${isSelected ? selectedClasses[option.value] : unselectedClasses}`}
    >
      {option.label}
    </button>
  )
}
