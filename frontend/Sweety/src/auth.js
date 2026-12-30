import { request } from './api.js'

const tokenKey = 'sweety.token'

export function savedToken() {
  return sessionStorage.getItem(tokenKey)
}

export function signOut() {
  sessionStorage.removeItem(tokenKey)
}

export function register(name, email, password) {
  return request('auth/register', { method: 'POST', body: { name, email, password } })
}

export async function getProfile(token) {
  const { user } = await request('auth/profile', { token })
  return user
}

export async function login(email, password) {
  const { token } = await request('auth/login', { method: 'POST', body: { email, password } })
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
