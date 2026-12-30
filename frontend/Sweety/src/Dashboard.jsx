import { useEffect, useRef, useState } from 'react'
import {
  Activity, CalendarDays, ChartNoAxesCombined, ChevronDown, ChevronLeft, ChevronRight,
  CircleAlert, CircleCheck, ClipboardList, History, LayoutGrid, LoaderCircle, LogOut,
  Plus, TrendingDown, TrendingUp,
} from 'lucide-react'
import { dateKey, formatDate, loadView, shiftDate } from './readings'
import { readRoute, routePath } from './routes'
import GlucoseChart from './GlucoseChart'
import ReportCalendar from './ReportCalendar'
import ReadingList from './ReadingList'
import ReadingDialog from './ReadingDialog'
import './Dashboard.css'

function Header({ user, view, onNavigate, onLogout }) {
  const profile = useRef(null)
  const initials = user.name.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join('')

  useEffect(() => {
    function dismiss(event) {
      if (!profile.current.contains(event.target)) profile.current.open = false
    }
    document.addEventListener('pointerdown', dismiss)
    document.addEventListener('focusin', dismiss)
    return () => {
      document.removeEventListener('pointerdown', dismiss)
      document.removeEventListener('focusin', dismiss)
    }
  }, [])

  const tabs = [
    ['daily', LayoutGrid, 'Dashboard'],
    ['history', History, 'History'],
    ['month-to-date', ChartNoAxesCombined, 'Reports'],
  ]

  return (
    <header className="dash-header">
      <div className="dash-width header-inner">
        <div className="brand"><img src="/sweety.svg" alt="" width="32" height="36" />Sweety</div>
        <nav aria-label="Main">
          {tabs.map(([key, Icon, label]) => (
            <button key={key} aria-current={key === (view === 'monthly' ? 'month-to-date' : view) ? 'page' : undefined}
              onClick={() => onNavigate(key)}>
              <Icon size={18} />{label}
            </button>
          ))}
        </nav>
        <details className="profile-menu" ref={profile}
          onKeyDown={event => { if (event.key === 'Escape') profile.current.open = false }}>
          <summary aria-label="Account menu">
            <span className="avatar">{initials}</span>
            <span className="profile-name">{user.name}</span>
            <ChevronDown size={17} />
          </summary>
          <div className="profile-panel">
            <strong>{user.name}</strong>
            <p>{user.email}</p>
            <button onClick={() => onLogout()}><LogOut size={17} />Log out</button>
          </div>
        </details>
      </div>
    </header>
  )
}

function DatePicker({ date, onChange }) {
  const today = dateKey()
  return (
    <div className="date-picker">
      <button aria-label="Previous day" disabled={date === '0001-01-01'}
        onClick={() => onChange(shiftDate(date, -1))}><ChevronLeft size={18} /></button>
      <label>
        <CalendarDays size={18} />
        <span>{date === today && <span className="date-today">Today, </span>}{formatDate(date)}</span>
        <input aria-label="Select date" type="date" value={date} min="0001-01-01" max={today}
          onChange={({ target }) => {
            if (target.value && target.validity.valid) onChange(target.value)
          }} />
      </label>
      <button aria-label="Next day" disabled={date >= today}
        onClick={() => onChange(shiftDate(date, 1))}><ChevronRight size={18} /></button>
    </div>
  )
}

function Summary({ summary, daily }) {
  const stats = [
    ['average', 'Average', Activity, summary.average?.toFixed(1)],
    ['high', 'Highest', TrendingUp, summary.highest],
    ['low', 'Lowest', TrendingDown, summary.lowest],
    ['count', 'Readings', ClipboardList, summary.total_readings],
  ]
  return (
    <dl className="stats" aria-label="Glucose summary">
      {stats.map(([key, label, Icon, value]) => (
        <div key={key} className={`stat ${key}`}>
          <dt><span><Icon size={19} /></span>{label}</dt>
          <dd>
            {value ?? '—'}
            {key !== 'count' ? <small>mg/dL</small> : daily && <small>/ 4</small>}
          </dd>
          {key === 'count' && daily && (
            <div className="slot-meter" aria-hidden="true">
              {[1, 2, 3, 4].map(slot => <i key={slot} className={slot <= value ? 'filled' : ''} />)}
            </div>
          )}
        </div>
      ))}
    </dl>
  )
}

export default function Dashboard({ user, onLogout }) {
  const [route, setRoute] = useState(() => readRoute(window.location))
  const { view, date } = route
  const [revision, setRevision] = useState(0)
  const [result, setResult] = useState(null)
  const [dialog, setDialog] = useState(null)
  const [message, setMessage] = useState('')
  const daily = view === 'daily'
  const history = view === 'history'
  // History filters use the full list already returned by the API.
  const reportDate = history ? null : date
  const key = `${view}/${reportDate}/${revision}`
  const current = result?.key === key ? result : null
  const data = current?.data

  useEffect(() => {
    function restoreRoute() {
      const next = readRoute(window.location)
      window.history.replaceState(null, '', routePath(next))
      setRoute(next)
      setDialog(null)
    }
    restoreRoute()
    window.addEventListener('popstate', restoreRoute)
    return () => window.removeEventListener('popstate', restoreRoute)
  }, [])

  useEffect(() => {
    const title = daily ? 'Dashboard' : history ? 'History' : 'Reports'
    document.title = `${title} | Sweety`
  }, [daily, history])

  useEffect(() => {
    let active = true
    loadView(view, reportDate).then(data => {
      if (active) setResult({ key, data })
    }).catch(error => {
      if (!active) return
      if (error.status === 401) onLogout(true)
      else setResult({ key, error: error.message })
    })
    return () => { active = false }
  }, [reportDate, view, key, onLogout])

  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => setMessage(''), 3000)
    return () => clearTimeout(timer)
  }, [message])

  function navigate(next, replace = false) {
    const path = routePath(next)
    if (path === window.location.pathname + window.location.search) return
    if (replace) window.history.replaceState(null, '', path)
    else window.history.pushState(null, '', path)
    setRoute(next)
    if (next.view !== view) window.scrollTo(0, 0)
  }

  function changeView(next) {
    if (next === view) return
    navigate(next === 'history'
      ? { view: next, slot: '', date: '', page: 1 }
      : { view: next, date: date || dateKey() })
  }

  function openDay(day) {
    navigate({ view: 'daily', date: day })
  }

  function finish(action, savedDate) {
    setDialog(null)
    if (action === 'add' || (action === 'edit' && daily)) openDay(savedDate)
    setRevision(value => value + 1)
    setMessage({ add: 'Reading added', edit: 'Reading updated', delete: 'Reading deleted' }[action])
  }

  const firstName = user.name.trim().split(/\s+/)[0]
  const heading = daily ? `Welcome back, ${firstName}` : history ? 'Reading history' : 'Glucose reports'
  const subtitle = history ? 'View and manage your past readings.'
    : daily ? 'Your blood glucose overview for today.' : 'Review your readings by calendar month.'

  return (
    <div className="dashboard">
      <Header user={user} view={view} onNavigate={changeView} onLogout={onLogout} />
      <main className="dash-width">
        <div className="dash-heading">
          <div>
            <h1>{heading}</h1>
            {daily && date !== dateKey() ? (
              <p>Readings for {formatDate(date)}.
                <button className="text-action" onClick={() => openDay(dateKey())}>Back to today</button>
              </p>
            ) : <p>{subtitle}</p>}
          </div>
          <div className="dash-tools">
            {!history && <DatePicker date={date} onChange={day => navigate({ view, date: day }, true)} />}
            <button className="button primary add-reading" onClick={() => setDialog({
              action: 'add', reading: { reading_date: (daily || history) && date ? date : dateKey() },
            })}>
              <Plus size={20} />Add reading
            </button>
          </div>
        </div>
        {!daily && !history && (
          <div className="report-period">
            <div className="period-switch" role="group" aria-label="Report period">
              <button aria-pressed={view === 'month-to-date'} onClick={() => changeView('month-to-date')}>Month to date</button>
              <button aria-pressed={view === 'monthly'} onClick={() => changeView('monthly')}>Previous month</button>
            </div>
            {data && <p>{formatDate(data.start)} – {formatDate(data.end)}</p>}
          </div>
        )}
        {!current ? (
          <p className="loading dash-status" role="status"><LoaderCircle className="spinner" size={20} />Loading readings…</p>
        ) : current.error ? (
          <div className="dash-status" role="alert">
            <CircleAlert size={20} />{current.error}
            <button className="text-action" onClick={() => setRevision(value => value + 1)}>Try again</button>
          </div>
        ) : (
          <>
            {!history && <Summary summary={data.summary} daily={daily} />}
            <div className={history ? '' : 'dashboard-panels'}>
              {!history && <GlucoseChart points={data.points} daily={daily} onOpenDay={openDay} />}
              {daily || history ? (
                <ReadingList daily={daily} readings={data.readings} onAction={setDialog}
                  filters={route} onFilter={changes => navigate({ ...route, ...changes }, true)}
                  onHistory={() => changeView('history')} onOpenDay={openDay} />
              ) : (
                <ReportCalendar points={data.points} start={data.start} onOpenDay={openDay} />
              )}
            </div>
          </>
        )}
      </main>
      {dialog && (
        <ReadingDialog {...dialog} readings={data?.readings} dailyDate={daily ? date : null}
          onDone={finish} onClose={() => setDialog(null)} onLogout={onLogout} />
      )}
      {message && <div className="toast" role="status"><CircleCheck size={18} />{message}</div>}
    </div>
  )
}
