// Les réponses restent sur cet appareil, isolées par compte et parcours.
export function buildUnescoFrame(html: string, key: string, saved: string, channel: string) {
  const clean = (data: string) => JSON.stringify(data).replace(/</g, '\\u003c')
  const head = [
    "<meta http-equiv=\"Content-Security-Policy\" content=\"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; media-src data: blob:; font-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'\">",
    '<style>[aria-label="Choix du parcours"]{display:none!important}</style>',
    '<script>const localStorage=(()=>{const k='+clean(key)+',ch='+clean(channel)+';let v='+clean(saved)+';return {getItem(s){return s===k?v:null},setItem(s,x){if(s!==k)return;v=String(x);parent.postMessage({type:"etagia-unesco-progress",channel:ch,value:v},"*")},removeItem(s){if(s!==k)return;v="";parent.postMessage({type:"etagia-unesco-progress",channel:ch,value:""},"*")}}})();</script>'
  ].join('')
  return html.replace('<head>', () => '<head>' + head)
}
