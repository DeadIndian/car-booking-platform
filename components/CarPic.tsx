import type { Car } from '@/lib/core'

// Original placeholder illustrations, used until the owner uploads a real photo.
const SHAPES = {
  hatchback: 'M14 70V52q2-8 14-10l24-3 20-17q4-3 10-3h42q8 0 13 8l9 22q4 2 4 8v13Z',
  sedan: 'M8 70V52q2-7 12-9l26-3 22-18q4-3 10-3h32q8 0 14 6l17 15 20 3q9 3 9 12v15Z',
  suv: 'M14 70V46q2-8 14-10l20-2 17-19q3-3 9-3h54q8 0 11 7l9 19q6 2 6 10v22Z',
  muv: 'M10 70V48q2-9 16-11l20-3 22-20q4-3 10-3h64q8 0 11 7l9 22q4 3 4 10v20Z',
}

export function CarPic({ car }: { car: Pick<Car, 'id' | 'name' | 'body' | 'color' | 'has_photo' | 'version'> }) {
  if (car.has_photo) return <img className="carpic" src={`/api/cars/${car.id}/photo?v=${car.version}`} alt={car.name} />
  return (
    <svg className="carpic" viewBox="0 -8 176 110" role="img" aria-label={car.name} style={{ background: 'var(--soft)' }}>
      <path d={SHAPES[car.body]} fill={car.color} stroke="#7778" strokeWidth="1.5" />
      <path d="M62 40l15-14q2-2 6-2h15v16ZM103 24h11q6 0 9 6l4 10h-24Z" fill="#9fc3e0" />
      {[42, 118].map((x) => (
        <g key={x}><circle cx={x} cy="70" r="13" fill="#111" /><circle cx={x} cy="70" r="6" fill="#c9c9cf" /></g>
      ))}
    </svg>
  )
}
