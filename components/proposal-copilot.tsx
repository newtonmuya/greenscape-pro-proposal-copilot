'use client'

import { useState } from 'react'
import { ArrowUpRight, Bell, CheckCircle2, ClipboardList, FilePlus2, Leaf, Menu, MoreHorizontal, Search, Settings2, ShieldCheck, Sparkles, SquareKanban, X } from 'lucide-react'

type View = 'overview' | 'new' | 'proposals' | 'catalog' | 'activity'
const demoNotes = 'Backyard has a sunny south-facing slope with compacted clay soil. Client wants a low-water planting bed along the existing boulder edge, drip irrigation, and a clean transition to the patio. Existing turf is patchy and should be removed. Keep the oak tree and avoid the utility access panel.'
const recent = [{ name: 'Martinez Residence', address: '1842 Garden Ridge, Austin TX', status: 'Needs review', total: '$4,860', tone: 'amber' }, { name: 'Westlake HOA Entry', address: '2200 Lakeview Dr, Austin TX', status: 'Approved', total: '$12,400', tone: 'green' }, { name: 'Chen Backyard Refresh', address: '611 W 34th St, Austin TX', status: 'Draft', total: '$0', tone: 'gray' }]

export default function ProposalCopilot() {
  const [view, setView] = useState<View>('overview')
  const [sidebar, setSidebar] = useState(false)
  const [name, setName] = useState('')
  const [address, setAddress] = useState('')
  const [notes, setNotes] = useState('')
  const [created, setCreated] = useState(false)
  const [proposalId, setProposalId] = useState<string | null>(null)
  const [workflowStatus, setWorkflowStatus] = useState<'DRAFT' | 'APPROVED' | 'SENT'>('DRAFT')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  async function createProposal() {
    setBusy(true); setMessage('')
    try {
      const response = await fetch('/api/proposals', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ customerName: name, customerEmail: '', siteAddress: address, notes }) })
      if (!response.ok) throw new Error()
      const proposal = await response.json()
      setProposalId(proposal.id)
      setCreated(true); setMessage('Draft saved to Supabase. Human approval is required before Slack delivery.')
    } catch { setMessage('Could not save this draft. Check your Supabase connection.') } finally { setBusy(false) }
  }

  async function advanceWorkflow(status: 'APPROVED' | 'SENT') {
    if (!proposalId) return
    setBusy(true)
    try {
      const response = await fetch(`/api/proposals/${proposalId}`, { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status }) })
      const result = await response.json()
      if (!response.ok) throw new Error(result.error)
      setWorkflowStatus(status)
      setMessage(status === 'APPROVED' ? 'Approved. It is now eligible for Slack delivery.' : 'Sent to Slack successfully.')
    } catch (error) { setMessage(error instanceof Error ? error.message : 'Workflow action failed.') } finally { setBusy(false) }
  }

  return <div className="app-shell">
    <aside className={`sidebar ${sidebar ? 'sidebar-open' : ''}`}>
      <div className="brand"><div className="brand-mark"><Leaf size={17} /></div><div><strong>Greenscape</strong><span>PRO / COPILOT</span></div><button className="mobile-close" onClick={() => setSidebar(false)} aria-label="Close menu"><X size={18} /></button></div>
      <div className="workspace"><span className="avatar">JM</span><div><b>Jordan Mitchell</b><small>Operations manager</small></div><MoreHorizontal size={17} /></div>
      <nav className="nav" aria-label="Main navigation">
        <NavItem icon={<SquareKanban size={18} />} label="Overview" active={view === 'overview'} onClick={() => { setView('overview'); setSidebar(false) }} />
        <NavItem icon={<FilePlus2 size={18} />} label="New proposal" active={view === 'new'} onClick={() => { setView('new'); setSidebar(false) }} />
        <NavItem icon={<ClipboardList size={18} />} label="Proposals" count="12" active={view === 'proposals'} onClick={() => { setView('proposals'); setSidebar(false) }} />
        <NavItem icon={<Leaf size={18} />} label="Pricing catalog" active={view === 'catalog'} onClick={() => { setView('catalog'); setSidebar(false) }} />
        <NavItem icon={<Bell size={18} />} label="Activity" count="3" active={view === 'activity'} onClick={() => { setView('activity'); setSidebar(false) }} />
      </nav>
      <div className="sidebar-bottom"><div className="secure"><ShieldCheck size={16} /><span><b>Audit trail active</b><small>Every action is logged</small></span></div><NavItem icon={<Settings2 size={18} />} label="Settings" active={false} onClick={() => {}} /></div>
    </aside>
    {sidebar && <button className="scrim" onClick={() => setSidebar(false)} aria-label="Close navigation" />}
    <main className="main-content">
      <header className="topbar"><button className="mobile-menu" onClick={() => setSidebar(true)} aria-label="Open menu"><Menu size={20} /></button><div className="crumb">Workspace <span>/</span> {view === 'overview' ? 'Overview' : view[0].toUpperCase() + view.slice(1)}</div><div className="top-actions"><div className="search"><Search size={16} /><input placeholder="Search proposals" aria-label="Search proposals" /></div><button className="icon-button" aria-label="Notifications"><Bell size={18} /><i /></button><span className="top-avatar">JM</span></div></header>
      {view === 'new' ? <NewProposal name={name} setName={setName} address={address} setAddress={setAddress} notes={notes} setNotes={setNotes} demo={() => { setName('Martinez Residence'); setAddress('1842 Garden Ridge, Austin TX'); setNotes(demoNotes) }} submit={createProposal} busy={busy} created={created} message={message} workflowStatus={workflowStatus} approve={() => advanceWorkflow('APPROVED')} send={() => advanceWorkflow('SENT')} /> : <Overview view={view} goNew={() => setView('new')} />}
    </main>
  </div>
}
function NavItem({ icon, label, count, active, onClick }: { icon: React.ReactNode; label: string; count?: string; active: boolean; onClick: () => void }) { return <button className={`nav-item ${active ? 'active' : ''}`} onClick={onClick}>{icon}<span>{label}</span>{count && <em>{count}</em>}</button> }
function Overview({ view, goNew }: { view: View; goNew: () => void }) { const title = view === 'overview' ? 'Good morning, Jordan' : view === 'proposals' ? 'Proposals' : view === 'catalog' ? 'Pricing catalog' : 'Activity log'; return <section className="page"><div className="page-heading"><div><p className="eyebrow">{view === 'overview' ? 'MONDAY, SEPTEMBER 1, 2026' : 'WORKSPACE'}</p><h1>{title}</h1><p className="subhead">{view === 'overview' ? 'Here is what needs your attention today.' : 'Keep every project moving with a clear, auditable workflow.'}</p></div><button className="primary-button" onClick={goNew}><FilePlus2 size={17} /> New proposal</button></div>{view === 'overview' && <><div className="metric-grid"><Metric label="Active pipeline" value="$28,640" change="+18.4%" note="vs. last month" /><Metric label="Needs your review" value="4" change="2 urgent" note="across all projects" warning /><Metric label="Approved this month" value="7" change="+$31,200" note="in proposal value" /><Metric label="Sent to clients" value="9" change="75%" note="approval → sent" /></div><div className="content-grid"><section className="panel recent-panel"><div className="panel-heading"><div><h2>Recent proposals</h2><p>Latest movement across your workspace</p></div><button className="text-button" onClick={() => {}}>View all <ArrowUpRight size={15} /></button></div><div className="proposal-list">{recent.map((item) => <div className="proposal-row" key={item.name}><div className="project-icon"><Leaf size={18} /></div><div className="project-name"><b>{item.name}</b><span>{item.address}</span></div><span className={`status ${item.tone}`}>{item.status}</span><strong>{item.total}</strong><button className="row-more" aria-label={`More options for ${item.name}`}><MoreHorizontal size={17} /></button></div>)}</div></section><section className="panel insight-panel"><div className="ai-badge"><Sparkles size={15} /> COPILOT INSIGHT</div><h2>Two proposals are waiting on you.</h2><p>Review the evidence and assumptions before approving. Greenscape Pro keeps humans in control of every client-facing decision.</p><button className="secondary-button">Open review queue <ArrowUpRight size={15} /></button><div className="insight-line"><span className="pulse" /> AI analysis is operational</div></section></div><div className="run-strip"><div className="run-icon"><Sparkles size={18} /></div><div><b>Proposal Copilot is ready</b><span>Turn site-walk notes into a reviewable scope in minutes.</span></div><button onClick={goNew}>Start from notes <ArrowUpRight size={15} /></button></div></>}</section> }
function Metric({ label, value, change, note, warning }: { label: string; value: string; change: string; note: string; warning?: boolean }) { return <div className="metric"><span>{label}</span><b>{value}</b><div><strong className={warning ? 'warn' : ''}>{change}</strong> <small>{note}</small></div></div> }
function NewProposal({ name, setName, address, setAddress, notes, setNotes, demo, submit, busy, created, message, workflowStatus, approve, send }: any) { return <section className="page narrow-page"><div className="page-heading"><div><p className="eyebrow">NEW WORKFLOW</p><h1>Start a proposal</h1><p className="subhead">Capture the site walk. Copilot handles the first pass.</p></div><span className="draft-label">DRAFT</span></div><div className="stepper"><span className="step active"><i>1</i> Site walk</span><span className="step"><i>2</i> AI analysis</span><span className="step"><i>3</i> Human review</span><span className="step"><i>4</i> Send</span></div><div className="form-panel"><div className="form-heading"><div><h2>Project details</h2><p>Who is this proposal for?</p></div><button className="demo-button" onClick={demo}><Sparkles size={15} /> Load demo project</button></div><div className="form-grid"><label>Customer name<input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Martinez Residence" /></label><label>Site address<input value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Street, city, state" /></label></div><label>Site-walk notes<textarea value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Describe what you saw, what the customer asked for, existing conditions, measurements, materials, and anything that should be preserved..." /><span className="char-count">{notes.length} characters · Be specific. Copilot will cite your notes.</span></label><div className="form-footer"><span className="privacy"><ShieldCheck size={15} /> Notes stay inside your workspace</span><button className="primary-button" onClick={submit} disabled={busy}>{busy ? 'Saving draft…' : created ? 'Draft saved' : 'Save & analyze'} <ArrowUpRight size={16} /></button></div>{message && <p className="form-message">{message}</p>}</div><div className="guardrail-note"><ShieldCheck size={18} /><div><b>Human approval is required</b><span>AI can suggest scope and quantities, but nothing is priced, approved, or sent without your review.</span></div></div></section> }
