import styles from './Display.module.css'

const LONG_VALUE_LENGTH = 12

type DisplayProps = {
  expression: string
  value: string
  status: 'idle' | 'loading' | 'error'
}

export function Display({ expression, value, status }: DisplayProps) {
  const isLong = status !== 'error' && value.length > LONG_VALUE_LENGTH

  return (
    <section className={styles.screen} data-state={status} aria-label="Display" aria-busy={status === 'loading'}>
      <div className={styles.progress} />
      <div className={styles.expression} data-testid="expression">
        {expression}
      </div>
      <output
        className={isLong ? `${styles.value} ${styles.long}` : styles.value}
        aria-live="polite"
        data-testid="value"
      >
        {value}
      </output>
    </section>
  )
}
