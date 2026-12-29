const tokenKey = 'sweety.token'

export function savedToken() {
  return sessionStorage.getItem(tokenKey)
}

export function signOut() {
  sessionStorage.removeItem(tokenKey)
}

async function request(endpoint, { body, token }) {
  const headers = body
    ? { 'Content-Type': 'application/json' }
    : { Authorization: `Bearer ${token}` }

  let response
  try {
    response = await fetch(`/api/auth/${endpoint}`, {
      method: body ? 'POST' : 'GET',
      headers,
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15000),
    })
  } catch {
    throw new Error('Could not reach Sweety. Check your connection and try again.')
  }

  if (response.status >= 500) {
    throw new Error('Sweety is temporarily unavailable. Please try again shortly.')
  }
  const data = await response.json().catch(() => null)
  if (!data) throw new Error('Could not reach the Sweety API. Please try again.')
  if (!response.ok) {
    const message = response.status === 401
      ? 'Incorrect email or password. Please try again.'
      : data.message
    throw Object.assign(new Error(message), { status: response.status })
  }
  return data
}

export function register(name, email, password) {
  return request('register', { body: { name, email, password } })
}

export async function getProfile(token) {
  const { user } = await request('profile', { token })
  return user
}

export async function login(email, password) {
  const { token } = await request('login', { body: { email, password } })
  const user = await getProfile(token)
  sessionStorage.setItem(tokenKey, token)
  return user
}

export async function loginToDemo() {
  // This is the shared sample account created by backend/database/seed.js.
  try {
    return await login('demo@example.com', 'Demo@123')
  } catch (error) {
    if (error.status === 401) {
      throw new Error('The demo account is unavailable. Please log in or create an account.')
    }
    throw error
  }
}
