import { z } from 'zod'

// Shared by forms (client) and server functions (server): one source of truth for what's valid.

export const DEAL_STAGES = ['lead', 'qualified', 'proposal', 'won', 'lost'] as const
export type DealStage = (typeof DEAL_STAGES)[number]

export const STAGE_LABEL: Record<DealStage, string> = {
  lead: 'Lead',
  qualified: 'Qualified',
  proposal: 'Proposal',
  won: 'Won',
  lost: 'Lost',
}

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === '' ? null : v))
    .nullable()
    .optional()

const optionalId = z
  .string()
  .transform((v) => (v === '' ? null : v))
  .pipe(z.uuid().nullable())
  .nullable()
  .optional()

export const contactInput = z.object({
  name: z.string().trim().min(1, 'Add a name').max(120),
  email: z
    .string()
    .trim()
    .max(254)
    .transform((v) => (v === '' ? null : v))
    .pipe(z.email('Enter a valid email').nullable())
    .nullable()
    .optional(),
  phone: optionalText(40),
  title: optionalText(120),
  companyId: optionalId,
})
export type ContactInput = z.input<typeof contactInput>

export const companyInput = z.object({
  name: z.string().trim().min(1, 'Add a name').max(120),
  domain: optionalText(253),
})
export type CompanyInput = z.input<typeof companyInput>

export const dealInput = z.object({
  title: z.string().trim().min(1, 'Add a title').max(160),
  stage: z.enum(DEAL_STAGES),
  // Whole currency units in the form; stored as cents.
  value: z.coerce.number<string | number>().min(0, 'Use 0 or more').max(100_000_000),
  companyId: optionalId,
  contactId: optionalId,
})
export type DealInput = z.input<typeof dealInput>

export const idInput = z.object({ id: z.uuid() })

const money = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })
export const formatMoney = (cents: number) => money.format(cents / 100)

const day = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' })
export const formatDay = (iso: string) => day.format(new Date(iso))

export function timeAgo(iso: string, now = Date.now()) {
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000))
  if (s < 60) return 'just now'
  const m = Math.round(s / 60)
  if (m < 60) return `${m}m ago`
  const h = Math.round(m / 60)
  if (h < 24) return `${h}h ago`
  const d = Math.round(h / 24)
  if (d < 30) return `${d}d ago`
  return formatDay(iso)
}
