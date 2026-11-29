import { route } from '@/lib/server/portail/api'
import { journalTotal } from '@/lib/server/portail/service'

export const GET = route(['total_admin'], async ({ session }) => ({ journal: await journalTotal(session) }))
