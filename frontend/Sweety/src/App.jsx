import { useCallback, useEffect, useState } from 'react'
import { LoaderCircle } from 'lucide-react'
import AuthForm from './AuthForm'
import { getProfile, savedToken, signOut } from './auth'
import { dashboardPaths } from './routes'
import Dashboard from './Dashboard'
import illustration from './assets/morning-walk.webp'
import './App.css'

function App() {
  const [page, setPage] = useState(() => {
    if (savedToken()) return 'loading'
    return window.location.pathname === '/register' ? 'register' : 'login'
  })
  const [user, setUser] = useState(null)
  const [registeredEmail, setRegisteredEmail] = useState('')
  const [sessionMessage, setSessionMessage] = useState('')

  function showPage(nextPage) {
    window.history.replaceState(null, '', `/${nextPage}`)
    setPage(nextPage)
  }

  function showDashboard(profile) {
    setUser(profile)
    setPage('dashboard')
  }

  const logout = useCallback((expired = false) => {
    signOut()
    setUser(null)
    setRegisteredEmail('')
    setSessionMessage(expired ? 'Your session has expired. Please log in again.' : '')
    showPage('login')
  }, [])

  useEffect(() => {
    const token = savedToken()
    if (!token) return

    let active = true
    getProfile(token).then((profile) => {
      if (active) showDashboard(profile)
    }).catch((error) => {
      if (!active) return
      signOut()
      setSessionMessage(error.status === 401
        ? 'Your session has expired. Please log in again.'
        : 'Could not restore your session. Please log in again.')
      showPage('login')
    })
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (page === 'dashboard') return
    const titles = { login: 'Log in', register: 'Create account', loading: 'Loading' }
    document.title = `${titles[page]} | Sweety`
    if (page === 'loading') return

    function guardSignedOutPage() {
      if (dashboardPaths.includes(window.location.pathname) || window.location.pathname === '/profile') {
        showPage('login')
      }
    }
    guardSignedOutPage()
    window.addEventListener('popstate', guardSignedOutPage)
    return () => window.removeEventListener('popstate', guardSignedOutPage)
  }, [page])

  if (user) return <Dashboard user={user} onLogout={logout} />

  return (
    <main className="auth-layout" data-page={page}>
      <section className="auth-panel" aria-label="Sweety account">
        <div className="wordmark">
          <img src="/sweety.svg" alt="" width="36" height="40" />
          Sweety
        </div>
        <div className="panel-body">
          {page === 'loading' ? (
            <p role="status" className="loading">
              <LoaderCircle size={22} className="spinner" /> Checking your session…
            </p>
          ) : (
            <AuthForm
              key={page}
              isRegister={page === 'register'}
              registeredEmail={registeredEmail}
              sessionMessage={sessionMessage}
              onLogin={showDashboard}
              onRegister={(email) => {
                setRegisteredEmail(email)
                showPage('login')
              }}
            />
          )}
        </div>
      </section>

      <aside className="art-panel" aria-hidden="true">
        <img src={illustration} alt="" fetchPriority="high" />
        <p>Small steps,<br /><em>brighter days.</em></p>
      </aside>
    </main>
  )
}

export default App
