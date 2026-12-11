import { queryOptions } from '@tanstack/react-query'
import { listTeam } from '~/server/auth.functions'
import { getDashboard, listCompanies, listContacts, listDeals } from '~/server/crm.functions'

// Shared by route loaders (prefetch during SSR) and components (useSuspenseQuery): data is fetched once on the
// server and hydrated in the browser, with no waterfall or refetch.
export const dashboardQuery = () => queryOptions({ queryKey: ['dashboard'], queryFn: () => getDashboard() })
export const contactsQuery = () => queryOptions({ queryKey: ['contacts'], queryFn: () => listContacts() })
export const companiesQuery = () => queryOptions({ queryKey: ['companies'], queryFn: () => listCompanies() })
export const dealsQuery = () => queryOptions({ queryKey: ['deals'], queryFn: () => listDeals() })
export const teamQuery = () => queryOptions({ queryKey: ['team'], queryFn: () => listTeam() })

// Everything a CRM write can change. Mutations invalidate these so every screen stays in step.
export const CRM_KEYS = [['dashboard'], ['contacts'], ['companies'], ['deals']] as const
