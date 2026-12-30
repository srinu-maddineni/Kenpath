import { request } from './api.js'
import { savedToken } from './auth.js'

export const slots = ['Morning', 'After breakfast', 'After lunch', 'After dinner']

// Readings belong to a calendar day in the user's local time.
export function dateKey(date = new Date()) {
  const pad = number => String(number).padStart(2, '0')
  return [String(date.getFullYear()).padStart(4, '0'), pad(date.getMonth() + 1), pad(date.getDate())].join('-')
}

export function shiftDate(day, offset) {
  const date = new Date(`${day}T12:00:00`)
  date.setDate(date.getDate() + offset)
  return dateKey(date)
}

export function isValidDay(day, today = dateKey()) {
  return /^\d{4}-\d{2}-\d{2}$/.test(day) && day >= '0001-01-01' && day <= today && shiftDate(day, 0) === day
}

export function formatDate(day, options = { month: 'short', day: 'numeric', year: 'numeric' }) {
  return new Date(`${day}T12:00:00`).toLocaleDateString('en-US', options)
}

function monthlyPoints(readings, start, end) {
  const totals = new Map()
  for (const { reading_date, value } of readings) {
    if (reading_date < start || reading_date > end) continue
    const day = totals.get(reading_date) || { sum: 0, count: 0 }
    day.sum += value
    day.count++
    totals.set(reading_date, day)
  }

  const points = []
  for (let date = start; date <= end; date = shiftDate(date, 1)) {
    const day = totals.get(date)
    points.push({
      date,
      label: String(Number(date.slice(-2))),
      description: formatDate(date),
      count: day?.count ?? 0,
      value: day ? (day.sum / day.count).toFixed(1) : null,
    })
  }
  return points
}

export async function loadView(view, date) {
  const options = { token: savedToken() }
  if (view === 'history') return request('readings', options)

  const report = request(`reports/${view}?date=${date}`, options)
  if (view === 'daily') {
    const { summary, readings } = await report
    const rows = slots.map(slot => ({
      reading_date: date, slot, ...readings.find(reading => reading.slot === slot),
    }))
    return { summary, readings: rows, points: rows.map(({ slot, value }) => ({ label: slot, value })) }
  }

  // The monthly APIs return only the overall statistics. Group entries for the chart and calendar.
  const [{ summary }, { readings }] = await Promise.all([report, request('readings', options)])
  const monthStart = date.slice(0, 8) + '01'
  const end = view === 'monthly' ? shiftDate(monthStart, -1) : date
  const start = end.slice(0, 8) + '01'
  return { summary, readings, start, end, points: monthlyPoints(readings, start, end) }
}

export function saveReading(id, body) {
  return request(id ? `readings/${id}` : 'readings', {
    method: id ? 'PUT' : 'POST', token: savedToken(), body,
  })
}

export function deleteReading(id) {
  return request(`readings/${id}`, { method: 'DELETE', token: savedToken() })
}
