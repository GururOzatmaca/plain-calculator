import { useEffect, useReducer } from 'react'
import { calculate } from '../../api/calculate'
import { errorMessage } from '../../api/errorMessage'
import { keyToAction } from '../../calculator/keys'
import { displayValue, initialState, isLoading, reducer } from '../../calculator/reducer'
import { Display } from '../Display/Display'
import { Keypad } from '../Keypad/Keypad'
import styles from './Calculator.module.css'

export function Calculator() {
  const [state, dispatch] = useReducer(reducer, initialState)
  const { request } = state

  useEffect(() => {
    if (!request) {
      return
    }
    const controller = new AbortController()
    calculate(request, controller.signal)
      .then((value) => dispatch({ type: 'resolved', value }))
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          dispatch({ type: 'rejected', message: errorMessage(error) })
        }
      })
    return () => controller.abort()
  }, [request])

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.ctrlKey || event.metaKey || event.altKey) {
        return
      }
      if (event.key === 'Enter' && event.target instanceof HTMLButtonElement) {
        return
      }
      const action = keyToAction(event.key)
      if (action) {
        event.preventDefault()
        dispatch(action)
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const status = state.error ? 'error' : isLoading(state) ? 'loading' : 'idle'

  return (
    <div className={styles.calculator}>
      <Display expression={state.expression} value={displayValue(state)} status={status} />
      <Keypad onAction={dispatch} />
    </div>
  )
}
