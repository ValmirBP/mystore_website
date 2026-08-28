import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const sql = readFileSync(path.join(__dirname, '0001_init.sql'), 'utf-8')

describe('0001_init.sql', () => {
  it('creates all five tables from the spec', () => {
    for (const table of ['categories', 'products', 'cart_items', 'orders', 'order_items']) {
      expect(sql).toMatch(new RegExp(`create table ${table}`))
    }
  })

  it('enables row level security on the user-owned tables', () => {
    for (const table of ['cart_items', 'orders', 'order_items']) {
      expect(sql).toMatch(new RegExp(`alter table ${table} enable row level security`))
    }
  })

  it('makes categories and products publicly readable', () => {
    expect(sql).toMatch(/create policy .* on categories for select using \(true\)/)
    expect(sql).toMatch(/create policy .* on products for select using \(true\)/)
  })
})
