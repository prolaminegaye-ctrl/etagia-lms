import UnescoV5Player from '@/components/modules/UnescoV5Player'
import { UNESCO_TITLE } from '@/lib/modules/unesco-v5'
export const metadata = { title: UNESCO_TITLE, robots: { index: false, follow: false } }
export default function Page() { return <UnescoV5Player mode="ens" /> }
