'use client'

import { useEffect } from 'react'
import { mergeLocalCartIntoAccount } from '@/lib/cart/actions'
import { readLocalCart, clearLocalCart } from '@/lib/cart/local-cart'
import { createClient } from '@/lib/supabase/client'

export function CartSync() {
  useEffect(() => {
    const localItems = readLocalCart()
    if (localItems.length === 0) return

    try {
      const supabase = createClient()
      supabase.auth
        .getUser()
        .then(({ data: { user } }) => {
          if (!user) return
          return mergeLocalCartIntoAccount(localItems).then(() => clearLocalCart())
        })
        .catch(() => {
          // Merge failed (expired session, transient Supabase error, RLS
          // hiccup, etc.) — leave the local cart alone so the next mount
          // retries. CartSync mounts on every route via the root layout, so
          // this must never surface as an unhandled rejection / crash.
        })
    } catch {
      // createClient() throws synchronously if Supabase env vars are missing
      // (see src/lib/supabase/client.ts). Same reasoning as above: this runs
      // on every page for every visitor, so a misconfiguration here must not
      // break the app.
    }
  }, [])

  return null
}
