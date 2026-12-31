import type { Metadata } from 'next'
import Link from 'next/link'
import { Logo } from '@/components/Logo'
import credits from '@/seed-assets/credits.json'

export const metadata: Metadata = { title: 'Photo credits' }

// The sample photos are Creative Commons: credit is required while they are in use.
export default function Credits() {
  return (
    <>
      <header className="top"><Link href="/"><Logo /></Link></header>
      <main className="page stack">
        <h1>Photo credits</h1>
        <p className="muted">Sample car photos from Wikimedia Commons, resized and cropped to fit.</p>
        {credits.map((c) => (
          <p key={c.file} className="card small">
            <b>{c.car}</b><br />
            <a href={c.source} target="_blank" rel="noreferrer"><u>{c.title}</u></a> by {c.author}, {c.license}
          </p>
        ))}
      </main>
    </>
  )
}
