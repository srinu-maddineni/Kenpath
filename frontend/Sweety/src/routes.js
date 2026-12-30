import { dateKey, isValidDay, slots } from './readings.js'

export const dashboardPaths = ['/dashboard', '/history', '/reports']

export function readRoute({ pathname, search }, today = dateKey()) {
  const params = new URLSearchParams(search)
  const date = params.get('date')
  const day = isValidDay(date, today) ? date : ''

  if (pathname === '/history') {
    const slot = params.get('slot')
    const page = Number(params.get('page'))
    return {
      view: 'history',
      date: day,
      slot: slots.includes(slot) ? slot : '',
      page: Number.isSafeInteger(page) && page > 0 ? page : 1,
    }
  }

  if (pathname === '/reports') {
    const previous = params.get('period') === 'previous'
    return { view: previous ? 'monthly' : 'month-to-date', date: day || today }
  }
  return { view: 'daily', date: day || today }
}

export function routePath({ view, date, slot, page }, today = dateKey()) {
  const params = new URLSearchParams()
  const history = view === 'history'
  const path = history ? '/history' : view === 'daily' ? '/dashboard' : '/reports'
  if (view === 'monthly') params.set('period', 'previous')
  if (date && (history || date !== today)) params.set('date', date)
  if (history && slot) params.set('slot', slot)
  if (history && page > 1) params.set('page', page)
  return params.size ? `${path}?${params}` : path
}
