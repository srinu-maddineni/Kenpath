import { formatDate } from './readings'

const weekdays = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export default function ReportCalendar({ points, start, onOpenDay }) {
  const month = formatDate(start, { month: 'long', year: 'numeric' })
  const first = new Date(`${start}T12:00:00`)
  const offset = first.getDay()
  const last = new Date(first)
  last.setMonth(first.getMonth() + 1, 0)
  const daysLogged = points.filter(point => point.count).length

  return (
    <section className="panel calendar" aria-label="Daily report calendar">
      <div className="panel-heading">
        <h2>{month}</h2>
        <span>{daysLogged} {daysLogged === 1 ? 'day' : 'days'} logged</span>
      </div>
      <div className="calendar-grid">
        {weekdays.map(name => <span key={name} aria-hidden="true">{name}</span>)}
        {points.map(({ date, label, description, value, count }, index) => (
          <button key={date} className={count ? 'logged' : undefined}
            style={index === 0 ? { gridColumnStart: offset + 1 } : undefined}
            aria-label={`Open ${description}, ${count ? `average ${value} mg/dL` : 'no readings'}`}
            onClick={() => onOpenDay(date)}>
            {label}
            {count > 0 && <strong>{value}</strong>}
          </button>
        ))}
        {Array.from({ length: last.getDate() - points.length }, (_, i) => (
          <span className="outside-period" key={i} aria-hidden="true">{points.length + i + 1}</span>
        ))}
      </div>
      <p>Daily averages in mg/dL. Select a day to see its readings.</p>
    </section>
  )
}
