import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, within, fireEvent, act } from '@testing-library/react'
import { LearningPath } from './LearningPath'
import type { Skill, Tier, TierSkill } from '../engine/types'

function makeSkill(id: string, name: string, description: string, prerequisites: string[] = []): Skill {
  return {
    id,
    name,
    description,
    prerequisites,
    resources: {
      learn: { title: `Learn ${name}`, url: `https://example.com/learn-${id}`, provider: 'LearnProvider', type: 'course', description: `Beginner ${name} course` },
      strengthen: { title: `Strengthen ${name}`, url: `https://example.com/strengthen-${id}`, provider: 'StrengthenProvider', type: 'docs', description: `Intermediate ${name} docs` },
    },
  }
}

function makeTierSkill(
  skillId: string,
  type: 'learn' | 'strengthen',
  explanation: string,
  transitiveCount: number = 0,
  directDependents: string[] = []
): TierSkill {
  return {
    skillId,
    type,
    explanation,
    unlockInfo: { directDependents, transitiveCount },
  }
}

const testSkills: Skill[] = [
  makeSkill('html', 'HTML Fundamentals', 'Semantic HTML structure.'),
  makeSkill('css', 'CSS Fundamentals', 'Selectors and layout.', ['html']),
  makeSkill('js', 'JavaScript', 'Variables, functions, DOM.', ['html']),
  makeSkill('react', 'React', 'Components and hooks.', ['js', 'css']),
  makeSkill('testing', 'Testing', 'Unit and integration tests.', ['react']),
  makeSkill('git', 'Version Control', 'Git branching and merging.'),
]


describe('LearningPath', () => {
  describe('tier rendering', () => {
    it('renders the correct number of tiers', () => {
      const tiers: Tier[] = [
        { level: 1, skills: [makeTierSkill('html', 'learn', 'Required by CSS and JS.', 3, ['css', 'js'])] },
        { level: 2, skills: [makeTierSkill('css', 'learn', 'Required by React.', 1, ['react'])] },
        { level: 3, skills: [makeTierSkill('react', 'learn', 'Core requirement.', 0)] },
      ]

      render(<LearningPath tiers={tiers} skills={testSkills} roleName="Frontend Developer" />)

      expect(screen.getByText('Your Next Steps')).toBeInTheDocument()
      expect(screen.getByText('Tier 2')).toBeInTheDocument()
      expect(screen.getByText('Tier 3')).toBeInTheDocument()
    })

    it('Tier 1 is labeled as "Your Next Steps"', () => {
      const tiers: Tier[] = [
        { level: 1, skills: [makeTierSkill('html', 'learn', 'Explanation.')] },
      ]

      render(<LearningPath tiers={tiers} skills={testSkills} roleName="Frontend Developer" />)

      expect(screen.getByText('Your Next Steps')).toBeInTheDocument()
    })

    it('later tiers render in correct order', () => {
      const tiers: Tier[] = [
        { level: 1, skills: [makeTierSkill('html', 'learn', 'E1.')] },
        { level: 2, skills: [makeTierSkill('css', 'learn', 'E2.')] },
        { level: 3, skills: [makeTierSkill('react', 'learn', 'E3.')] },
      ]

      render(<LearningPath tiers={tiers} skills={testSkills} roleName="Frontend Developer" />)

      const tierLabels = screen.getAllByRole('heading', { level: 3 })
      expect(tierLabels[0]).toHaveTextContent('Your Next Steps')
      expect(tierLabels[1]).toHaveTextContent('Tier 2')
      expect(tierLabels[2]).toHaveTextContent('Tier 3')
    })
  })

  describe('Tier 1 emphasis', () => {
    it('all Tier 1 skills remain visible', () => {
      const tiers: Tier[] = [
        {
          level: 1,
          skills: [
            makeTierSkill('html', 'learn', 'E1.', 4),
            makeTierSkill('css', 'learn', 'E2.', 3),
            makeTierSkill('js', 'learn', 'E3.', 2),
            makeTierSkill('git', 'learn', 'E4.', 0),
          ],
        },
      ]

      render(<LearningPath tiers={tiers} skills={testSkills} roleName="Frontend Developer" />)

      expect(screen.getByText('HTML Fundamentals')).toBeInTheDocument()
      expect(screen.getByText('CSS Fundamentals')).toBeInTheDocument()
      expect(screen.getByText('JavaScript')).toBeInTheDocument()
      expect(screen.getByText('Version Control')).toBeInTheDocument()
    })

    it('top 3 Tier 1 skills receive stronger visual emphasis', () => {
      const tiers: Tier[] = [
        {
          level: 1,
          skills: [
            makeTierSkill('html', 'learn', 'E1.', 4),
            makeTierSkill('css', 'learn', 'E2.', 3),
            makeTierSkill('js', 'learn', 'E3.', 2),
            makeTierSkill('git', 'learn', 'E4.', 0),
          ],
        },
      ]

      render(<LearningPath tiers={tiers} skills={testSkills} roleName="Frontend Developer" />)

      const articles = screen.getAllByRole('article')
      // First 3 should have the emphasis classes (ring/shadow-md)
      expect(articles[0].className).toContain('ring-1')
      expect(articles[1].className).toContain('ring-1')
      expect(articles[2].className).toContain('ring-1')
      // 4th should NOT have emphasis
      expect(articles[3].className).not.toContain('ring-1')
    })
  })

  describe('skill card content', () => {
    it('renders skill names', () => {
      const tiers: Tier[] = [
        { level: 1, skills: [makeTierSkill('html', 'learn', 'Explanation.')] },
      ]

      render(<LearningPath tiers={tiers} skills={testSkills} roleName="Frontend Developer" />)

      expect(screen.getByRole('heading', { level: 4, name: 'HTML Fundamentals' })).toBeInTheDocument()
    })

    it('renders skill descriptions', () => {
      const tiers: Tier[] = [
        { level: 1, skills: [makeTierSkill('html', 'learn', 'Explanation.')] },
      ]

      render(<LearningPath tiers={tiers} skills={testSkills} roleName="Frontend Developer" />)

      expect(screen.getByText('Semantic HTML structure.')).toBeInTheDocument()
    })

    it('renders deterministic explanations', () => {
      const tiers: Tier[] = [
        { level: 1, skills: [makeTierSkill('html', 'learn', 'Recommended because CSS and JS directly require it.')] },
      ]

      render(<LearningPath tiers={tiers} skills={testSkills} roleName="Frontend Developer" />)

      expect(screen.getByText('Recommended because CSS and JS directly require it.')).toBeInTheDocument()
    })

    it('Learn status renders correctly with badge', () => {
      const tiers: Tier[] = [
        { level: 1, skills: [makeTierSkill('html', 'learn', 'E.')] },
      ]

      render(<LearningPath tiers={tiers} skills={testSkills} roleName="Frontend Developer" />)

      const article = screen.getByRole('article', { name: /HTML Fundamentals.*Learn/ })
      expect(within(article).getByText('Learn')).toBeInTheDocument()
    })

    it('Strengthen status renders correctly with badge', () => {
      const tiers: Tier[] = [
        { level: 1, skills: [makeTierSkill('css', 'strengthen', 'Strengthen explanation.')] },
      ]

      render(<LearningPath tiers={tiers} skills={testSkills} roleName="Frontend Developer" />)

      const article = screen.getByRole('article', { name: /CSS Fundamentals.*Strengthen/ })
      expect(within(article).getByText('Strengthen')).toBeInTheDocument()
    })
  })

  describe('resources', () => {
    it('renders learn resource for Learn skills', () => {
      const tiers: Tier[] = [
        { level: 1, skills: [makeTierSkill('html', 'learn', 'E.')] },
      ]

      render(<LearningPath tiers={tiers} skills={testSkills} roleName="Frontend Developer" />)

      const link = screen.getByRole('link', { name: /Learn HTML Fundamentals/ })
      expect(link).toHaveAttribute('href', 'https://example.com/learn-html')
      expect(link).toHaveAttribute('target', '_blank')
      expect(link).toHaveAttribute('rel', 'noopener noreferrer')
    })

    it('renders strengthen resource for Strengthen skills', () => {
      const tiers: Tier[] = [
        { level: 1, skills: [makeTierSkill('css', 'strengthen', 'E.')] },
      ]

      render(<LearningPath tiers={tiers} skills={testSkills} roleName="Frontend Developer" />)

      const link = screen.getByRole('link', { name: /Strengthen CSS Fundamentals/ })
      expect(link).toHaveAttribute('href', 'https://example.com/strengthen-css')
    })

    it('resource links include provider information', () => {
      const tiers: Tier[] = [
        { level: 1, skills: [makeTierSkill('html', 'learn', 'E.')] },
      ]

      render(<LearningPath tiers={tiers} skills={testSkills} roleName="Frontend Developer" />)

      expect(screen.getByText('· LearnProvider')).toBeInTheDocument()
    })

    it('multiple resources render correctly for different skills', () => {
      const tiers: Tier[] = [
        {
          level: 1,
          skills: [
            makeTierSkill('html', 'learn', 'E1.'),
            makeTierSkill('css', 'strengthen', 'E2.'),
          ],
        },
      ]

      render(<LearningPath tiers={tiers} skills={testSkills} roleName="Frontend Developer" />)

      expect(screen.getByRole('link', { name: /Learn HTML Fundamentals/ })).toBeInTheDocument()
      expect(screen.getByRole('link', { name: /Strengthen CSS Fundamentals/ })).toBeInTheDocument()
    })

    it('resource links are keyboard accessible', () => {
      const tiers: Tier[] = [
        { level: 1, skills: [makeTierSkill('html', 'learn', 'E.')] },
      ]

      render(<LearningPath tiers={tiers} skills={testSkills} roleName="Frontend Developer" />)

      const link = screen.getByRole('link', { name: /Learn HTML Fundamentals/ })
      link.focus()
      expect(document.activeElement).toBe(link)
    })
  })

  describe('summary', () => {
    it('shows correct learn and strengthen counts', () => {
      const tiers: Tier[] = [
        {
          level: 1,
          skills: [
            makeTierSkill('html', 'learn', 'E.'),
            makeTierSkill('css', 'strengthen', 'E.'),
          ],
        },
        {
          level: 2,
          skills: [
            makeTierSkill('js', 'learn', 'E.'),
            makeTierSkill('react', 'learn', 'E.'),
          ],
        },
      ]

      render(<LearningPath tiers={tiers} skills={testSkills} roleName="Frontend Developer" />)

      expect(screen.getByText('3 to learn')).toBeInTheDocument()
      expect(screen.getByText('1 to strengthen')).toBeInTheDocument()
    })
  })

  describe('empty state', () => {
    it('shows completion message when no gaps exist', () => {
      render(<LearningPath tiers={[]} skills={testSkills} roleName="Frontend Developer" />)

      expect(screen.getByText("You're all caught up!")).toBeInTheDocument()
      expect(screen.getByText(/all the skills/)).toBeInTheDocument()
      expect(screen.getByText('Frontend Developer')).toBeInTheDocument()
    })

    it('does not render tier sections when empty', () => {
      render(<LearningPath tiers={[]} skills={testSkills} roleName="Frontend Developer" />)

      expect(screen.queryByText('Your Next Steps')).not.toBeInTheDocument()
      expect(screen.queryByRole('article')).not.toBeInTheDocument()
    })
  })

  describe('comfortable skills', () => {
    it('comfortable skills do not appear in the path', () => {
      // Only learn/strengthen skills should be in tiers — comfortable ones excluded by engine
      const tiers: Tier[] = [
        { level: 1, skills: [makeTierSkill('js', 'learn', 'E.')] },
      ]

      render(<LearningPath tiers={tiers} skills={testSkills} roleName="Frontend Developer" />)

      // html and css not in tiers, so they should not render
      expect(screen.queryByText('HTML Fundamentals')).not.toBeInTheDocument()
      expect(screen.queryByText('CSS Fundamentals')).not.toBeInTheDocument()
      expect(screen.getByText('JavaScript')).toBeInTheDocument()
    })
  })

  describe('reactivity', () => {
    it('changing tiers data causes the rendered path to update', () => {
      const initialTiers: Tier[] = [
        { level: 1, skills: [makeTierSkill('html', 'learn', 'E1.')] },
      ]

      const { rerender } = render(
        <LearningPath tiers={initialTiers} skills={testSkills} roleName="Frontend Developer" />
      )

      expect(screen.getByText('HTML Fundamentals')).toBeInTheDocument()
      expect(screen.getByText('1 to learn')).toBeInTheDocument()

      // Simulate assessment change: html becomes comfortable, js appears
      const updatedTiers: Tier[] = [
        { level: 1, skills: [makeTierSkill('js', 'learn', 'E2.'), makeTierSkill('css', 'strengthen', 'E3.')] },
      ]

      rerender(
        <LearningPath tiers={updatedTiers} skills={testSkills} roleName="Frontend Developer" />
      )

      expect(screen.queryByText('HTML Fundamentals')).not.toBeInTheDocument()
      expect(screen.getByText('JavaScript')).toBeInTheDocument()
      expect(screen.getByText('CSS Fundamentals')).toBeInTheDocument()
      expect(screen.getByText('1 to learn')).toBeInTheDocument()
      expect(screen.getByText('1 to strengthen')).toBeInTheDocument()
    })
  })

  describe('Copy My Path button', () => {
    const singleTier: Tier[] = [
      { level: 1, skills: [makeTierSkill('html', 'learn', 'E.')] },
    ]

    beforeEach(() => {
      vi.restoreAllMocks()
    })

    it('renders the Copy My Path button', () => {
      render(<LearningPath tiers={singleTier} skills={testSkills} roleName="Frontend Developer" />)
      expect(screen.getByRole('button', { name: /copy your learning path/i })).toBeInTheDocument()
    })

    it('button has an accessible name', () => {
      render(<LearningPath tiers={singleTier} skills={testSkills} roleName="Frontend Developer" />)
      const button = screen.getByRole('button', { name: /copy your learning path/i })
      expect(button).toHaveAttribute('aria-label')
    })

    it('clicking calls navigator.clipboard.writeText with the current URL', async () => {
      const mockWriteText = vi.fn().mockResolvedValue(undefined)
      Object.assign(navigator, { clipboard: { writeText: mockWriteText } })

      render(<LearningPath tiers={singleTier} skills={testSkills} roleName="Frontend Developer" />)
      const button = screen.getByRole('button', { name: /copy your learning path/i })

      await act(async () => {
        fireEvent.click(button)
      })

      expect(mockWriteText).toHaveBeenCalledWith(window.location.href)
    })

    it('shows "Copied!" after successful copy', async () => {
      const mockWriteText = vi.fn().mockResolvedValue(undefined)
      Object.assign(navigator, { clipboard: { writeText: mockWriteText } })

      render(<LearningPath tiers={singleTier} skills={testSkills} roleName="Frontend Developer" />)
      const button = screen.getByRole('button', { name: /copy your learning path/i })

      await act(async () => {
        fireEvent.click(button)
      })

      expect(screen.getByText('Copied!')).toBeInTheDocument()
    })

    it('returns to normal state after timeout', async () => {
      vi.useFakeTimers()
      const mockWriteText = vi.fn().mockResolvedValue(undefined)
      Object.assign(navigator, { clipboard: { writeText: mockWriteText } })

      render(<LearningPath tiers={singleTier} skills={testSkills} roleName="Frontend Developer" />)
      const button = screen.getByRole('button', { name: /copy your learning path/i })

      await act(async () => {
        fireEvent.click(button)
      })

      expect(screen.getByText('Copied!')).toBeInTheDocument()

      act(() => {
        vi.advanceTimersByTime(2500)
      })

      expect(screen.getByText('Copy My Path')).toBeInTheDocument()
      vi.useRealTimers()
    })

    it('does not crash on clipboard failure', async () => {
      const mockWriteText = vi.fn().mockRejectedValue(new Error('Not allowed'))
      Object.assign(navigator, { clipboard: { writeText: mockWriteText } })

      render(<LearningPath tiers={singleTier} skills={testSkills} roleName="Frontend Developer" />)
      const button = screen.getByRole('button', { name: /copy your learning path/i })

      await act(async () => {
        fireEvent.click(button)
      })

      // Should not crash — component should still be rendered
      expect(button).toBeInTheDocument()
    })

    it('does not show "Copied!" on failure', async () => {
      const mockWriteText = vi.fn().mockRejectedValue(new Error('Not allowed'))
      Object.assign(navigator, { clipboard: { writeText: mockWriteText } })

      render(<LearningPath tiers={singleTier} skills={testSkills} roleName="Frontend Developer" />)
      const button = screen.getByRole('button', { name: /copy your learning path/i })

      await act(async () => {
        fireEvent.click(button)
      })

      expect(screen.queryByText('Copied!')).not.toBeInTheDocument()
      expect(screen.getByText('Could not copy')).toBeInTheDocument()
    })

    it('is keyboard activatable', () => {
      render(<LearningPath tiers={singleTier} skills={testSkills} roleName="Frontend Developer" />)
      const button = screen.getByRole('button', { name: /copy your learning path/i })
      button.focus()
      expect(document.activeElement).toBe(button)
    })
  })

  describe('ordering explanation', () => {
    it('renders the ordering explanation text', () => {
      const tiers: Tier[] = [
        { level: 1, skills: [makeTierSkill('html', 'learn', 'E.')] },
      ]

      render(<LearningPath tiers={tiers} skills={testSkills} roleName="Frontend Developer" />)

      expect(screen.getByText(/ordered by prerequisites and unlock potential/i)).toBeInTheDocument()
    })
  })
})
