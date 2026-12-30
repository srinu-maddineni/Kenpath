export async function request(endpoint, { method = 'GET', body, token } = {}) {
  const headers = {}
  if (body) headers['Content-Type'] = 'application/json'
  if (token) headers.Authorization = `Bearer ${token}`

  let response
  try {
    response = await fetch(`/api/${endpoint}`, {
      method,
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
    const message = response.status === 401 && endpoint === 'auth/login'
      ? 'Incorrect email or password. Please try again.'
      : data.message || 'The request failed. Please try again.'
    throw Object.assign(new Error(message), { status: response.status })
  }
  return data
}
