import { notFound } from 'next/navigation'
import HostingerCataloguePlayer from '@/components/modules/HostingerCataloguePlayer'
import { isHostingerCatalogueSlug } from '@/lib/hostinger-catalogue'
export const metadata = { title:'Formation privée · EtagIA Académie', robots:{index:false,follow:false} }
export default async function Page({params}:{params:Promise<{slug:string}>}) {
  const {slug}=await params
  if(!isHostingerCatalogueSlug(slug)) notFound()
  return <HostingerCataloguePlayer slug={slug}/>
}
