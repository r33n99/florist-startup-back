import 'dotenv/config'
import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@prisma/client'
import { Pool } from 'pg'

const connectionString = process.env.DATABASE_URL

if (!connectionString) {
  throw new Error('DATABASE_URL is required to connect to PostgreSQL')
}

const url = new URL(connectionString)
const sslMode = url.searchParams.get('sslmode')?.toLowerCase()
const shouldUseSsl =
  sslMode === 'require' ||
  sslMode === 'verify-full' ||
  sslMode === 'verify-ca' ||
  url.hostname.includes('render.com')

const pool = new Pool({
  connectionString,
  max: 5,
  connectionTimeoutMillis: 15_000,
  idleTimeoutMillis: 30_000,
  ...(shouldUseSsl
    ? {
        ssl: {
          rejectUnauthorized: false,
        },
      }
    : {}),
})
const adapter = new PrismaPg(pool)

export const prisma = new PrismaClient({ adapter })
