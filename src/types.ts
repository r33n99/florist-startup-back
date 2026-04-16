export type Flower = {
  id: string
  name: string
  unitCost: number
}

export type MiscProduct = {
  id: string
  name: string
  unitCost: number
  category: 'card' | 'soil' | 'houseplant' | 'gift' | 'packaging'
}

export type CatalogItemType = 'flower' | 'misc'

export type UserRole = 'admin' | 'user'

export type User = {
  id: string
  username: string
  password: string
  role: UserRole
  displayName: string
}

export type BouquetLine = {
  itemId: string
  count: number
}

export type MiscLine = {
  itemId: string
  count: number
}

export type BouquetCalculationInput = {
  lines: BouquetLine[]
  markupPercent: number
  packagingCost: number
  laborCost: number
}

export type MixedCalculationInput = {
  bouquet: BouquetCalculationInput | null
  miscLines: MiscLine[]
}

export type CalculationBreakdown = {
  itemId: string
  itemName: string
  itemType: CatalogItemType
  count: number
  unitCost: number
  lineTotal: number
}

export type BouquetCalculationResult = {
  subtotal: number
  total: number
  breakdown: CalculationBreakdown[]
}

export type MixedCalculationResult = {
  bouquet: BouquetCalculationResult | null
  misc: {
    subtotal: number
    breakdown: CalculationBreakdown[]
  }
  grandTotal: number
}

export type BouquetHistoryEntry = {
  id: string
  userId: string
  orderGroupId: string | null
  name: string
  createdAt: string
  input: BouquetCalculationInput
  subtotal: number
  total: number
  qrDataUrl: string
}

export type MiscHistoryEntry = {
  id: string
  userId: string
  orderGroupId: string | null
  name: string
  createdAt: string
  lines: MiscLine[]
  subtotal: number
  total: number
  breakdown: CalculationBreakdown[]
}

export type LoginResponse = {
  token: string
  user: Omit<User, 'password'>
}
