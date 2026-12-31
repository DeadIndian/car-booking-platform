import * as webpush from 'web-push'
import { q } from './db'
import { getOrCreate } from './settings'

async function keys(): Promise<{ publicKey: string; privateKey: string }> {
  return JSON.parse(await getOrCreate('vapid', () => JSON.stringify(webpush.generateVAPIDKeys())))
}

export const publicKey = async () => (await keys()).publicKey

export async function notifyOwner(title: string, text: string, url: string) {
  const k = await keys()
  const subs = await q<{ endpoint: string; sub: string }>(`select endpoint, sub from push_subs`)
  const results = await Promise.all(
    subs.map(async (s) => {
      try {
        await webpush.sendNotification(JSON.parse(s.sub), JSON.stringify({ title, body: text, url }), {
          vapidDetails: { subject: 'mailto:notifications@rajdrives.example', publicKey: k.publicKey, privateKey: k.privateKey },
          TTL: 86400, urgency: 'high', timeout: 8000,
        })
        return true
      } catch (e: any) {
        if (e.statusCode === 404 || e.statusCode === 410) await q(`delete from push_subs where endpoint = $1`, [s.endpoint])
        else console.warn('push failed', e.statusCode ?? e.message)
        return false
      }
    }),
  )
  return results.filter(Boolean).length
}
