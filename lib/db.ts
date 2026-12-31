import { mkdirSync } from 'node:fs'
import { seed } from './seed'

type Run = <T = any>(sql: string, params?: unknown[]) => Promise<T[]>

const SCHEMA = [
  `create table if not exists settings (key text primary key, value text not null)`,
  `create table if not exists cars (
    id serial primary key, name text not null, body text not null, color text not null,
    seats int not null, fuel text not null, transmission text not null,
    rate_per_day double precision not null,
    active boolean not null default true, photo bytea, photo_type text, version int not null default 1,
    deleted boolean not null default false)`,
  `create table if not exists bookings (
    id serial primary key, token text not null unique, car_id int not null references cars(id),
    name text not null, phone text not null, whatsapp text not null, message text not null default '',
    pickup text not null, dropoff text not null, pickup_lat double precision, pickup_lon double precision,
    drop_lat double precision, drop_lon double precision,
    start_at timestamptz not null, end_at timestamptz not null,
    km double precision not null, total double precision not null, final_amount double precision,
    status text not null default 'new', note text not null default '',
    licence bytea, licence_type text, is_demo boolean not null default false,
    created_at timestamptz not null default now(), closed_at timestamptz)`,
  `create table if not exists push_subs (endpoint text primary key, sub text not null)`,
]

async function connect(): Promise<Run> {
  let run: Run
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL // Neon sets the first, Supabase the second
  if (url) {
    const postgres = (await import('postgres')).default
    const sql = postgres(url, { max: 5, prepare: false })
    run = async (q, p = []) => [...(await sql.unsafe(q, p as any[]))] as any
  } else {
    const { PGlite } = await import('@electric-sql/pglite')
    const dir = process.env.DATA_DIR || '.data'
    mkdirSync(dir, { recursive: true })
    const db = new PGlite(`${dir}/pg`)
    await db.waitReady
    run = async (q, p = []) => (await db.query(q, p as any[])).rows as any
  }
  for (const s of SCHEMA) await run(s)
  // Supabase exposes tables through its public API unless row-level security is on.
  // The app connects as the table owner, which bypasses it; everyone else gets nothing.
  for (const t of ['settings', 'cars', 'bookings', 'push_subs']) await run(`alter table ${t} enable row level security`)
  await seed(run)
  return run
}

const g = globalThis as unknown as { db?: Promise<Run> }

export async function q<T = any>(sql: string, params: unknown[] = []): Promise<T[]> {
  g.db ??= connect().catch((e) => {
    g.db = undefined
    throw e
  })
  return (await g.db)<T>(sql, params)
}

export type { Run }
