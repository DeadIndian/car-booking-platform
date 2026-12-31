import { Splash } from '@/components/Splash'
import { getBusiness } from '@/lib/settings'
import { Booking } from './Booking'

export const dynamic = 'force-dynamic'

export default async function Home() {
  const business = await getBusiness()
  return (
    <>
      <Splash />
      <Booking business={business} />
    </>
  )
}
