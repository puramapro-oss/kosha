/**
 * POST /api/aria/oubli-moi
 * RGPD : reset mémoire personnelle d'Aria + archive toutes conversations.
 * Conserve aria_actions_log (audit légal).
 */
import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase-server'
import { forgetUserMemory } from '@/lib/aria-memory'

export const runtime = 'nodejs'

export async function POST() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  if (!user) return NextResponse.json({ error: 'Non authentifié' }, { status: 401 })

  try {
    await forgetUserMemory(user.id)
  } catch {
    return NextResponse.json({ error: "L’effacement n’a pas pu être confirmé. Réessaie." }, { status: 503 })
  }

  return NextResponse.json({ ok: true, message: "Aria a oublié tes infos personnelles. Tes conversations sont archivées." })
}
