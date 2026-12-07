import { act, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { ThemeToggle } from './ThemeToggle'

afterEach(() => {
  localStorage.clear()
  delete document.documentElement.dataset.theme
  Reflect.deleteProperty(document, 'startViewTransition')
})

describe('ThemeToggle', () => {
  it('defaults to the dark theme', () => {
    render(<ThemeToggle />)

    expect(document.documentElement.dataset.theme).toBe('dark')
    expect(screen.getByRole('button', { name: 'Switch to light theme' })).toBeInTheDocument()
  })

  it('switches theme and remembers the choice', async () => {
    render(<ThemeToggle />)

    await userEvent.setup().click(screen.getByRole('button', { name: 'Switch to light theme' }))

    expect(document.documentElement.dataset.theme).toBe('light')
    expect(localStorage.getItem('theme')).toBe('light')
    expect(screen.getByRole('button', { name: 'Switch to dark theme' })).toBeInTheDocument()
  })

  it('ignores extra clicks while a view transition is running', async () => {
    let update: (() => void) | undefined
    let finish: (() => void) | undefined
    const startViewTransition = vi.fn((callback: () => void) => {
      update = callback
      return { finished: new Promise<void>((resolve) => (finish = resolve)) }
    })
    Object.defineProperty(document, 'startViewTransition', { value: startViewTransition, configurable: true })
    render(<ThemeToggle />)
    const user = userEvent.setup()
    const button = screen.getByRole('button', { name: 'Switch to light theme' })

    await user.click(button)
    await user.click(button)

    expect(startViewTransition).toHaveBeenCalledOnce()
    expect(document.documentElement).toHaveClass('theme-switching')

    act(() => update?.())
    await act(async () => finish?.())

    expect(document.documentElement.dataset.theme).toBe('light')
    expect(document.documentElement).not.toHaveClass('theme-switching')
  })

  it('restores the stored theme on load', () => {
    localStorage.setItem('theme', 'light')

    render(<ThemeToggle />)

    expect(document.documentElement.dataset.theme).toBe('light')
  })
})
