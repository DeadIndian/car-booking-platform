export async function api<T = any>(url: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  let res: Response
  try {
    res = await fetch(url, init?.json === undefined ? init : { ...init, body: JSON.stringify(init.json), headers: { 'Content-Type': 'application/json' } })
  } catch {
    throw new Error('No connection. Check your internet and try again.')
  }
  const data = await res.json().catch(() => ({}))
  if (res.status === 401 && location.pathname.startsWith('/owner') && location.pathname !== '/owner/login') location.href = '/owner/login'
  if (!res.ok) throw new Error(data.error ?? 'Something went wrong')
  return data
}

export const stored = <T,>(key: string, fallback: T): T => {
  try { return JSON.parse(localStorage.getItem(key) ?? '') as T } catch { return fallback }
}
export const store = (key: string, value: unknown) => {
  try { localStorage.setItem(key, JSON.stringify(value)) } catch {}
}
