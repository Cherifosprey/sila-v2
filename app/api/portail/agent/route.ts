import { route } from '@/lib/server/portail/api'
import { espaceAgent } from '@/lib/server/portail/service'

export const GET = route(['agent'], async ({ session }) => espaceAgent(session))
