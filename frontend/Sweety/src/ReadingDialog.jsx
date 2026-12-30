import { useEffect, useRef, useState } from 'react'
import { Check, CircleAlert, LoaderCircle, X } from 'lucide-react'
import { dateKey, deleteReading, formatDate, isValidDay, loadView, saveReading, slots } from './readings'

export default function ReadingDialog({ action, reading, readings, dailyDate, onDone, onClose, onLogout }) {
  const dialog = useRef(null)
  const [day, setDay] = useState(reading.reading_date)
  const [choice, setChoice] = useState(reading.slot)
  const [value, setValue] = useState(reading.value ?? '')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [otherDay, setOtherDay] = useState(null)
  const [refresh, setRefresh] = useState(0)
  const deleting = action === 'delete'
  const title = { add: 'Add reading', edit: 'Edit reading', delete: 'Delete reading?' }[action]
  const validDay = isValidDay(day)
  const needsDay = !deleting && validDay && (refresh > 0 || !readings || (dailyDate !== null && dailyDate !== day))
  const checking = needsDay && otherDay?.date !== day
  const lookupError = needsDay && !checking && otherDay?.error
  const slotsDisabled = !validDay || checking || Boolean(lookupError)
  const rows = needsDay ? otherDay?.readings : readings
  const occupied = (rows ?? [])
    .filter(row => row.reading_date === day && row.id && row.id !== reading.id)
    .map(row => row.slot)
  const available = slots.filter(slot => !occupied.includes(slot))
  const preferred = choice ?? available[0]
  const slot = !slotsDisabled && available.includes(preferred) ? preferred : undefined

  function refreshSlots() {
    setOtherDay(null)
    setRefresh(attempt => attempt + 1)
  }

  useEffect(() => {
    if (!needsDay) return
    let active = true
    loadView('daily', day).then(data => {
      if (active) setOtherDay({ date: day, readings: data.readings })
    }).catch(err => {
      if (!active) return
      if (err.status === 401) onLogout(true)
      else setOtherDay({ date: day, error: err.message })
    })
    return () => { active = false }
  }, [day, needsDay, refresh, onLogout])

  useEffect(() => {
    const element = dialog.current
    element.showModal()
    return () => element.close()
  }, [])

  async function submit(event) {
    event.preventDefault()
    if (busy || slotsDisabled) return
    if (!deleting) {
      if (!slot) {
        setError('Choose an available slot or another date.')
        return
      }
      if (!/^\d+$/.test(value) || Number(value) < 40 || Number(value) > 600) {
        setError('Enter a whole number from 40 to 600 mg/dL.')
        return
      }
    }
    setBusy(true)
    setError('')
    try {
      if (deleting) await deleteReading(reading.id)
      else await saveReading(reading.id, { reading_date: day, slot, value: Number(value) })
      onDone(action, day)
    } catch (err) {
      if (err.status === 401) onLogout(true)
      else {
        if (err.status === 409) {
          // Another entry may have taken the default slot while the form was open.
          setChoice(slot)
          refreshSlots()
        }
        setError(err.message)
      }
      setBusy(false)
    }
  }

  return (
    <dialog className="reading-dialog" ref={dialog} aria-labelledby="dialog-title"
      onCancel={event => { event.preventDefault(); if (!busy) onClose() }}>
      <div className="panel-heading">
        <h2 id="dialog-title">{title}</h2>
        <button className="close-dialog" type="button" disabled={busy} aria-label="Close" onClick={onClose}>
          <X size={21} />
        </button>
      </div>
      <form noValidate onSubmit={submit} onChange={() => setError('')}>
        {deleting ? (
          <p>Remove the {reading.slot.toLowerCase()} reading of <strong>{value} mg/dL</strong> for {formatDate(day)}? This cannot be undone.</p>
        ) : (
          <fieldset disabled={busy}>
            <div className="field">
              <label htmlFor="reading-date">Date</label>
              <div className={validDay ? 'control' : 'control invalid'}>
                <input id="reading-date" name="reading_date" type="date" min="0001-01-01" max={dateKey()}
                  required value={day} aria-invalid={!validDay} onChange={event => setDay(event.target.value)} />
              </div>
              {!validDay && <p className="field-error" role="alert">Choose a valid date no later than today.</p>}
            </div>
            <fieldset className="slot-choices" disabled={slotsDisabled}>
              <legend>Time slot</legend>
              {slots.map(name => (
                <label key={name}>
                  <input type="radio" name="slot" value={name} checked={slot === name}
                    disabled={occupied.includes(name)} onChange={() => setChoice(name)} />
                  {name}
                  {occupied.includes(name) && <Check size={15} aria-label="Already logged" />}
                </label>
              ))}
            </fieldset>
            {checking ? <p className="full-day" role="status">Checking available slots…</p>
              : lookupError ? <p className="full-day" role="alert">{lookupError}{' '}
                <button className="text-action" type="button" onClick={refreshSlots}>Try again</button>
              </p>
              : !validDay ? null
              : !available.length ? <p className="full-day">All four slots are filled. Choose another date or edit a reading.</p>
              : !slot && <p className="full-day">This slot is already filled. Choose an available slot.</p>}
            <div className="field">
              <label htmlFor="reading-value">Blood glucose</label>
              <div className="control">
                <input id="reading-value" inputMode="numeric" required placeholder="40–600" value={value}
                  disabled={!slot} onChange={event => setValue(event.target.value)} />
                <span>mg/dL</span>
              </div>
            </div>
          </fieldset>
        )}
        {error && <p className="notice alert" role="alert"><CircleAlert size={18} />{error}</p>}
        <div className="dialog-actions">
          <button className="button secondary" type="button" onClick={onClose} disabled={busy}>Cancel</button>
          <button className={`button ${deleting ? 'danger' : 'primary'}`} disabled={busy || (!deleting && !slot)}>
            {busy && <LoaderCircle size={17} className="spinner" />}
            {deleting ? 'Delete reading' : action === 'edit' ? 'Save changes' : 'Save reading'}
          </button>
        </div>
      </form>
    </dialog>
  )
}
