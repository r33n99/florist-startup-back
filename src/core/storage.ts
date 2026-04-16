import { mkdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import type { BouquetHistoryEntry, MiscHistoryEntry, User } from '../types'

const DATA_DIR = path.join(process.cwd(), 'data')
const USERS_FILE = path.join(DATA_DIR, 'users.json')
const BOUQUET_HISTORY_FILE = path.join(DATA_DIR, 'bouquet-history.json')
const MISC_HISTORY_FILE = path.join(DATA_DIR, 'misc-history.json')
const SESSIONS_FILE = path.join(DATA_DIR, 'sessions.json')

const ensureDataFile = async (filePath: string, defaultContent: string) => {
  await mkdir(DATA_DIR, { recursive: true })
  try {
    await readFile(filePath, 'utf8')
  } catch {
    await writeFile(filePath, defaultContent, 'utf8')
  }
}

export const loadUsers = async (): Promise<User[]> => {
  await ensureDataFile(USERS_FILE, '[]')
  const raw = await readFile(USERS_FILE, 'utf8')
  return JSON.parse(raw) as User[]
}

export const saveUsers = async (users: User[]): Promise<void> => {
  await ensureDataFile(USERS_FILE, '[]')
  await writeFile(USERS_FILE, JSON.stringify(users, null, 2), 'utf8')
}

export const loadBouquetHistory = async (): Promise<BouquetHistoryEntry[]> => {
  await ensureDataFile(BOUQUET_HISTORY_FILE, '[]')
  const raw = await readFile(BOUQUET_HISTORY_FILE, 'utf8')
  return JSON.parse(raw) as BouquetHistoryEntry[]
}

export const saveBouquetHistory = async (entries: BouquetHistoryEntry[]): Promise<void> => {
  await ensureDataFile(BOUQUET_HISTORY_FILE, '[]')
  await writeFile(BOUQUET_HISTORY_FILE, JSON.stringify(entries, null, 2), 'utf8')
}

export const loadMiscHistory = async (): Promise<MiscHistoryEntry[]> => {
  await ensureDataFile(MISC_HISTORY_FILE, '[]')
  const raw = await readFile(MISC_HISTORY_FILE, 'utf8')
  return JSON.parse(raw) as MiscHistoryEntry[]
}

export const saveMiscHistory = async (entries: MiscHistoryEntry[]): Promise<void> => {
  await ensureDataFile(MISC_HISTORY_FILE, '[]')
  await writeFile(MISC_HISTORY_FILE, JSON.stringify(entries, null, 2), 'utf8')
}

/** Токены сессий: после перезапуска процесса Map в памяти пустая, без файла клиент с старой кукой получает 401. */
export const loadSessionTokens = async (): Promise<Map<string, string>> => {
  await ensureDataFile(SESSIONS_FILE, '{}')
  const raw = await readFile(SESSIONS_FILE, 'utf8')
  try {
    const obj = JSON.parse(raw) as Record<string, string>
    return new Map(Object.entries(obj))
  } catch {
    return new Map()
  }
}

export const saveSessionTokens = async (tokens: Map<string, string>): Promise<void> => {
  await ensureDataFile(SESSIONS_FILE, '{}')
  await writeFile(SESSIONS_FILE, JSON.stringify(Object.fromEntries(tokens), null, 2), 'utf8')
}
