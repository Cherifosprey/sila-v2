import { route } from '@/lib/server/portail/api'
import { vueTotal } from '@/lib/server/portail/service'

export const GET = route(['total_admin'], async ({ session }) => vueTotal(session))
