import { NextResponse } from 'next/server'
import { getToken } from '@vercel/connect'
import { createServerClient } from '@/lib/supabase/server'
import { ProposalStatus, canTransition } from '@/lib/proposals'

const CONNECTOR_UID = 'slack/greenscape-proposal-approvals'

type Context = { params: Promise<{ id: string }> }

export async function PATCH(request: Request, context: Context) {
  const { id } = await context.params
  const body = await request.json().catch(() => ({}))
  const target = body.status as ProposalStatus
  if (!ProposalStatus.safeParse(target).success || !['APPROVED', 'SENT'].includes(target)) {
    return NextResponse.json({ error: 'Only approval or send actions are supported.' }, { status: 400 })
  }

  const supabase = createServerClient()
  const { data: project, error: readError } = await supabase.from('projects').select('id, customer_name, site_address, status, total, proposal').eq('id', id).single()
  if (readError || !project) return NextResponse.json({ error: 'Proposal not found.' }, { status: 404 })
  if (!canTransition(project.status, target)) {
    return NextResponse.json({ error: target === 'SENT' ? 'Human approval is required before sending.' : `Cannot move ${project.status} to ${target}.` }, { status: 409 })
  }

  let metadata: Record<string, unknown> = { source: 'web', previousStatus: project.status }
  if (target === 'SENT') {
    const token = await getToken(CONNECTOR_UID, { subject: { type: 'app' }, scopes: ['chat:write'] })
    const slackResponse = await fetch('https://slack.com/api/chat.postMessage', {
      method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ channel: process.env.SLACK_PROPOSAL_CHANNEL || '#proposals', text: `Proposal sent: ${project.customer_name} — $${Number(project.total).toLocaleString()} — ${project.site_address}` }),
    })
    const slack = await slackResponse.json()
    if (!slack.ok) return NextResponse.json({ error: 'Slack notification could not be sent. Proposal remains approved.' }, { status: 502 })
    metadata = { ...metadata, destination: 'slack', channel: process.env.SLACK_PROPOSAL_CHANNEL || '#proposals' }
  }

  const update: Record<string, unknown> = { status: target, updated_at: new Date().toISOString() }
  if (target === 'APPROVED') update.approved_at = new Date().toISOString()
  if (target === 'SENT') update.sent_at = new Date().toISOString()
  const { data, error } = await supabase.from('projects').update(update).eq('id', id).eq('status', project.status).select('id, status, total, approved_at, sent_at').single()
  if (error || !data) return NextResponse.json({ error: 'Proposal changed before this action completed.' }, { status: 409 })
  await supabase.from('proposal_events').insert({ project_id: id, event_type: target === 'APPROVED' ? 'PROPOSAL_APPROVED' : 'PROPOSAL_SENT', metadata })
  return NextResponse.json(data)
}
