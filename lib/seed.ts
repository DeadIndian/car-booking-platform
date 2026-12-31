// Test data. Safe to delete from the owner's Settings screen (demo bookings) or Cars screen.
import { randomBytes } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import credits from '../seed-assets/credits.json'
import type { Run } from './db'

const CARS: [string, string, string, number, string, string, number][] = [
  ['Maruti Swift', 'hatchback', '#d93a2f', 5, 'Petrol', 'Manual', 1500],
  ['Hyundai i20', 'hatchback', '#2563eb', 5, 'Petrol', 'Automatic', 1800],
  ['Tata Tiago', 'hatchback', '#f59e0b', 5, 'CNG', 'Manual', 1300],
  ['Maruti Dzire', 'sedan', '#e5e7eb', 5, 'Petrol', 'Manual', 1700],
  ['Honda City', 'sedan', '#374151', 5, 'Petrol', 'Automatic', 2500],
  ['Tata Nexon', 'suv', '#0f766e', 5, 'Diesel', 'Manual', 2200],
  ['Hyundai Creta', 'suv', '#f8fafc', 5, 'Diesel', 'Automatic', 2800],
  ['Mahindra XUV700', 'suv', '#111827', 7, 'Diesel', 'Automatic', 3500],
  ['Maruti Ertiga', 'muv', '#9ca3af', 7, 'CNG', 'Manual', 2200],
  ['Toyota Innova Crysta', 'muv', '#7c2d12', 7, 'Diesel', 'Manual', 3200],
]

export async function seed(run: Run) {
  const done = await run(`insert into settings(key, value) values ('seeded','1') on conflict do nothing returning key`)
  if (!done.length) return
  const ids: number[] = []
  for (const c of CARS) {
    const [r] = await run(
      `insert into cars(name, body, color, seats, fuel, transmission, rate_per_day)
       values ($1,$2,$3,$4,$5,$6,$7) returning id`, c)
    ids.push(r.id)
    const file = `seed-assets/cars/${credits.find((x) => x.car === c[0])?.file}`
    if (existsSync(file)) await run(`update cars set photo = $2, photo_type = 'image/jpeg' where id = $1`, [r.id, readFileSync(file)])
  }
  const people = ['Arjun Kumar', 'Priya Sharma', 'Mohammed Faisal', 'Divya Nair', 'Karthik R', 'Sneha Iyer', 'Rahul Verma', 'Test User']
  const places = ['Hyderabad', 'Hyderabad Airport', 'Vikarabad', 'Kalaburagi', 'Bidar', 'Srisailam']
  const statuses = ['completed', 'completed', 'completed', 'confirmed', 'cancelled', 'fake', 'contacted', 'new']
  for (let i = 0; i < 28; i++) {
    const status = statuses[i % statuses.length]
    const daysAgo = status === 'new' || status === 'contacted' || status === 'confirmed' ? i % 3 : 3 + ((i * 5) % 40)
    const created = new Date(Date.now() - daysAgo * 86_400_000 - i * 3_600_000)
    const start = new Date(created.getTime() + (status === 'confirmed' ? 5 + (i % 4) * 3 : 2) * 86_400_000)
    const km = 120 + ((i * 37) % 260)
    const car = CARS[i % CARS.length]
    const days = 1 + (i % 3)
    const amount = car[6] * days
    const phone = `91900000${String(1000 + (i % 8)).padStart(4, '0')}`
    await run(
      `insert into bookings(token, car_id, name, phone, whatsapp, pickup, dropoff, start_at, end_at, km, total, status, is_demo, created_at, closed_at)
       values ($1,$2,$3,$4,$4,$5,$6,$7,$8,$9,$10,$11,true,$12,$13)`,
      [randomBytes(16).toString('hex'), ids[i % ids.length], people[i % 8], phone, 'Tandur', places[i % 6],
        start.toISOString(), new Date(start.getTime() + days * 86_400_000).toISOString(), km, amount, status, created.toISOString(),
        ['completed', 'cancelled', 'fake'].includes(status) ? created.toISOString() : null])
  }
}
