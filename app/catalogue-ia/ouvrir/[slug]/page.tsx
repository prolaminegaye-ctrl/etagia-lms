import { notFound } from 'next/navigation'
import PrivateCataloguePlayer from '@/components/modules/PrivateCataloguePlayer'
import { isPrivateCatalogueSlug } from '@/lib/private-catalogue'
export const metadata = { title:'Formation privée · EtagIA Académie', robots:{index:false,follow:false} }
export default async function Page({params}:{params:Promise<{slug:string}>}) {
  const {slug}=await params
  if(!isPrivateCatalogueSlug(slug)) notFound()
  return <PrivateCataloguePlayer slug={slug}/>
}
