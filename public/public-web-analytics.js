// Vercel's HTML integration, limited to anonymous public pageviews.
(() => {
  const origin = 'https://etagia-academie.com';
  const publicPages = new Set([
    '/', '/landing', '/blog', '/guide', '/formation-ia-enseignants-senegal',
    '/revision-eleves-etudiants', '/outils-ia-formateurs', '/demo-atelier-baobab',
  ]);
  const cleanPublicPage = (url) =>
    url.origin === origin && publicPages.has(url.pathname) &&
    !url.search && !url.hash && !url.username && !url.password;

  const safeInitialReferrer = () => {
    if (!document.referrer) return true;
    const url = new URL(document.referrer);
    return url.origin === origin
      ? cleanPublicPage(url)
      : url.protocol === 'https:' && url.pathname === '/' &&
        !url.search && !url.hash && !url.username && !url.password;
  };

  if (!cleanPublicPage(new URL(window.location.href)) || !safeInitialReferrer()) return;
  if (window.va || document.getElementById('etagia-vercel-insights')) return;
  window.va = function () { (window.vaq ||= []).push(arguments); };
  window.va('beforeSend', (event) => {
    try {
      if (event.type !== 'pageview' || !cleanPublicPage(new URL(window.location.href))) return null;
      const url = new URL(event.url, origin);
      if (url.origin !== origin || !publicPages.has(url.pathname)) return null;
      return { type: 'pageview', url: origin + url.pathname };
    } catch {
      return null;
    }
  });

  const script = document.createElement('script');
  script.id = 'etagia-vercel-insights';
  script.src = '/_vercel/insights/script.js';
  script.referrerPolicy = 'origin';
  script.defer = true;
  document.head.appendChild(script);
})();
