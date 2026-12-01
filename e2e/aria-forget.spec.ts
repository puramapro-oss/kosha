import { expect, test } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'
import { EMPTY_MEMORY, forgetUserMemory } from '../src/lib/aria-memory'
import { APP_SCHEMA } from '../src/lib/constants'

function memoryFixture() {
  type Table = 'aria_user_memory' | 'aria_conversations'
  const tables = {
    aria_user_memory: [
      { user_id: 'alice', facts: { name: 'Alice' } },
      { user_id: 'bob', facts: { name: 'Bob' } },
    ],
    aria_conversations: [
      { user_id: 'alice', archived: false },
      { user_id: 'bob', archived: false },
    ],
  }
  const calls: Table[] = []
  let failingTable: Table | undefined
  const client = createClient('http://localhost', 'test', {
    db: { schema: APP_SCHEMA },
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      fetch: async (input, init) => {
        const url = new URL(String(input))
        const table = url.pathname.split('/').at(-1) as Table
        expect(init?.method).toBe('PATCH')
        expect(new Headers(init?.headers).get('Content-Profile')).toBe(APP_SCHEMA)
        expect(url.searchParams.get('user_id')).toBe('eq.alice')
        calls.push(table)
        if (table === failingTable) return Response.json({ message: 'panne simulée' }, { status: 503 })
        const patch = JSON.parse(String(init?.body))
        for (const row of tables[table]) {
          if (url.searchParams.get('user_id') === 'eq.' + row.user_id) Object.assign(row, patch)
        }
        return new Response(null, { status: 204 })
      },
    },
  })
  return { client, calls, tables, failOn(table?: Table) { failingTable = table } }
}

test('un échec d’effacement laisse les conversations intactes et permet un nouvel essai', async () => {
  const { client, calls, tables, failOn } = memoryFixture()
  failOn('aria_user_memory')
  await expect(forgetUserMemory('alice', client)).rejects.toThrow()
  expect(calls).toEqual(['aria_user_memory'])
  expect(tables.aria_user_memory[0].facts).toEqual({ name: 'Alice' })
  expect(tables.aria_conversations[0].archived).toBe(false)

  failOn()
  await forgetUserMemory('alice', client)
  expect(tables.aria_user_memory[0]).toMatchObject(EMPTY_MEMORY)
  expect(tables.aria_conversations[0].archived).toBe(true)
  expect(tables.aria_user_memory[1].facts).toEqual({ name: 'Bob' })
  expect(tables.aria_conversations[1].archived).toBe(false)
})

test('un archivage interrompu peut être repris après effacement, sans toucher aux autres membres', async () => {
  const { client, calls, tables, failOn } = memoryFixture()
  failOn('aria_conversations')
  await expect(forgetUserMemory('alice', client)).rejects.toThrow()
  expect(calls).toEqual(['aria_user_memory', 'aria_conversations'])
  expect(tables.aria_user_memory[0]).toMatchObject(EMPTY_MEMORY)
  expect(tables.aria_conversations[0].archived).toBe(false)

  failOn()
  await forgetUserMemory('alice', client)
  await forgetUserMemory('alice', client)
  expect(tables.aria_user_memory[0]).toMatchObject(EMPTY_MEMORY)
  expect(tables.aria_conversations[0].archived).toBe(true)
  expect(tables.aria_user_memory[1].facts).toEqual({ name: 'Bob' })
  expect(tables.aria_conversations[1].archived).toBe(false)
})
