export const hostingerCatalogue = {
  "apprendre-avec-ia": {
    "title": "Apprendre avec l’IA, sans perdre son jugement",
    "storageKey": "edpedago_apprenants_gami_v1",
    "sha256": "ffc9b79bb514e7a5318d51bc91fa4898659882bd0c603d277b3f5bb0cc1ae72e",
    "bytes": 484356
  },
  "collaborer-ia": {
    "title": "Collaborer avec l’IA",
    "storageKey": "edpedago_j2_collaborer_v1",
    "sha256": "b812171ac082ccc8925e0b16f522e002b90ba70e701c5c68ec946e97d91302b5",
    "bytes": 193501
  },
  "comprendre-ia": {
    "title": "Comprendre l’IA et savoir lui parler",
    "storageKey": "edpedago_j1_comprendre_v1",
    "sha256": "4d3481e9f25b7154490c42baa166863a48eea4718340390d9b151e4835a013d5",
    "bytes": 194367
  },
  "enseigner-avec-ia": {
    "title": "Enseigner avec l’IA, en gardant la main",
    "storageKey": "edpedago_enseignants_gami_v1",
    "sha256": "71362314fb10e2b0a267a3b0abfa8a2ec4eb275c5be38152a9782e38b8528106",
    "bytes": 503772
  },
  "evaluer-ia": {
    "title": "Évaluer à l’ère de l’IA",
    "storageKey": "edpedago_evaluer_ia_v1",
    "sha256": "2f8da10d97e0f3fd40f26635ce2d1662efcb564b3a43b2b020dd15d3ddf6173a",
    "bytes": 207148
  },
  "gouvernance-charte": {
    "title": "Gouvernance et charte IA",
    "storageKey": "edpedago_j5_gouvernance_v1",
    "sha256": "d0287c83a1d35b665ba3b59547a8fe262f694dd86d27ef78695095ef84c163c3",
    "bytes": 195247
  },
  "ia-au-travail": {
    "title": "L’IA au travail",
    "storageKey": "edpedago_iat_gami_v1",
    "sha256": "6b19bf3d9dae8d05fdb235212d2c006ad589cc53e43d53c2fb9682db36e791ce",
    "bytes": 578961
  },
  "ia-responsable-5h": {
    "title": "IA responsable",
    "storageKey": "edpedago-ia-responsable-5h-v1",
    "sha256": "9f05533fa5e82f9b0f3c31780026bb30775051a6c26a654f31163a026c2b702d",
    "bytes": 132124
  },
  "ingenierie-pedagogique": {
    "title": "Ingénierie pédagogique et supports",
    "storageKey": "edpedago_j3_concevoir_v1",
    "sha256": "5a225dabfe395dfd3c65a055e0a7359143ce88f24a162b8a73f5bb7feddcbb92",
    "bytes": 194366
  }
} as const
export type HostingerCatalogueSlug = keyof typeof hostingerCatalogue
export const isHostingerCatalogueSlug = (slug: string): slug is HostingerCatalogueSlug => Object.hasOwn(hostingerCatalogue, slug)
export const hostingerCataloguePath = (slug: HostingerCatalogueSlug) => "/catalogue-ia/formation/" + slug

// Les documents originaux sont lus uniquement dans une iframe opaque (pas de même origine).
// La persistance est limitée à la clé propre à la formation et à un compte côté parent.
export function buildHostingerCatalogueFrame(doc: string, key: string, saved: string, channel: string) {
  const safe = (x:string) => JSON.stringify(x).replace(/</g, '\\u003c')
  const policy = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline' https://fonts.googleapis.com; img-src data: blob: https://i.ytimg.com; media-src data: blob:; font-src data: https://fonts.gstatic.com; frame-src https://www.youtube-nocookie.com; connect-src 'none'; base-uri 'none'; form-action 'none'">`
  const code = `<script>(()=>{const key=${safe(key)}, channel=${safe(channel)};let value=${safe(saved)}||null;const ephemeral=Object.create(null);const send=(type,value)=>parent.postMessage({type,channel,value},'*');const storage={getItem(k){return k===key?value:(ephemeral[k]??null)},setItem(k,v){const s=String(v);if(k!==key){if(s.length<1024)ephemeral[k]=s;return}if(s.length>700000)return;value=s;send('etagia-hostinger-course-progress',s)},removeItem(k){if(k!==key){delete ephemeral[k];return}value=null;send('etagia-hostinger-course-progress','')}};Object.defineProperty(window,'localStorage',{configurable:true,value:storage});document.addEventListener('click',event=>{const anchor=event.target?.closest?.('a[href="/"]');if(anchor){event.preventDefault();send('etagia-hostinger-back','')}},true);})();</script>`
  if (!/<head>/i.test(doc)) throw new Error('Document invalide')
  // Le bouton de réinitialisation de la formation IA responsable doit recharger
  // le document avec l'état effacé, et non recharger un ancien srcdoc.
  const reset = `parent.postMessage({type:'etagia-hostinger-reload',channel:${safe(channel)},value:''},'*')`
  const body = key==='edpedago-ia-responsable-5h-v1' ? doc.replace(/\blocation\.reload\(\)/g,reset) : doc
  return body.replace(/<head>/i,()=>'<head>'+policy+code)
}
