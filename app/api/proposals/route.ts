import { NextResponse } from 'next/server'
import { createServerClient } from '@/lib/supabase/server'
import { proposalInputSchema } from '@/lib/proposals'

export async function GET() {
  try {
    const supabase = createServerClient()
    const { data, error } = await supabase.from('projects').select('id, customer_name, site_address, status, total, created_at, updated_at').order('updated_at', { ascending: false }).limit(50)
    if (error) throw error
    return NextResponse.json(data ?? [])
  } catch (error) {
    console.error('[v0] proposal list failed', error)
    return NextResponse.json({ error: 'Unable to load proposals.' }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const input = proposalInputSchema.parse(await request.json())
    const supabase = createServerClient()
    const { data, error } = await supabase.from('projects').insert({ customer_name: input.customerName, customer_email: input.customerEmail || null, site_address: input.siteAddress, notes: input.notes }).select('id, customer_name, site_address, status, total, created_at').single()
    if (error) throw error
    await supabase.from('proposal_events').insert({ project_id: data.id, event_type: 'PROPOSAL_CREATED', metadata: { source: 'web' } })
    return NextResponse.json(data, { status: 201 })
  } catch (error) {
    console.error('[v0] proposal create failed', error)
    return NextResponse.json({ error: 'Unable to create proposal.' }, { status: 400 })
  }
}
