import type { Metadata } from 'next'

// A separate manifest so "Add to Home Screen" from here opens the dashboard.
export const metadata: Metadata = { title: 'Owner', manifest: '/owner.webmanifest', robots: { index: false, follow: false } }

export default function Layout({ children }: { children: React.ReactNode }) {
  return children
}
