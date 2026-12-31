import { redirect } from 'next/navigation'
import { isOwner } from '@/lib/auth'
import { OwnerShell } from './Shell'

export default async function Layout({ children }: { children: React.ReactNode }) {
  if (!(await isOwner())) redirect('/owner/login')
  return <OwnerShell>{children}</OwnerShell>
}
