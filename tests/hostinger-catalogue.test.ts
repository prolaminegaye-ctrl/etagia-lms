import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { createHash } from 'node:crypto'
import { gzipSync } from 'node:zlib'
const { identity, reader }=vi.hoisted(()=>({identity:vi.fn(),reader:vi.fn()}))
vi.mock('@/lib/serverAuth',()=>({identiteDeLaRequete:identity}))
vi.mock('@/lib/equipe/access',()=>({isTeamReader:reader}))
import { GET } from '@/app/api/catalogue-hostinger/[slug]/route'
import { buildHostingerCatalogueFrame, isHostingerCatalogueSlug, hostingerCatalogue } from '@/lib/hostinger-catalogue'
import { modules, externalLinks } from '@/lib/catalogue-modules'
const route=(slug='comprendre-ia')=>GET(new NextRequest('https://etagia-academie.com/api/catalogue-hostinger/'+slug),{params:Promise.resolve({slug})})
const account=(status?:string)=>({id:'person',email:'member@example.test',owner:false,client:{from:vi.fn(()=>({select:()=>({eq:()=>({maybeSingle:async()=>({data:status?{status}:null,error:null})})})})),functions:{invoke:vi.fn(async()=>({data:{gzip:'nope'},error:null}))}}})
beforeEach(()=>{identity.mockReset();reader.mockReset()})
describe('Private catalogue fail closed',()=>{
 it('refuses unknown slugs before access',async()=>{expect((await route('unknown')).status).toBe(404);expect(identity).not.toHaveBeenCalled();expect(isHostingerCatalogueSlug('__proto__')).toBe(false)})
 it('refuses anonymous',async()=>{identity.mockResolvedValue(null);const r=await route();expect(r.status).toBe(401);expect(r.headers.get('cache-control')).toContain('no-store')})
 it('refuses ordinary or denied members',async()=>{for(const status of [undefined,'denied','pending']){const a=account(status);identity.mockResolvedValue(a);reader.mockResolvedValue(false);expect((await route()).status).toBe(403);expect(a.client.functions.invoke).not.toHaveBeenCalled()}})
 it('active readers may fetch but bad payload is refused; no catalogue row required',async()=>{const a=account();identity.mockResolvedValue(a);reader.mockResolvedValue(true);expect((await route()).status).toBe(503);expect(a.client.from).not.toHaveBeenCalled();expect(a.client.functions.invoke).toHaveBeenCalledOnce()})
 it('approved users may fetch; invalid content never served',async()=>{const a=account('approved');identity.mockResolvedValue(a);reader.mockResolvedValue(false);expect((await route()).status).toBe(503);expect(a.client.functions.invoke).toHaveBeenCalledOnce()})
 it('serves verified course bytes to an active reader only',async()=>{
  const config=hostingerCatalogue['comprendre-ia'], original={...config}, sample=Buffer.from('<!doctype html><html><head></head><body>Fixture</body></html>'), packed=gzipSync(sample)
  const accountFixture={id:'12345678-1234-1234-1234-123456789012',email:'member@example.test',owner:false,client:{from:vi.fn(),functions:{invoke:vi.fn(async()=>({data:{gzip:packed.toString('base64')},error:null}))}}}
  Object.assign(config,{bytes:sample.length,sha256:createHash('sha256').update(sample).digest('hex')})
  try {identity.mockResolvedValue(accountFixture);reader.mockResolvedValue(true);const r=await route();expect(r.status).toBe(200);expect(r.headers.get('x-etagia-storage-scope')).toBe(accountFixture.id);expect(r.headers.get('cache-control')).toContain('no-store');expect(Buffer.from(await r.arrayBuffer())).toEqual(packed);expect(accountFixture.client.from).not.toHaveBeenCalled()} finally{Object.assign(config,original)}
 })
 it('isolates documents and state and escapes injected value',()=>{const frame=buildHostingerCatalogueFrame('<!doctype html><html><head></head><body></body></html>','key','</script><script>evil()</script>','channel');expect(frame).toContain("connect-src 'none'");expect(frame).toContain('etagia-hostinger-course-progress');expect(frame).not.toContain('</script><script>evil()');expect(frame).toContain('\\u003c')})
 it('keeps all 15 cards, relinks exactly the 9 provided Hostinger courses',()=>{expect(modules).toHaveLength(15);expect(Object.keys(hostingerCatalogue)).toHaveLength(9);for(const slug of Object.keys(hostingerCatalogue)){expect(externalLinks['formations/'+slug]).toBe('/catalogue-ia/formation/'+slug)}expect(externalLinks['conseil-formation-employabilite-ia']).toBe('https://parcours-conseil-formation-ia-lamine-s-projects1.vercel.app/');expect(externalLinks['sciences-education-ia']).toBe('https://parcours-sciences-education-ia-lamine-s-projects1.vercel.app/');for(const slug of ['parcours-ia-2h','masterclass-ia','defi-ia'])expect(externalLinks[slug]).toBeUndefined()})
})
