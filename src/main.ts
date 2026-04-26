import { createHash, randomUUID } from 'node:crypto'
import cors from 'cors'
import express, { type NextFunction, type Request, type Response } from 'express'
import QRCode from 'qrcode'
import { z } from 'zod'
import {
  loadFlowers,
  loadBouquetHistory,
  loadMiscProducts,
  loadMiscHistory,
  loadSessionTokens,
  loadUsers,
  saveBouquetHistory,
  saveFlowers,
  saveMiscProducts,
  saveMiscHistory,
  saveSessionTokens,
  saveUsers,
} from './core/storage'
import { SEEDED_USERS } from './data/users'
import type {
  BouquetCalculationInput,
  BouquetCalculationResult,
  BouquetHistoryEntry,
  CalculationBreakdown,
  LoginResponse,
  MiscHistoryEntry,
  MixedCalculationInput,
  MixedCalculationResult,
  User,
} from './types'

const app = express()
const port = Number(process.env.PORT || 3101)

app.use(cors())
app.use(express.json())

const tokenStore = new Map<string, string>()

const bouquetSchema = z.object({
  lines: z.array(
    z.object({
      itemId: z.string().min(1),
      count: z.number().int().positive(),
    }),
  ).min(1),
  markupPercent: z.number().min(0),
  packagingCost: z.number().min(0),
  laborCost: z.number().min(0),
})

const miscLineSchema = z.object({
  itemId: z.string().min(1),
  count: z.number().int().positive(),
})

const mixedCalculationSchema = z.object({
  bouquet: bouquetSchema.nullable(),
  miscLines: z.array(miscLineSchema),
})

const saveBouquetSchema = bouquetSchema.extend({
  name: z.string().min(2).optional(),
  orderGroupId: z.string().nullable().optional(),
})

const saveMiscSchema = z.object({
  name: z.string().min(2).optional(),
  orderGroupId: z.string().nullable().optional(),
  lines: z.array(miscLineSchema).min(1),
})

const loginSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1),
})

type AuthenticatedRequest = Request & {
  user: Omit<User, 'password'>
}

const sanitizeUser = (user: User) => ({
  id: user.id,
  username: user.username,
  role: user.role,
  displayName: user.displayName,
})

const createToken = (user: User) => {
  return createHash('sha256')
    .update(`${user.id}:${user.username}:${Date.now()}:${randomUUID()}`)
    .digest('hex')
}

const formatCreatedAt = (value: string) => {
  return new Date(value).toLocaleString('ru-RU')
}

const ensureSeededUsers = async () => {
  const users = await loadUsers()
  if (users.length === 0) {
    await saveUsers(SEEDED_USERS)
  }
}

const ensureSeededCatalog = async () => {
  const [flowers, miscProducts] = await Promise.all([
    loadFlowers(),
    loadMiscProducts(),
  ])

  if (flowers.length === 0) {
    await saveFlowers()
  }

  if (miscProducts.length === 0) {
    await saveMiscProducts()
  }
}

const authMiddleware = async (req: Request, res: Response, next: NextFunction) => {
  const authorization = req.headers.authorization
  if (!authorization?.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Unauthorized' })
    return
  }

  const token = authorization.slice('Bearer '.length)
  const userId = tokenStore.get(token)
  if (!userId) {
    res.status(401).json({ error: 'Invalid token' })
    return
  }

  const users = await loadUsers()
  const user = users.find((entry) => entry.id === userId)
  if (!user) {
    res.status(401).json({ error: 'User not found' })
    return
  }

  ;(req as AuthenticatedRequest).user = sanitizeUser(user)
  next()
}

const calculateBouquetTotals = async (input: BouquetCalculationInput): Promise<BouquetCalculationResult> => {
  const flowers = await loadFlowers()
  const breakdown = input.lines.map((line) => {
    const flower = flowers.find((item) => item.id === line.itemId)
    if (!flower) {
      throw new Error(`Flower ${line.itemId} is not found`)
    }

    const lineTotal = flower.unitCost * line.count
    return {
      itemId: line.itemId,
      itemName: flower.name,
      itemType: 'flower',
      count: line.count,
      unitCost: flower.unitCost,
      lineTotal,
    } satisfies CalculationBreakdown
  })

  const flowersTotal = breakdown.reduce((sum, row) => sum + row.lineTotal, 0)
  const subtotal = flowersTotal + input.packagingCost + input.laborCost
  const total = Math.round(subtotal * (1 + input.markupPercent / 100))

  return {
    subtotal,
    total,
    breakdown,
  }
}

const calculateMiscTotals = async (lines: MixedCalculationInput['miscLines']) => {
  const products = await loadMiscProducts()
  const breakdown = lines.map((line) => {
    const product = products.find((item) => item.id === line.itemId)
    if (!product) {
      throw new Error(`Misc product ${line.itemId} is not found`)
    }

    const lineTotal = product.unitCost * line.count
    return {
      itemId: line.itemId,
      itemName: product.name,
      itemType: 'misc',
      count: line.count,
      unitCost: product.unitCost,
      lineTotal,
    } satisfies CalculationBreakdown
  })

  return {
    subtotal: breakdown.reduce((sum, row) => sum + row.lineTotal, 0),
    breakdown,
  }
}

const calculateMixedTotals = async (input: MixedCalculationInput): Promise<MixedCalculationResult> => {
  const [bouquet, misc] = await Promise.all([
    input.bouquet ? calculateBouquetTotals(input.bouquet) : Promise.resolve(null),
    calculateMiscTotals(input.miscLines),
  ])

  return {
    bouquet,
    misc,
    grandTotal: (bouquet?.total ?? 0) + misc.subtotal,
  }
}

app.get('/healthz', (_req: Request, res: Response) => {
  res.json({ ok: true })
})

app.post('/auth/login', async (req: Request, res: Response) => {
  const parsed = loginSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() })
    return
  }

  const users = await loadUsers()
  const user = users.find((entry) => entry.username === parsed.data.username)
  if (!user || user.password !== parsed.data.password) {
    res.status(401).json({ error: 'Неверный логин или пароль' })
    return
  }

  const token = createToken(user)
  tokenStore.set(token, user.id)
  await saveSessionTokens(tokenStore)

  const response: LoginResponse = {
    token,
    user: sanitizeUser(user),
  }

  res.json(response)
})

app.post('/auth/logout', authMiddleware, async (req: Request, res: Response) => {
  const authorization = req.headers.authorization
  const rawToken = authorization?.startsWith('Bearer ') ? authorization.slice('Bearer '.length) : ''
  if (rawToken) {
    tokenStore.delete(rawToken)
    await saveSessionTokens(tokenStore)
  }
  res.status(204).send()
})

app.get('/flowers', authMiddleware, async (_req: Request, res: Response) => {
  res.json(await loadFlowers())
})

app.get('/misc-products', authMiddleware, async (_req: Request, res: Response) => {
  res.json(await loadMiscProducts())
})

app.post('/calculate/mixed', authMiddleware, async (req: Request, res: Response) => {
  const parsed = mixedCalculationSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() })
    return
  }

  try {
    const result = await calculateMixedTotals(parsed.data)
    res.json(result)
  } catch (error) {
    res.status(400).json({
      error: error instanceof Error ? error.message : 'Unknown calculation error',
    })
  }
})

app.get('/history/bouquets', authMiddleware, async (req: Request, res: Response) => {
  const history = await loadBouquetHistory()
  const userId = (req as AuthenticatedRequest).user.id
  res.json(history.filter((entry) => entry.userId === userId))
})

app.post('/history/bouquets', authMiddleware, async (req: Request, res: Response) => {
  const parsed = saveBouquetSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() })
    return
  }

  try {
    const createdAt = new Date().toISOString()
    const user = (req as AuthenticatedRequest).user
    const input: BouquetCalculationInput = {
      lines: parsed.data.lines,
      markupPercent: parsed.data.markupPercent,
      packagingCost: parsed.data.packagingCost,
      laborCost: parsed.data.laborCost,
    }
    const result = await calculateBouquetTotals(input)

    const recipeId = randomUUID()
    const recipeName = parsed.data.name ?? formatCreatedAt(createdAt)
    const formattedCreatedAt = formatCreatedAt(createdAt)
    const qrPayload = [
      'Florist Studio',
      `Букет: ${recipeName}`,
      `Дата: ${formattedCreatedAt}`,
      `Цена: ${result.total} KGS`,
    ].join('\n')
    const qrDataUrl = await QRCode.toDataURL(qrPayload)

    const nextRecipe: BouquetHistoryEntry = {
      id: recipeId,
      userId: user.id,
      orderGroupId: parsed.data.orderGroupId ?? null,
      name: recipeName,
      createdAt,
      input,
      subtotal: result.subtotal,
      total: result.total,
      qrDataUrl,
    }

    const history = await loadBouquetHistory()
    history.unshift(nextRecipe)
    await saveBouquetHistory(history)

    res.status(201).json(nextRecipe)
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Unknown save error',
    })
  }
})

app.get('/history/misc', authMiddleware, async (req: Request, res: Response) => {
  const history = await loadMiscHistory()
  const userId = (req as AuthenticatedRequest).user.id
  res.json(history.filter((entry) => entry.userId === userId))
})

app.post('/history/misc', authMiddleware, async (req: Request, res: Response) => {
  const parsed = saveMiscSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten() })
    return
  }

  try {
    const createdAt = new Date().toISOString()
    const user = (req as AuthenticatedRequest).user
    const misc = await calculateMiscTotals(parsed.data.lines)

    const nextEntry: MiscHistoryEntry = {
      id: randomUUID(),
      userId: user.id,
      orderGroupId: parsed.data.orderGroupId ?? null,
      name: parsed.data.name ?? formatCreatedAt(createdAt),
      createdAt,
      lines: parsed.data.lines,
      subtotal: misc.subtotal,
      total: misc.subtotal,
      breakdown: misc.breakdown,
    }

    const history = await loadMiscHistory()
    history.unshift(nextEntry)
    await saveMiscHistory(history)

    res.status(201).json(nextEntry)
  } catch (error) {
    res.status(500).json({
      error: error instanceof Error ? error.message : 'Unknown misc save error',
    })
  }
})

const bootstrap = async () => {
  await ensureSeededUsers()
  await ensureSeededCatalog()
  const persistedSessions = await loadSessionTokens()
  for (const [sessionToken, userId] of persistedSessions) {
    tokenStore.set(sessionToken, userId)
  }
  app.listen(port, () => {
    console.log(`Florist Studio API is running on http://localhost:${port}`)
  })
}

bootstrap().catch((error) => {
  console.error('Failed to start Florist Studio API', error)
  process.exit(1)
})
