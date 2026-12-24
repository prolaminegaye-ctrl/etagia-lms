export const privateCatalogue = {
  'sciences-education-ia': { title: 'Sciences de l’éducation appliquées à l’IA', storageKey: 'sciences-education-ia.v1', sha256: '2433ca9b7b00ed7ed72a4ff95618b0b78661163c711248ee5ae947d2c53559b9', bytes: 1102019 },
  'conseil-formation-employabilite-ia': { title: 'Conseil en formation, employabilité et IA', storageKey: 'conseil-formation-ia.v1', sha256: '29e75c777f55f0bc2d41cfc8f2ff6b947106bd36e95e71f2e4ca7617c3259658', bytes: 1103706 },
} as const
export type PrivateCatalogueSlug = keyof typeof privateCatalogue
export const isPrivateCatalogueSlug = (slug: string): slug is PrivateCatalogueSlug => Object.hasOwn(privateCatalogue, slug)
export const privateCataloguePath = (slug: PrivateCatalogueSlug) => '/catalogue-ia/ouvrir/' + slug

// Le document est isolé dans une iframe opaque. Les données locales sont séparées par compte et formation.
export function buildPrivateCatalogueFrame(doc: string, key: string, saved: string, channel: string) {
  const clean = (x: string) => JSON.stringify(x).replace(/</g, '\\u003c')
  const code = '<script>const localStorage=(()=>{const k='+clean(key)+',ch='+clean(channel)+';let v='+clean(saved)+';return {getItem(s){return s===k?v:null},setItem(s,x){if(s!==k)return;v=String(x);if(v.length<=700000)parent.postMessage({type:"etagia-private-course-progress",channel:ch,value:v},"*")},removeItem(s){if(s!==k)return;v="";parent.postMessage({type:"etagia-private-course-progress",channel:ch,value:""},"*")}}})();</script>'
  const policy = '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data: blob:; media-src data: blob:; font-src data:; frame-src https://www.youtube-nocookie.com; connect-src \'none\'; base-uri \'none\'; form-action \'none\'">'
  if (!/<head>/i.test(doc)) throw new Error('Document invalide')
  return doc.replace(/<head>/i, () => '<head>' + policy + code)
}
