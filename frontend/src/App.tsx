import styles from './App.module.css'
import { Calculator } from './components/Calculator/Calculator'
import { ThemeToggle } from './components/ThemeToggle/ThemeToggle'

export default function App() {
  return (
    <main className={styles.app}>
      <header className={styles.topbar}>
        <h1 className={styles.title}>Calculator</h1>
        <ThemeToggle />
      </header>
      <Calculator />
    </main>
  )
}
