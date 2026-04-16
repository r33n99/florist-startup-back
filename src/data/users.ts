import type { User } from '../types'

export const SEEDED_USERS: User[] = [
  {
    id: 'user-owner',
    username: 'owner',
    password: 'owner123',
    role: 'admin',
    displayName: 'Владелец магазина',
  },
  {
    id: 'user-florist',
    username: 'florist',
    password: 'florist123',
    role: 'user',
    displayName: 'Флорист',
  },
]
