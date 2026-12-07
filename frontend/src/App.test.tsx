import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it } from 'vitest'
import App from './App'

afterEach(() => {
  localStorage.clear()
  delete document.documentElement.dataset.theme
})

describe('App', () => {
  it('renders the title, theme toggle and calculator', () => {
    render(<App />)

    expect(screen.getByRole('heading', { name: 'Calculator' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Switch to light theme' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Equals' })).toBeInTheDocument()
  })

  it('switches theme with Enter when the toggle has keyboard focus', async () => {
    render(<App />)
    const user = userEvent.setup()

    screen.getByRole('button', { name: 'Switch to light theme' }).focus()
    await user.keyboard('{Enter}')

    expect(document.documentElement.dataset.theme).toBe('light')
  })
})
