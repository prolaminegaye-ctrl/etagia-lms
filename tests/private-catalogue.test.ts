import { beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
const { identity, reader }=vi.hoisted(()=>({identity:vi.fn(),reader:vi.fn()}))
vi.mock('@/lib/serverAuth',()=>({identiteDeLaRequete:identity}))
vi.mock('@/lib/equipe/access',()=>({isTeamReader:reader}))
import { GET } from '@/app/api/catalogue-private/[slug]/route'
import { buildPrivateCatalogueFrame, isPrivateCatalogueSlug } from '@/lib/private-catalogue'
import { modules, externalLinks } from '@/lib/catalogue-modules'
const route=(slug='sciences-education-ia')=>GET(new NextRequest('https://etagia-academie.com/api/catalogue-private/'+slug),{params:Promise.resolve({slug})})
const account=(status?:string)=>({id:'person',email:'member@example.test',owner:false,client:{from:vi.fn(()=>({select:()=>({eq:()=>({maybeSingle:async()=>({data:status?{status}:null,error:null})})})})),functions:{invoke:vi.fn(async()=>({data:{gzip:'nope'},error:null}))}}})
beforeEach(()=>{identity.mockReset();reader.mockReset()})
describe('Private catalogue fail closed',()=>{
 it('refuses unknown slugs before access',async()=>{expect((await route('unknown')).status).toBe(404);expect(identity).not.toHaveBeenCalled();expect(isPrivateCatalogueSlug('__proto__')).toBe(false)})
 it('refuses anonymous',async()=>{identity.mockResolvedValue(null);const r=await route();expect(r.status).toBe(401);expect(r.headers.get('cache-control')).toContain('no-store')})
 it('refuses ordinary or denied members',async()=>{for(const status of [undefined,'denied','pending']){const a=account(status);identity.mockResolvedValue(a);reader.mockResolvedValue(false);expect((await route()).status).toBe(403);expect(a.client.functions.invoke).not.toHaveBeenCalled()}})
 it('active readers may fetch but bad payload is refused; no catalogue row required',async()=>{const a=account();identity.mockResolvedValue(a);reader.mockResolvedValue(true);expect((await route()).status).toBe(503);expect(a.client.from).not.toHaveBeenCalled();expect(a.client.functions.invoke).toHaveBeenCalledOnce()})
 it('approved users may fetch; invalid content never served',async()=>{const a=account('approved');identity.mockResolvedValue(a);reader.mockResolvedValue(false);expect((await route()).status).toBe(503);expect(a.client.functions.invoke).toHaveBeenCalledOnce()})
 it('isolates documents and state and escapes injected value',()=>{const frame=buildPrivateCatalogueFrame('<!doctype html><html><head></head><body></body></html>','key','</script><script>evil()</script>','channel');expect(frame).toContain("connect-src 'none'");expect(frame).toContain('etagia-private-course-progress');expect(frame).not.toContain('</script><script>evil()');expect(frame).toContain('\\u003c')})
 it('keeps 15 catalogue entries, changes only the two Vercel links',()=>{expect(modules).toHaveLength(15);expect(externalLinks['sciences-education-ia']).toBe('/catalogue-ia/ouvrir/sciences-education-ia');expect(externalLinks['conseil-formation-employabilite-ia']).toBe('/catalogue-ia/ouvrir/conseil-formation-employabilite-ia')})
})
