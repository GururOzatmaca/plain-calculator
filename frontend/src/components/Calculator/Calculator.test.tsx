import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { Calculator } from './Calculator'

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

function mockBackend(respond: (body: unknown) => Response) {
  const fetchMock = vi.fn(async (_url: string, init: RequestInit) => respond(JSON.parse(String(init.body))))
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

async function click(...names: string[]) {
  const user = userEvent.setup()
  for (const name of names) {
    await user.click(screen.getByRole('button', { name }))
  }
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('Calculator', () => {
  it('calculates with the backend when keys are clicked', async () => {
    const fetchMock = mockBackend(() => jsonResponse(200, { result: 5 }))
    render(<Calculator />)

    await click('2', 'Add', '3', 'Equals')

    await waitFor(() => expect(screen.getByTestId('value')).toHaveTextContent('5'))
    expect(screen.getByTestId('expression')).toHaveTextContent('2 + 3 =')
    expect(fetchMock).toHaveBeenCalledOnce()
  })

  it('accepts keyboard input including a leading minus', async () => {
    const fetchMock = mockBackend(() => jsonResponse(200, { result: -30 }))
    render(<Calculator />)

    await userEvent.setup().keyboard('-5*6{Enter}')

    await waitFor(() => expect(screen.getByTestId('value')).toHaveTextContent('−30'))
    expect(JSON.parse(String(fetchMock.mock.calls[0][1].body))).toEqual({
      operation: 'multiply',
      operands: [-5, 6],
    })
  })

  it('shows a friendly message when the backend rejects the calculation', async () => {
    mockBackend(() => jsonResponse(422, { error: { code: 'DIVISION_BY_ZERO', message: 'division by zero' } }))
    render(<Calculator />)

    await click('1', 'Divide', '0', 'Equals')

    await waitFor(() => expect(screen.getByTestId('value')).toHaveTextContent('Cannot divide by zero'))
    expect(screen.getByTestId('expression')).toHaveTextContent('1 ÷ 0 =')
  })

  it('ignores input while waiting, keeps focus on the pressed key, and clear cancels the request', async () => {
    let signal: AbortSignal | undefined
    vi.stubGlobal(
      'fetch',
      vi.fn((_url: string, init: RequestInit) => {
        signal = init.signal ?? undefined
        return new Promise<Response>(() => {})
      }),
    )
    render(<Calculator />)

    await click('2', 'Add', '3', 'Equals')

    expect(screen.getByRole('button', { name: 'Equals' })).toHaveFocus()
    expect(screen.getByTestId('value')).toHaveTextContent('3')

    await click('7')
    expect(screen.getByTestId('value')).toHaveTextContent('3')

    await click('Clear')

    expect(signal?.aborted).toBe(true)
    expect(screen.getByTestId('value')).toHaveTextContent('0')
  })

  it('lets Enter press the focused button instead of triggering equals', async () => {
    const fetchMock = mockBackend(() => jsonResponse(200, { result: 0 }))
    render(<Calculator />)
    const user = userEvent.setup()

    await user.click(screen.getByRole('button', { name: '7' }))
    await user.keyboard('{Enter}')

    expect(screen.getByTestId('value')).toHaveTextContent('77')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  it('ignores keyboard shortcuts that use modifier keys', async () => {
    mockBackend(() => jsonResponse(200, { result: 0 }))
    render(<Calculator />)

    await userEvent.setup().keyboard('{Control>}7{/Control}')

    expect(screen.getByTestId('value')).toHaveTextContent('0')
  })
})
