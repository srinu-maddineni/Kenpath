import { useEffect, useState } from 'react'
import { CircleCheck, LoaderCircle, LogOut } from 'lucide-react'
import AuthForm from './AuthForm'
import { getProfile, savedToken, signOut } from './auth'
import illustration from './assets/morning-walk.webp'
import './App.css'

function Profile({ user, onLogout }) {
  return (
    <section className="account" aria-labelledby="page-title">
      <CircleCheck className="account-check" size={46} />
      <h1 id="page-title">You’re logged in</h1>
      <p className="subtitle">Welcome to Sweety, {user.name}.</p>
      <dl>
        <dt>Email address</dt>
        <dd>{user.email}</dd>
      </dl>
      <button type="button" className="button secondary" onClick={onLogout}>
        <LogOut size={19} /> Log out
      </button>
    </section>
  )
}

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

  function showProfile(profile) {
    setUser(profile)
    showPage('profile')
  }

  function logout() {
    signOut()
    setUser(null)
    setRegisteredEmail('')
    setSessionMessage('')
    showPage('login')
  }

  useEffect(() => {
    const token = savedToken()
    if (!token) {
      if (window.location.pathname === '/profile') {
        window.history.replaceState(null, '', '/login')
      }
      return
    }

    let active = true
    getProfile(token).then((profile) => {
      if (active) showProfile(profile)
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
    const titles = { login: 'Log in', register: 'Create account', profile: 'My account', loading: 'Loading' }
    document.title = `${titles[page]} | Sweety`
  }, [page])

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
          ) : user ? (
            <Profile user={user} onLogout={logout} />
          ) : (
            <AuthForm
              key={page}
              isRegister={page === 'register'}
              registeredEmail={registeredEmail}
              sessionMessage={sessionMessage}
              onLogin={showProfile}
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
