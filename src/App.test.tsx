import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, fireEvent, act, within } from '@testing-library/react'
import App from './App'

describe('App — Role Selection', () => {
  beforeEach(() => {
    window.location.hash = ''
  })

  it('shows role selection when no role is in the URL', () => {
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: 'SkillBridge' })).toBeInTheDocument()
    expect(screen.getByText('Frontend Developer')).toBeInTheDocument()
  })

  it('shows role selection for an invalid role in the URL', () => {
    window.location.hash = '#role=nonexistent'
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: 'SkillBridge' })).toBeInTheDocument()
    expect(screen.getByRole('list', { name: 'Available roles' })).toBeInTheDocument()
  })

  it('selecting a role transitions to the assessment and path view', () => {
    render(<App />)
    fireEvent.click(screen.getByText('Frontend Developer'))
    expect(screen.queryByRole('list', { name: 'Available roles' })).not.toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 1, name: 'Frontend Developer' })).toBeInTheDocument()
  })

  it('selecting a role updates the URL hash', () => {
    render(<App />)
    fireEvent.click(screen.getByText('Frontend Developer'))
    expect(window.location.hash).toContain('role=frontend-developer')
  })

  it('hashchange to invalid role returns to role selection', () => {
    window.location.hash = '#role=frontend-developer'
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: 'Frontend Developer' })).toBeInTheDocument()

    act(() => {
      window.location.hash = '#role=bogus'
      window.dispatchEvent(new HashChangeEvent('hashchange'))
    })
    expect(screen.getByRole('list', { name: 'Available roles' })).toBeInTheDocument()
  })
})

describe('App — Skill Assessment Integration', () => {
  beforeEach(() => {
    window.location.hash = ''
  })

  it('restores a valid role from the URL and shows assessment', () => {
    window.location.hash = '#role=frontend-developer'
    render(<App />)
    expect(screen.getByRole('heading', { level: 1, name: 'Frontend Developer' })).toBeInTheDocument()
    expect(screen.getByRole('heading', { level: 2, name: 'Assess your skills' })).toBeInTheDocument()
  })

  it('displays all skills for the selected role in the assessment', () => {
    window.location.hash = '#role=frontend-developer'
    render(<App />)
    // All 10 radiogroups should exist (one per skill)
    const radioGroups = screen.getAllByRole('radiogroup')
    expect(radioGroups).toHaveLength(10)
    expect(screen.getByRole('radiogroup', { name: /HTML Fundamentals/ })).toBeInTheDocument()
    expect(screen.getByRole('radiogroup', { name: /CSS & Layout/ })).toBeInTheDocument()
    expect(screen.getByRole('radiogroup', { name: /JavaScript Fundamentals/ })).toBeInTheDocument()
    expect(screen.getByRole('radiogroup', { name: /Version Control with Git/ })).toBeInTheDocument()
    expect(screen.getByRole('radiogroup', { name: /Responsive Design/ })).toBeInTheDocument()
    expect(screen.getByRole('radiogroup', { name: /TypeScript Basics/ })).toBeInTheDocument()
    expect(screen.getByRole('radiogroup', { name: /React Fundamentals/ })).toBeInTheDocument()
    expect(screen.getByRole('radiogroup', { name: /React State Management/ })).toBeInTheDocument()
    expect(screen.getByRole('radiogroup', { name: /API Consumption/ })).toBeInTheDocument()
    expect(screen.getByRole('radiogroup', { name: /Frontend Testing/ })).toBeInTheDocument()
  })

  it('changing proficiency updates the URL', () => {
    window.location.hash = '#role=frontend-developer'
    render(<App />)

    const htmlGroup = screen.getByRole('radiogroup', { name: /HTML Fundamentals/ })
    const comfortableBtn = within(htmlGroup).getByRole('radio', { name: /Comfortable/i })
    fireEvent.click(comfortableBtn)

    expect(window.location.hash).toContain('html-fundamentals=comfortable')
  })

  it('URL-restored proficiency is reflected in the UI', () => {
    window.location.hash = '#role=frontend-developer&css-layout=familiar&javascript-fundamentals=comfortable'
    render(<App />)

    const cssGroup = screen.getByRole('radiogroup', { name: /CSS & Layout/ })
    expect(within(cssGroup).getByRole('radio', { name: /Familiar/i })).toHaveAttribute('aria-checked', 'true')

    const jsGroup = screen.getByRole('radiogroup', { name: /JavaScript Fundamentals/ })
    expect(within(jsGroup).getByRole('radio', { name: /Comfortable/i })).toHaveAttribute('aria-checked', 'true')
  })

  it('changing roles resets the assessment', () => {
    window.location.hash = '#role=frontend-developer&html-fundamentals=comfortable'
    render(<App />)

    fireEvent.click(screen.getByLabelText('Back to role selection'))
    fireEvent.click(screen.getByText('Frontend Developer'))

    const htmlGroup = screen.getByRole('radiogroup', { name: /HTML Fundamentals/ })
    expect(within(htmlGroup).getByRole('radio', { name: /Not yet/i })).toHaveAttribute('aria-checked', 'true')
    expect(window.location.hash).toBe('#role=frontend-developer')
  })

  it('back button returns to role selection', () => {
    window.location.hash = '#role=frontend-developer'
    render(<App />)
    fireEvent.click(screen.getByLabelText('Back to role selection'))
    expect(screen.getByRole('list', { name: 'Available roles' })).toBeInTheDocument()
  })
})

describe('App — Learning Path Integration', () => {
  beforeEach(() => {
    window.location.hash = ''
  })

  it('shows learning path alongside assessment when role is selected', () => {
    window.location.hash = '#role=frontend-developer'
    render(<App />)
    expect(screen.getByLabelText('Learning path')).toBeInTheDocument()
  })

  it('all-not-yet shows full learning path with all 10 skills', () => {
    window.location.hash = '#role=frontend-developer'
    render(<App />)
    const pathSection = screen.getByLabelText('Learning path')
    expect(within(pathSection).getAllByRole('article').length).toBe(10)
  })

  it('marking a skill Comfortable removes it from the path', () => {
    window.location.hash = '#role=frontend-developer&version-control-git=comfortable'
    render(<App />)
    const pathSection = screen.getByLabelText('Learning path')
    // Git should not appear in the learning path
    expect(within(pathSection).queryByRole('article', { name: /Version Control with Git/ })).not.toBeInTheDocument()
    // Remaining 9 should appear
    expect(within(pathSection).getAllByRole('article').length).toBe(9)
  })

  it('all-comfortable shows completion state', () => {
    window.location.hash = '#role=frontend-developer&html-fundamentals=comfortable&css-layout=comfortable&javascript-fundamentals=comfortable&version-control-git=comfortable&responsive-design=comfortable&typescript-basics=comfortable&react-fundamentals=comfortable&react-state-management=comfortable&api-consumption=comfortable&frontend-testing=comfortable'
    render(<App />)
    expect(screen.getByText("You're all caught up!")).toBeInTheDocument()
  })

  it('Familiar skill appears as Strengthen in the path', () => {
    window.location.hash = '#role=frontend-developer&html-fundamentals=familiar'
    render(<App />)
    const pathSection = screen.getByLabelText('Learning path')
    expect(within(pathSection).getByRole('article', { name: /HTML Fundamentals.*Strengthen/ })).toBeInTheDocument()
  })

  it('Not-yet skill appears as Learn in the path', () => {
    window.location.hash = '#role=frontend-developer'
    render(<App />)
    const pathSection = screen.getByLabelText('Learning path')
    expect(within(pathSection).getByRole('article', { name: /HTML Fundamentals.*Learn/ })).toBeInTheDocument()
  })

  it('proficiency change causes path to recompute', () => {
    window.location.hash = '#role=frontend-developer'
    render(<App />)

    const pathSection = screen.getByLabelText('Learning path')
    expect(within(pathSection).getAllByRole('article').length).toBe(10)

    // Mark html as comfortable
    const htmlGroup = screen.getByRole('radiogroup', { name: /HTML Fundamentals/ })
    fireEvent.click(within(htmlGroup).getByRole('radio', { name: /Comfortable/i }))

    // Now only 9 in path
    expect(within(pathSection).getAllByRole('article').length).toBe(9)
  })

  it('Learn resource shown for Not-yet skills', () => {
    window.location.hash = '#role=frontend-developer'
    render(<App />)
    // HTML is not-yet, learn resource should show
    expect(screen.getByRole('link', { name: /Learn HTML.*web\.dev/i })).toBeInTheDocument()
  })

  it('Strengthen resource shown for Familiar skills', () => {
    window.location.hash = '#role=frontend-developer&html-fundamentals=familiar'
    render(<App />)
    // HTML is familiar, strengthen resource should show
    expect(screen.getByRole('link', { name: /HTML elements reference.*MDN/i })).toBeInTheDocument()
  })

  it('hashchange restores complete application state including path', () => {
    render(<App />)

    act(() => {
      window.location.hash = '#role=frontend-developer&html-fundamentals=comfortable&css-layout=familiar'
      window.dispatchEvent(new HashChangeEvent('hashchange'))
    })

    const pathSection = screen.getByLabelText('Learning path')
    // HTML should not be in path (comfortable)
    expect(within(pathSection).queryByRole('article', { name: /HTML Fundamentals/ })).not.toBeInTheDocument()
    // CSS should be Strengthen
    expect(within(pathSection).getByRole('article', { name: /CSS & Layout.*Strengthen/ })).toBeInTheDocument()
  })
})

describe('App — Specified E2E Scenario', () => {
  beforeEach(() => {
    window.location.hash = ''
  })

  it('JS Familiar + React Not-yet produces correct path behavior', () => {
    window.location.hash = '#role=frontend-developer'
    render(<App />)

    const pathSection = screen.getByLabelText('Learning path')

    // Initially JS and React are both Learn
    expect(within(pathSection).getByRole('article', { name: /JavaScript Fundamentals.*Learn/ })).toBeInTheDocument()
    expect(within(pathSection).getByRole('article', { name: /React Fundamentals.*Learn/ })).toBeInTheDocument()

    // Change JavaScript to Familiar
    const jsGroup = screen.getByRole('radiogroup', { name: /JavaScript Fundamentals/ })
    fireEvent.click(within(jsGroup).getByRole('radio', { name: /Familiar/i }))

    // JavaScript should now be Strengthen
    expect(within(pathSection).getByRole('article', { name: /JavaScript Fundamentals.*Strengthen/ })).toBeInTheDocument()

    // React should still be in the path as Learn (its prereq JS is now satisfied via Familiar)
    expect(within(pathSection).getByRole('article', { name: /React Fundamentals.*Learn/ })).toBeInTheDocument()

    // URL should have changed
    expect(window.location.hash).toContain('javascript-fundamentals=familiar')

    // Verify reopening the same URL reproduces the state
    const currentHash = window.location.hash
    window.location.hash = currentHash
    const { container } = render(<App />)

    const restoredPath = within(container).getByLabelText('Learning path')
    expect(within(restoredPath).getByRole('article', { name: /JavaScript Fundamentals.*Strengthen/ })).toBeInTheDocument()
    expect(within(restoredPath).getByRole('article', { name: /React Fundamentals.*Learn/ })).toBeInTheDocument()
  })
})
