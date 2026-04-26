import { FLOWERS } from '../data/flowers'
import { MISC_PRODUCTS } from '../data/misc-products'
import type {
  BouquetCalculationInput,
  BouquetHistoryEntry,
  Flower,
  MiscHistoryEntry,
  MiscLine,
  MiscProduct,
  CalculationBreakdown,
  User,
} from '../types'
import { prisma } from './db'

const toIsoString = (value: Date) => value.toISOString()

const toBouquetHistoryEntry = (entry: {
  id: string
  userId: string
  orderGroupId: string | null
  name: string
  createdAt: Date
  input: unknown
  subtotal: number
  total: number
  qrDataUrl: string
}): BouquetHistoryEntry => ({
  id: entry.id,
  userId: entry.userId,
  orderGroupId: entry.orderGroupId,
  name: entry.name,
  createdAt: toIsoString(entry.createdAt),
  input: entry.input as BouquetCalculationInput,
  subtotal: entry.subtotal,
  total: entry.total,
  qrDataUrl: entry.qrDataUrl,
})

const toMiscHistoryEntry = (entry: {
  id: string
  userId: string
  orderGroupId: string | null
  name: string
  createdAt: Date
  lines: unknown
  subtotal: number
  total: number
  breakdown: unknown
}): MiscHistoryEntry => ({
  id: entry.id,
  userId: entry.userId,
  orderGroupId: entry.orderGroupId,
  name: entry.name,
  createdAt: toIsoString(entry.createdAt),
  lines: entry.lines as MiscLine[],
  subtotal: entry.subtotal,
  total: entry.total,
  breakdown: entry.breakdown as CalculationBreakdown[],
})

export const loadUsers = async (): Promise<User[]> => {
  return prisma.user.findMany({ orderBy: { username: 'asc' } })
}

export const saveUsers = async (users: User[]): Promise<void> => {
  await Promise.all(
    users.map((user) =>
      prisma.user.upsert({
        where: { id: user.id },
        update: {
          username: user.username,
          password: user.password,
          role: user.role,
          displayName: user.displayName,
        },
        create: user,
      }),
    ),
  )
}

export const loadFlowers = async (): Promise<Flower[]> => {
  const flowers = await prisma.flower.findMany({
    where: { active: true },
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
  })

  return flowers.map(({ id, name, unitCost }) => ({ id, name, unitCost }))
}

export const saveFlowers = async (flowers: Flower[] = FLOWERS): Promise<void> => {
  await Promise.all(
    flowers.map((flower, index) =>
      prisma.flower.upsert({
        where: { id: flower.id },
        update: {
          name: flower.name,
          unitCost: flower.unitCost,
          active: true,
          sortOrder: index,
        },
        create: {
          ...flower,
          active: true,
          sortOrder: index,
        },
      }),
    ),
  )
}

export const loadMiscProducts = async (): Promise<MiscProduct[]> => {
  const products = await prisma.miscProduct.findMany({
    where: { active: true },
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
  })

  return products.map(({ id, name, unitCost, category }) => ({ id, name, unitCost, category }))
}

export const saveMiscProducts = async (products: MiscProduct[] = MISC_PRODUCTS): Promise<void> => {
  await Promise.all(
    products.map((product, index) =>
      prisma.miscProduct.upsert({
        where: { id: product.id },
        update: {
          name: product.name,
          unitCost: product.unitCost,
          category: product.category,
          active: true,
          sortOrder: index,
        },
        create: {
          ...product,
          active: true,
          sortOrder: index,
        },
      }),
    ),
  )
}

export const loadBouquetHistory = async (): Promise<BouquetHistoryEntry[]> => {
  const history = await prisma.bouquetHistoryEntry.findMany({
    orderBy: { createdAt: 'desc' },
  })

  return history.map(toBouquetHistoryEntry)
}

export const saveBouquetHistory = async (entries: BouquetHistoryEntry[]): Promise<void> => {
  await prisma.$transaction([
    prisma.bouquetHistoryEntry.deleteMany(),
    ...entries.map((entry) =>
      prisma.bouquetHistoryEntry.create({
        data: {
          id: entry.id,
          userId: entry.userId,
          orderGroupId: entry.orderGroupId,
          name: entry.name,
          createdAt: new Date(entry.createdAt),
          input: entry.input,
          subtotal: entry.subtotal,
          total: entry.total,
          qrDataUrl: entry.qrDataUrl,
        },
      }),
    ),
  ])
}

export const loadMiscHistory = async (): Promise<MiscHistoryEntry[]> => {
  const history = await prisma.miscHistoryEntry.findMany({
    orderBy: { createdAt: 'desc' },
  })

  return history.map(toMiscHistoryEntry)
}

export const saveMiscHistory = async (entries: MiscHistoryEntry[]): Promise<void> => {
  await prisma.$transaction([
    prisma.miscHistoryEntry.deleteMany(),
    ...entries.map((entry) =>
      prisma.miscHistoryEntry.create({
        data: {
          id: entry.id,
          userId: entry.userId,
          orderGroupId: entry.orderGroupId,
          name: entry.name,
          createdAt: new Date(entry.createdAt),
          lines: entry.lines,
          subtotal: entry.subtotal,
          total: entry.total,
          breakdown: entry.breakdown,
        },
      }),
    ),
  ])
}

export const loadSessionTokens = async (): Promise<Map<string, string>> => {
  const sessions = await prisma.session.findMany()
  return new Map(sessions.map((session) => [session.token, session.userId]))
}

export const saveSessionTokens = async (tokens: Map<string, string>): Promise<void> => {
  const entries = Array.from(tokens.entries())
  if (entries.length === 0) {
    await prisma.session.deleteMany()
    return
  }

  await prisma.$transaction([
    prisma.session.deleteMany({
      where: {
        token: {
          notIn: entries.map(([token]) => token),
        },
      },
    }),
    ...entries.map(([token, userId]) =>
      prisma.session.upsert({
        where: { token },
        update: { userId },
        create: { token, userId },
      }),
    ),
  ])
}
