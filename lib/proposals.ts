import { z } from 'zod'

export const ProposalStatus = z.enum(['DRAFT', 'ANALYZING', 'NEEDS_REVIEW', 'APPROVED', 'SENT'])
export type ProposalStatus = z.infer<typeof ProposalStatus>

export const proposalInputSchema = z.object({
  customerName: z.string().trim().min(2, 'Customer name is required'),
  customerEmail: z.string().trim().email('Enter a valid email').or(z.literal('')),
  siteAddress: z.string().trim().min(4, 'Site address is required'),
  notes: z.string().trim().min(30, 'Add at least 30 characters of site-walk notes'),
})

export const scopeItemSchema = z.object({
  name: z.string(), description: z.string(), quantity: z.number().positive(), unit: z.string(),
  confidence: z.number().min(0).max(1), evidence: z.string(), needsReview: z.boolean(),
})
export const analysisSchema = z.object({
  summary: z.string(), siteConditions: z.array(z.string()), scope: z.array(scopeItemSchema),
  missingInformation: z.array(z.string()), assumptions: z.array(z.string()), risks: z.array(z.string()), timeline: z.string(),
})

export function calculateLineTotal(quantity: number, unitPrice: number) {
  return Math.round(quantity * unitPrice * 100) / 100
}
export function calculateTotal(items: Array<{ quantity: number; unitPrice: number }>) {
  return Math.round(items.reduce((sum, item) => sum + calculateLineTotal(item.quantity, item.unitPrice), 0) * 100) / 100
}
export function canTransition(from: ProposalStatus, to: ProposalStatus) {
  return ({ DRAFT: ['ANALYZING'], ANALYZING: ['NEEDS_REVIEW', 'DRAFT'], NEEDS_REVIEW: ['APPROVED', 'DRAFT'], APPROVED: ['SENT'], SENT: [] } as Record<ProposalStatus, ProposalStatus[]>)[from].includes(to)
}
