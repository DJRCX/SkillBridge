import { useState, useCallback } from 'react'
import type { Tier, Skill } from '../engine/types'

interface LearningPathProps {
  tiers: Tier[]
  skills: Skill[]
  roleName: string
}

export function LearningPath({ tiers, skills, roleName }: LearningPathProps) {
  const skillMap = new Map(skills.map((s) => [s.id, s]))

  // Compute summary counts
  const learnCount = tiers.reduce(
    (sum, tier) => sum + tier.skills.filter((s) => s.type === 'learn').length,
    0
  )
  const strengthenCount = tiers.reduce(
    (sum, tier) => sum + tier.skills.filter((s) => s.type === 'strengthen').length,
    0
  )

  if (tiers.length === 0) {
    return <EmptyState roleName={roleName} />
  }

  return (
    <section aria-label="Learning path">
      <header className="mb-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              Your Learning Path
            </h2>
            <p className="mt-0.5 text-xs text-gray-500">
              Skills are ordered by prerequisites and unlock potential.
            </p>
          </div>
          <CopyPathButton />
        </div>
        <p className="mt-2 text-sm text-gray-600">
          {learnCount > 0 && (
            <span className="font-medium text-blue-700">{learnCount} to learn</span>
          )}
          {learnCount > 0 && strengthenCount > 0 && ', '}
          {strengthenCount > 0 && (
            <span className="font-medium text-amber-600">{strengthenCount} to strengthen</span>
          )}
        </p>
      </header>

      <div className="space-y-8">
        {tiers.map((tier, index) => (
          <TierSection
            key={tier.level}
            tier={tier}
            skillMap={skillMap}
            isFirstTier={index === 0}
          />
        ))}
      </div>
    </section>
  )
}

function CopyPathButton() {
  const [status, setStatus] = useState<'idle' | 'copied' | 'failed'>('idle')

  const handleCopy = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      setStatus('copied')
      setTimeout(() => setStatus('idle'), 2000)
    } catch {
      setStatus('failed')
      setTimeout(() => setStatus('idle'), 3000)
    }
  }, [])

  const label =
    status === 'copied' ? 'Copied!' :
    status === 'failed' ? 'Could not copy' :
    'Copy My Path'

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label="Copy your learning path URL to clipboard"
      className={`shrink-0 text-xs font-medium px-3 py-1.5 rounded-md border transition-all focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 cursor-pointer ${
        status === 'copied'
          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
          : status === 'failed'
          ? 'bg-red-50 text-red-600 border-red-200'
          : 'bg-white text-gray-600 border-gray-300 hover:border-indigo-400 hover:text-indigo-700'
      }`}
    >
      {label}
    </button>
  )
}

interface TierSectionProps {
  tier: Tier
  skillMap: Map<string, Skill>
  isFirstTier: boolean
}

function TierSection({ tier, skillMap, isFirstTier }: TierSectionProps) {
  const tierLabel = isFirstTier ? 'Your Next Steps' : `Tier ${tier.level}`

  return (
    <div
      className={isFirstTier ? '' : 'opacity-75'}
      aria-label={tierLabel}
    >
      <h3
        className={`text-xs font-semibold uppercase tracking-wide mb-3 ${
          isFirstTier ? 'text-indigo-700' : 'text-gray-400'
        }`}
      >
        {tierLabel}
      </h3>

      <div className="space-y-3">
        {tier.skills.map((tierSkill, index) => {
          const skill = skillMap.get(tierSkill.skillId)
          if (!skill) return null

          const isEmphasized = isFirstTier && index < 3

          return (
            <SkillCard
              key={tierSkill.skillId}
              skill={skill}
              type={tierSkill.type}
              explanation={tierSkill.explanation}
              isEmphasized={isEmphasized}
            />
          )
        })}
      </div>
    </div>
  )
}

interface SkillCardProps {
  skill: Skill
  type: 'learn' | 'strengthen'
  explanation: string
  isEmphasized: boolean
}

function SkillCard({ skill, type, explanation, isEmphasized }: SkillCardProps) {
  const resource = type === 'learn' ? skill.resources.learn : skill.resources.strengthen

  const borderClass = isEmphasized
    ? 'border-indigo-200 shadow-md ring-1 ring-indigo-100'
    : 'border-gray-200 shadow-sm'

  const badgeClass = type === 'learn'
    ? 'bg-blue-50 text-blue-700'
    : 'bg-amber-50 text-amber-700'

  const badgeLabel = type === 'learn' ? 'Learn' : 'Strengthen'

  return (
    <article
      className={`bg-white rounded-lg border p-4 ${borderClass}`}
      aria-label={`${skill.name} — ${badgeLabel}`}
    >
      <div className="flex items-start justify-between gap-2 mb-2">
        <h4 className="text-base font-semibold text-gray-900">
          {skill.name}
        </h4>
        <span
          className={`shrink-0 inline-block text-xs font-medium px-2 py-0.5 rounded ${badgeClass}`}
          aria-label={`Status: ${badgeLabel}`}
        >
          {badgeLabel}
        </span>
      </div>

      <p className="text-sm text-gray-500 mb-2">
        {skill.description}
      </p>

      {explanation && (
        <p className="text-sm text-gray-600 italic mb-3">
          {explanation}
        </p>
      )}

      <ResourceLink resource={resource} />
    </article>
  )
}

interface ResourceLinkProps {
  resource: Skill['resources']['learn']
}

function ResourceLink({ resource }: ResourceLinkProps) {
  return (
    <a
      href={resource.url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-800 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:ring-offset-2 rounded-sm transition-colors"
      aria-label={`${resource.title} — ${resource.provider} (opens in new tab)`}
    >
      <ResourceTypeIcon type={resource.type} />
      <span className="underline decoration-indigo-200 hover:decoration-indigo-500">{resource.title}</span>
      <span className="text-xs text-gray-400 no-underline">· {resource.provider}</span>
      <ExternalLinkIcon />
    </a>
  )
}

function ResourceTypeIcon({ type }: { type: string }) {
  const icons: Record<string, string> = {
    course: '📚',
    tutorial: '📖',
    docs: '📄',
    project: '🛠️',
  }
  return <span aria-hidden="true">{icons[type] ?? '📎'}</span>
}

function ExternalLinkIcon() {
  return (
    <svg
      className="w-3 h-3 text-gray-400 shrink-0"
      fill="none"
      stroke="currentColor"
      viewBox="0 0 24 24"
      aria-hidden="true"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14"
      />
    </svg>
  )
}

function EmptyState({ roleName }: { roleName: string }) {
  return (
    <section aria-label="Learning path complete" className="text-center py-12 px-4">
      <div className="text-4xl mb-4" aria-hidden="true">🎉</div>
      <h2 className="text-xl font-bold text-gray-900 mb-2">
        You're all caught up!
      </h2>
      <p className="text-gray-600 max-w-md mx-auto">
        You already have all the skills in the{' '}
        <span className="font-medium">{roleName}</span> track marked as
        comfortable. Adjust your assessment if anything changes.
      </p>
    </section>
  )
}
