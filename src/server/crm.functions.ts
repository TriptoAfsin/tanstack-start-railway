import { createServerFn } from '@tanstack/react-start'
import { and, asc, count, desc, eq, gte, inArray, notInArray, sql, sum } from 'drizzle-orm'
import { DEAL_STAGES, companyInput, contactInput, dealInput, idInput } from '~/lib/crm'
import { getDb, schema } from './db.server'
import { requireUser } from './middleware'

// Server functions: type-safe RPCs. Their bodies (and every *.server.ts import) are compiled out of the
// browser bundle and replaced with a fetch call. Every one here goes through requireUser.

const { activities, companies, contacts, deals, user } = schema

async function logActivity(actorId: string, text: string) {
  await getDb().insert(activities).values({ actorId, text })
}

function notFound(what: string): never {
  throw new Error(`That ${what} no longer exists. It may have been deleted.`)
}

// ---- Dashboard -------------------------------------------------------------

export const getDashboard = createServerFn({ method: 'GET' })
  .middleware([requireUser])
  .handler(async () => {
    const db = getDb()
    const monthStart = new Date()
    monthStart.setUTCDate(1)
    monthStart.setUTCHours(0, 0, 0, 0)

    const [[open], [won], [people], byStage, recent] = await Promise.all([
      db
        .select({ total: sum(deals.valueCents).mapWith(Number), n: count() })
        .from(deals)
        .where(notInArray(deals.stage, ['won', 'lost'])),
      db
        .select({ total: sum(deals.valueCents).mapWith(Number), n: count() })
        .from(deals)
        .where(and(eq(deals.stage, 'won'), gte(deals.closedAt, monthStart))),
      db.select({ n: count() }).from(contacts),
      db
        .select({ stage: deals.stage, total: sum(deals.valueCents).mapWith(Number), n: count() })
        .from(deals)
        .where(notInArray(deals.stage, ['won', 'lost']))
        .groupBy(deals.stage),
      db
        .select({ id: activities.id, text: activities.text, createdAt: activities.createdAt, actor: user.name })
        .from(activities)
        .leftJoin(user, eq(user.id, activities.actorId))
        .orderBy(desc(activities.createdAt))
        .limit(6),
    ])

    const openStages = DEAL_STAGES.filter((s) => s !== 'won' && s !== 'lost')
    return {
      openCents: open.total ?? 0,
      openCount: open.n,
      wonCents: won.total ?? 0,
      wonCount: won.n,
      contactCount: people.n,
      pipeline: openStages.map((stage) => {
        const row = byStage.find((r) => r.stage === stage)
        return { stage, cents: row?.total ?? 0, count: row?.n ?? 0 }
      }),
      recent: recent.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() })),
    }
  })

// ---- Companies -------------------------------------------------------------

export const listCompanies = createServerFn({ method: 'GET' })
  .middleware([requireUser])
  .handler(async () => {
    const db = getDb()
    const rows = await db
      .select({
        id: companies.id,
        name: companies.name,
        domain: companies.domain,
        createdAt: companies.createdAt,
        contactCount: sql<number>`(select count(*)::int from ${contacts} where ${contacts.companyId} = ${companies.id})`,
        openCents: sql<number>`(select coalesce(sum(${deals.valueCents}), 0)::int from ${deals} where ${deals.companyId} = ${companies.id} and ${deals.stage} not in ('won','lost'))`,
      })
      .from(companies)
      .orderBy(asc(companies.name))
    return rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }))
  })

export const createCompany = createServerFn({ method: 'POST' })
  .middleware([requireUser])
  .validator(companyInput)
  .handler(async ({ data, context }) => {
    const [row] = await getDb().insert(companies).values(data).returning({ id: companies.id })
    await logActivity(context.user.id, `Added company ${data.name}`)
    return row
  })

export const updateCompany = createServerFn({ method: 'POST' })
  .middleware([requireUser])
  .validator(companyInput.extend(idInput.shape))
  .handler(async ({ data: { id, ...values }, context }) => {
    const [row] = await getDb()
      .update(companies)
      .set({ ...values, updatedAt: new Date() })
      .where(eq(companies.id, id))
      .returning({ id: companies.id })
    if (!row) notFound('company')
    await logActivity(context.user.id, `Updated company ${values.name}`)
    return row
  })

export const deleteCompany = createServerFn({ method: 'POST' })
  .middleware([requireUser])
  .validator(idInput)
  .handler(async ({ data, context }) => {
    const [row] = await getDb().delete(companies).where(eq(companies.id, data.id)).returning({ name: companies.name })
    if (!row) notFound('company')
    await logActivity(context.user.id, `Deleted company ${row.name}`)
    return { ok: true }
  })

// ---- Contacts --------------------------------------------------------------

export const listContacts = createServerFn({ method: 'GET' })
  .middleware([requireUser])
  .handler(async () => {
    const db = getDb()
    const rows = await db
      .select({
        id: contacts.id,
        name: contacts.name,
        email: contacts.email,
        phone: contacts.phone,
        title: contacts.title,
        companyId: contacts.companyId,
        company: companies.name,
        owner: user.name,
        createdAt: contacts.createdAt,
      })
      .from(contacts)
      .leftJoin(companies, eq(companies.id, contacts.companyId))
      .leftJoin(user, eq(user.id, contacts.ownerId))
      .orderBy(desc(contacts.createdAt))

    // Each contact's most advanced open deal, for the stage and value columns.
    const ids = rows.map((r) => r.id)
    const contactDeals = ids.length
      ? await db
          .select({ contactId: deals.contactId, stage: deals.stage, valueCents: deals.valueCents })
          .from(deals)
          .where(inArray(deals.contactId, ids))
      : []
    const rank = (s: string) => DEAL_STAGES.indexOf(s as (typeof DEAL_STAGES)[number])
    return rows.map((r) => {
      const mine = contactDeals.filter((d) => d.contactId === r.id).sort((a, b) => rank(b.stage) - rank(a.stage))
      const top = mine.find((d) => d.stage !== 'lost') ?? mine[0]
      return {
        ...r,
        createdAt: r.createdAt.toISOString(),
        stage: top?.stage ?? null,
        valueCents: mine.filter((d) => d.stage !== 'lost').reduce((n, d) => n + d.valueCents, 0),
      }
    })
  })

export const createContact = createServerFn({ method: 'POST' })
  .middleware([requireUser])
  .validator(contactInput)
  .handler(async ({ data, context }) => {
    const [row] = await getDb()
      .insert(contacts)
      .values({ ...data, ownerId: context.user.id })
      .returning({ id: contacts.id })
    await logActivity(context.user.id, `Added ${data.name}`)
    return row
  })

export const updateContact = createServerFn({ method: 'POST' })
  .middleware([requireUser])
  .validator(contactInput.extend(idInput.shape))
  .handler(async ({ data: { id, ...values }, context }) => {
    const [row] = await getDb()
      .update(contacts)
      .set({ ...values, updatedAt: new Date() })
      .where(eq(contacts.id, id))
      .returning({ id: contacts.id })
    if (!row) notFound('contact')
    await logActivity(context.user.id, `Updated ${values.name}`)
    return row
  })

export const deleteContact = createServerFn({ method: 'POST' })
  .middleware([requireUser])
  .validator(idInput)
  .handler(async ({ data, context }) => {
    const [row] = await getDb().delete(contacts).where(eq(contacts.id, data.id)).returning({ name: contacts.name })
    if (!row) notFound('contact')
    await logActivity(context.user.id, `Deleted ${row.name}`)
    return { ok: true }
  })

// ---- Deals -----------------------------------------------------------------

export const listDeals = createServerFn({ method: 'GET' })
  .middleware([requireUser])
  .handler(async () => {
    const rows = await getDb()
      .select({
        id: deals.id,
        title: deals.title,
        stage: deals.stage,
        valueCents: deals.valueCents,
        companyId: deals.companyId,
        contactId: deals.contactId,
        company: companies.name,
        contact: contacts.name,
        updatedAt: deals.updatedAt,
      })
      .from(deals)
      .leftJoin(companies, eq(companies.id, deals.companyId))
      .leftJoin(contacts, eq(contacts.id, deals.contactId))
      .orderBy(desc(deals.updatedAt))
    return rows.map((r) => ({ ...r, updatedAt: r.updatedAt.toISOString() }))
  })

const closedAtFor = (stage: string) => (stage === 'won' || stage === 'lost' ? new Date() : null)

export const createDeal = createServerFn({ method: 'POST' })
  .middleware([requireUser])
  .validator(dealInput)
  .handler(async ({ data: { value, ...data }, context }) => {
    const [row] = await getDb()
      .insert(deals)
      .values({ ...data, valueCents: Math.round(value * 100), ownerId: context.user.id, closedAt: closedAtFor(data.stage) })
      .returning({ id: deals.id })
    await logActivity(context.user.id, `Opened deal ${data.title}`)
    return row
  })

export const updateDeal = createServerFn({ method: 'POST' })
  .middleware([requireUser])
  .validator(dealInput.extend(idInput.shape))
  .handler(async ({ data: { id, value, ...data }, context }) => {
    const db = getDb()
    const [before] = await db.select({ stage: deals.stage }).from(deals).where(eq(deals.id, id))
    if (!before) notFound('deal')
    const stageChanged = before.stage !== data.stage
    await db
      .update(deals)
      .set({
        ...data,
        valueCents: Math.round(value * 100),
        updatedAt: new Date(),
        ...(stageChanged ? { closedAt: closedAtFor(data.stage) } : {}),
      })
      .where(eq(deals.id, id))
    await logActivity(
      context.user.id,
      stageChanged ? `Moved ${data.title} to ${data.stage}` : `Updated deal ${data.title}`,
    )
    return { id }
  })

export const deleteDeal = createServerFn({ method: 'POST' })
  .middleware([requireUser])
  .validator(idInput)
  .handler(async ({ data, context }) => {
    const [row] = await getDb().delete(deals).where(eq(deals.id, data.id)).returning({ title: deals.title })
    if (!row) notFound('deal')
    await logActivity(context.user.id, `Deleted deal ${row.title}`)
    return { ok: true }
  })
