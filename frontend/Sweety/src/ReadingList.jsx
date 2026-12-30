import {
  ArrowRight, ChevronLeft, ChevronRight, Coffee, MoonStar, Pencil, Plus, Sun, Sunrise, Trash2,
} from 'lucide-react'
import { dateKey, formatDate, slots } from './readings'

const slotIcons = [Sunrise, Coffee, Sun, MoonStar]
const pageSize = 10

function ReadingRow({ daily, reading, onAction, onOpenDay }) {
  const { reading_date, slot, value, id } = reading
  const index = slots.indexOf(slot)
  const Icon = slotIcons[index]
  const day = formatDate(reading_date)

  return (
    <li className="reading-row">
      <span className={`slot-icon slot-${index}`}><Icon size={21} /></span>
      <div className="slot-name">
        {slot}{index === 0 && <small>Fasting</small>}
      </div>
      {!daily && <button className="history-day" onClick={() => onOpenDay(reading_date)}>{day}</button>}
      {id ? (
        <>
          <span className="reading-value">{value} <small>mg/dL</small></span>
          <div className="row-actions">
            <button aria-label={`Edit ${slot} on ${day}`} title="Edit reading"
              onClick={() => onAction({ action: 'edit', reading })}><Pencil size={16} /></button>
            <button aria-label={`Delete ${slot} on ${day}`} title="Delete reading"
              onClick={() => onAction({ action: 'delete', reading })}><Trash2 size={17} /></button>
          </div>
        </>
      ) : (
        <button className="text-action add-slot" aria-label={`Add ${slot} reading`}
          onClick={() => onAction({ action: 'add', reading })}><Plus size={16} />Add</button>
      )}
    </li>
  )
}

export default function ReadingList({ daily, readings, filters, onFilter, onAction, onHistory, onOpenDay }) {
  const { slot, date: day, page = 1 } = filters
  const filtered = daily ? readings : readings.filter(reading =>
    (!slot || reading.slot === slot) && (!day || reading.reading_date === day))
  const pages = Math.ceil(filtered.length / pageSize)
  const current = Math.min(page, pages || 1)
  const start = (current - 1) * pageSize

  return (
    <section className={`panel reading-list ${daily ? 'day-list' : 'history-list'}`}>
      <div className="panel-heading">
        <h2>{daily ? 'Daily readings' : 'All readings'}</h2>
        {daily ? (
          <button className="text-action" onClick={onHistory}>View history<ArrowRight size={16} /></button>
        ) : (
          <div className="filters">
            <select aria-label="Filter by slot" value={slot}
              onChange={event => onFilter({ slot: event.target.value, page: 1 })}>
              <option value="">All slots</option>
              {slots.map(name => <option key={name}>{name}</option>)}
            </select>
            <input aria-label="Filter by date" type="date" max={dateKey()} value={day}
              onChange={({ target }) => {
                if (target.validity.valid) onFilter({ date: target.value, page: 1 })
              }} />
            {(slot || day) && (
              <button className="text-action" onClick={() => onFilter({ date: '', slot: '', page: 1 })}>Clear</button>
            )}
          </div>
        )}
      </div>
      {!filtered.length && (
        <p className="empty-list">{slot || day ? 'No readings match these filters.' : 'Add your first reading to see it here.'}</p>
      )}
      <ul>
        {filtered.slice(start, start + pageSize).map(reading => (
          <ReadingRow key={reading.id ?? reading.slot} daily={daily} reading={reading}
            onAction={onAction} onOpenDay={onOpenDay} />
        ))}
      </ul>
      {pages > 1 && (
        <div className="pagination">
          <span>{start + 1}–{Math.min(start + pageSize, filtered.length)} of {filtered.length} readings</span>
          <button aria-label="Previous page" disabled={current === 1} onClick={() => onFilter({ page: current - 1 })}>
            <ChevronLeft size={18} />
          </button>
          <button aria-label="Next page" disabled={current === pages} onClick={() => onFilter({ page: current + 1 })}>
            <ChevronRight size={18} />
          </button>
        </div>
      )}
    </section>
  )
}
