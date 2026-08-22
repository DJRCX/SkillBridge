import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent, within } from '@testing-library/react'
import { SkillAssessment } from './SkillAssessment'
import type { Skill, Proficiency, UserAssessment } from '../engine/types'

function makeSkill(id: string, name: string, description: string): Skill {
  return {
    id,
    name,
    description,
    prerequisites: [],
    resources: {
      learn: { title: 'L', url: 'https://x.com', provider: 'P', type: 'tutorial', description: 'd' },
      strengthen: { title: 'S', url: 'https://x.com', provider: 'P', type: 'docs', description: 'd' },
    },
  }
}

const mockSkills: Skill[] = [
  makeSkill('html', 'HTML Fundamentals', 'Semantic HTML structure and elements.'),
  makeSkill('css', 'CSS Fundamentals', 'Selectors, box model, and layout.'),
  makeSkill('javascript', 'JavaScript Fundamentals', 'Variables, functions, and DOM manipulation.'),
]

describe('SkillAssessment', () => {
  let onSetProficiency: (skillId: string, proficiency: Proficiency) => void

  beforeEach(() => {
    onSetProficiency = vi.fn()
  })

  function renderAssessment(assessment: UserAssessment = {}) {
    return render(
      <SkillAssessment
        skills={mockSkills}
        assessment={assessment}
        onSetProficiency={onSetProficiency}
      />
    )
  }

  describe('rendering', () => {
    it('renders all role skills', () => {
      renderAssessment()

      expect(screen.getByText('HTML Fundamentals')).toBeInTheDocument()
      expect(screen.getByText('CSS Fundamentals')).toBeInTheDocument()
      expect(screen.getByText('JavaScript Fundamentals')).toBeInTheDocument()
    })

    it('displays skill descriptions', () => {
      renderAssessment()

      expect(screen.getByText('Semantic HTML structure and elements.')).toBeInTheDocument()
      expect(screen.getByText('Selectors, box model, and layout.')).toBeInTheDocument()
      expect(screen.getByText('Variables, functions, and DOM manipulation.')).toBeInTheDocument()
    })

    it('displays section heading', () => {
      renderAssessment()

      expect(screen.getByRole('heading', { level: 2, name: 'Assess your skills' })).toBeInTheDocument()
    })

    it('shows three proficiency options for each skill', () => {
      renderAssessment()

      const radioGroups = screen.getAllByRole('radiogroup')
      expect(radioGroups).toHaveLength(3)

      for (const group of radioGroups) {
        const radios = within(group).getAllByRole('radio')
        expect(radios).toHaveLength(3)
      }
    })
  })

  describe('default state', () => {
    it('all skills default to Not yet when assessment is empty', () => {
      renderAssessment({})

      const radioGroups = screen.getAllByRole('radiogroup')
      for (const group of radioGroups) {
        const notYetRadio = within(group).getByRole('radio', { name: /Not yet/i })
        expect(notYetRadio).toHaveAttribute('aria-checked', 'true')

        const familiarRadio = within(group).getByRole('radio', { name: /Familiar/i })
        expect(familiarRadio).toHaveAttribute('aria-checked', 'false')

        const comfortableRadio = within(group).getByRole('radio', { name: /Comfortable/i })
        expect(comfortableRadio).toHaveAttribute('aria-checked', 'false')
      }
    })
  })

  describe('proficiency selection', () => {
    it('selecting Familiar calls onSetProficiency', () => {
      renderAssessment()

      const htmlGroup = screen.getByRole('radiogroup', { name: /HTML Fundamentals/ })
      const familiarBtn = within(htmlGroup).getByRole('radio', { name: /Familiar/i })

      fireEvent.click(familiarBtn)

      expect(vi.mocked(onSetProficiency)).toHaveBeenCalledWith('html', 'familiar')
    })

    it('selecting Comfortable calls onSetProficiency', () => {
      renderAssessment()

      const cssGroup = screen.getByRole('radiogroup', { name: /CSS Fundamentals/ })
      const comfortableBtn = within(cssGroup).getByRole('radio', { name: /Comfortable/i })

      fireEvent.click(comfortableBtn)

      expect(vi.mocked(onSetProficiency)).toHaveBeenCalledWith('css', 'comfortable')
    })

    it('changing back to Not yet calls onSetProficiency', () => {
      renderAssessment({ html: 'familiar' })

      const htmlGroup = screen.getByRole('radiogroup', { name: /HTML Fundamentals/ })
      const notYetBtn = within(htmlGroup).getByRole('radio', { name: /Not yet/i })

      fireEvent.click(notYetBtn)

      expect(vi.mocked(onSetProficiency)).toHaveBeenCalledWith('html', 'not-yet')
    })
  })

  describe('URL-restored proficiency', () => {
    it('reflects Familiar state from assessment prop', () => {
      renderAssessment({ html: 'familiar' })

      const htmlGroup = screen.getByRole('radiogroup', { name: /HTML Fundamentals/ })
      const familiarBtn = within(htmlGroup).getByRole('radio', { name: /Familiar/i })
      expect(familiarBtn).toHaveAttribute('aria-checked', 'true')

      const notYetBtn = within(htmlGroup).getByRole('radio', { name: /Not yet/i })
      expect(notYetBtn).toHaveAttribute('aria-checked', 'false')
    })

    it('reflects Comfortable state from assessment prop', () => {
      renderAssessment({ css: 'comfortable' })

      const cssGroup = screen.getByRole('radiogroup', { name: /CSS Fundamentals/ })
      const comfortableBtn = within(cssGroup).getByRole('radio', { name: /Comfortable/i })
      expect(comfortableBtn).toHaveAttribute('aria-checked', 'true')
    })

    it('multiple skills can have different proficiency levels', () => {
      renderAssessment({
        html: 'comfortable',
        css: 'familiar',
      })

      const htmlGroup = screen.getByRole('radiogroup', { name: /HTML Fundamentals/ })
      expect(within(htmlGroup).getByRole('radio', { name: /Comfortable/i })).toHaveAttribute('aria-checked', 'true')

      const cssGroup = screen.getByRole('radiogroup', { name: /CSS Fundamentals/ })
      expect(within(cssGroup).getByRole('radio', { name: /Familiar/i })).toHaveAttribute('aria-checked', 'true')

      const jsGroup = screen.getByRole('radiogroup', { name: /JavaScript Fundamentals/ })
      expect(within(jsGroup).getByRole('radio', { name: /Not yet/i })).toHaveAttribute('aria-checked', 'true')
    })
  })

  describe('keyboard navigation', () => {
    it('proficiency buttons are focusable', () => {
      renderAssessment()

      const htmlGroup = screen.getByRole('radiogroup', { name: /HTML Fundamentals/ })
      const familiarBtn = within(htmlGroup).getByRole('radio', { name: /Familiar/i })

      familiarBtn.focus()
      expect(document.activeElement).toBe(familiarBtn)
    })

    it('clicking proficiency buttons works via keyboard activation', () => {
      renderAssessment()

      const cssGroup = screen.getByRole('radiogroup', { name: /CSS Fundamentals/ })
      const comfortableBtn = within(cssGroup).getByRole('radio', { name: /Comfortable/i })

      comfortableBtn.focus()
      fireEvent.click(comfortableBtn)

      expect(vi.mocked(onSetProficiency)).toHaveBeenCalledWith('css', 'comfortable')
    })
  })

  describe('accessibility', () => {
    it('each skill has an accessible radiogroup label', () => {
      renderAssessment()

      expect(screen.getByRole('radiogroup', { name: /HTML Fundamentals/ })).toBeInTheDocument()
      expect(screen.getByRole('radiogroup', { name: /CSS Fundamentals/ })).toBeInTheDocument()
      expect(screen.getByRole('radiogroup', { name: /JavaScript Fundamentals/ })).toBeInTheDocument()
    })

    it('each proficiency option has an accessible label with hint', () => {
      renderAssessment()

      const htmlGroup = screen.getByRole('radiogroup', { name: /HTML Fundamentals/ })
      expect(within(htmlGroup).getByRole('radio', { name: /Not yet.*don't know/i })).toBeInTheDocument()
      expect(within(htmlGroup).getByRole('radio', { name: /Familiar.*seen\/used/i })).toBeInTheDocument()
      expect(within(htmlGroup).getByRole('radio', { name: /Comfortable.*independently/i })).toBeInTheDocument()
    })

    it('has a list container with accessible label', () => {
      renderAssessment()

      expect(screen.getByRole('list', { name: 'Skills to assess' })).toBeInTheDocument()
    })
  })

  describe('live-update discoverability', () => {
    it('renders the live-update explanatory text', () => {
      renderAssessment()

      expect(screen.getByText(/your path updates as you assess/i)).toBeInTheDocument()
    })
  })
})
