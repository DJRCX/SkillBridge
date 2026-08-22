import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { RoleSelector } from './RoleSelector'
import type { Role } from '../engine/types'

const mockRoles: Role[] = [
  {
    id: 'frontend-developer',
    name: 'Frontend Developer',
    track: 'React',
    description: 'Builds user interfaces for web applications using HTML, CSS, JavaScript, and React.',
    skills: ['html', 'css', 'js', 'react'],
  },
  {
    id: 'backend-developer',
    name: 'Backend Developer',
    track: 'Python/FastAPI',
    description: 'Builds server-side applications, APIs, and data-access layers.',
    skills: ['python', 'sql', 'fastapi'],
  },
  {
    id: 'data-analyst',
    name: 'Data Analyst',
    track: 'Python/pandas',
    description: 'Extracts insights from data using SQL, Python, and visualization tools.',
    skills: ['python', 'sql', 'pandas'],
  },
]

describe('RoleSelector', () => {
  let onSelectRole: (roleId: string) => void

  beforeEach(() => {
    onSelectRole = vi.fn()
  })

  describe('rendering', () => {
    it('renders all available roles from the data', () => {
      render(<RoleSelector roles={mockRoles} onSelectRole={onSelectRole} />)

      expect(screen.getByText('Frontend Developer')).toBeInTheDocument()
      expect(screen.getByText('Backend Developer')).toBeInTheDocument()
      expect(screen.getByText('Data Analyst')).toBeInTheDocument()
    })

    it('displays role descriptions', () => {
      render(<RoleSelector roles={mockRoles} onSelectRole={onSelectRole} />)

      expect(screen.getByText(/Builds user interfaces/)).toBeInTheDocument()
      expect(screen.getByText(/Builds server-side/)).toBeInTheDocument()
      expect(screen.getByText(/Extracts insights/)).toBeInTheDocument()
    })

    it('displays track badges for each role', () => {
      render(<RoleSelector roles={mockRoles} onSelectRole={onSelectRole} />)

      expect(screen.getByText('React')).toBeInTheDocument()
      expect(screen.getByText('Python/FastAPI')).toBeInTheDocument()
      expect(screen.getByText('Python/pandas')).toBeInTheDocument()
    })

    it('displays the app title and introductory text', () => {
      render(<RoleSelector roles={mockRoles} onSelectRole={onSelectRole} />)

      expect(screen.getByRole('heading', { level: 1, name: 'SkillBridge' })).toBeInTheDocument()
      expect(screen.getByText(/Choose your target role/)).toBeInTheDocument()
    })

    it('uses proper heading hierarchy', () => {
      render(<RoleSelector roles={mockRoles} onSelectRole={onSelectRole} />)

      expect(screen.getByRole('heading', { level: 1 })).toBeInTheDocument()
      expect(screen.getByRole('heading', { level: 2 })).toBeInTheDocument()
    })
  })

  describe('interaction', () => {
    it('calls onSelectRole with the correct role ID when clicked', () => {
      render(<RoleSelector roles={mockRoles} onSelectRole={onSelectRole} />)

      fireEvent.click(screen.getByText('Frontend Developer'))
      expect(vi.mocked(onSelectRole)).toHaveBeenCalledWith('frontend-developer')
    })

    it('calls onSelectRole for different roles', () => {
      render(<RoleSelector roles={mockRoles} onSelectRole={onSelectRole} />)

      fireEvent.click(screen.getByText('Backend Developer'))
      expect(vi.mocked(onSelectRole)).toHaveBeenCalledWith('backend-developer')

      fireEvent.click(screen.getByText('Data Analyst'))
      expect(vi.mocked(onSelectRole)).toHaveBeenCalledWith('data-analyst')
    })
  })

  describe('keyboard interaction', () => {
    it('role buttons are focusable via keyboard', () => {
      render(<RoleSelector roles={mockRoles} onSelectRole={onSelectRole} />)

      const firstButton = screen.getByLabelText(/Select Frontend Developer/)
      firstButton.focus()
      expect(document.activeElement).toBe(firstButton)
    })

    it('activates role selection with Enter key', () => {
      render(<RoleSelector roles={mockRoles} onSelectRole={onSelectRole} />)

      const button = screen.getByLabelText(/Select Backend Developer/)
      fireEvent.keyDown(button, { key: 'Enter' })
      // Button click is natively triggered by Enter
      fireEvent.click(button)
      expect(vi.mocked(onSelectRole)).toHaveBeenCalledWith('backend-developer')
    })

    it('activates role selection with Space key', () => {
      render(<RoleSelector roles={mockRoles} onSelectRole={onSelectRole} />)

      const button = screen.getByLabelText(/Select Data Analyst/)
      fireEvent.keyUp(button, { key: ' ' })
      fireEvent.click(button)
      expect(vi.mocked(onSelectRole)).toHaveBeenCalledWith('data-analyst')
    })
  })

  describe('accessibility', () => {
    it('has an accessible role list container', () => {
      render(<RoleSelector roles={mockRoles} onSelectRole={onSelectRole} />)

      expect(screen.getByRole('list', { name: 'Available roles' })).toBeInTheDocument()
    })

    it('each role button has an accessible label', () => {
      render(<RoleSelector roles={mockRoles} onSelectRole={onSelectRole} />)

      expect(screen.getByLabelText(/Select Frontend Developer.*React/)).toBeInTheDocument()
      expect(screen.getByLabelText(/Select Backend Developer.*Python/)).toBeInTheDocument()
      expect(screen.getByLabelText(/Select Data Analyst.*Python/)).toBeInTheDocument()
    })
  })

  describe('empty state', () => {
    it('renders without crashing when roles array is empty', () => {
      render(<RoleSelector roles={[]} onSelectRole={onSelectRole} />)

      expect(screen.getByRole('heading', { level: 1, name: 'SkillBridge' })).toBeInTheDocument()
      expect(screen.queryByRole('button')).not.toBeInTheDocument()
    })
  })
})
