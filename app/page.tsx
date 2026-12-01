'use client'
import { useEffect } from 'react'
import Link from 'next/link'

const TOOLS = [
  'Plans de séance', 'Projets pédagogiques', 'Textes à 3 niveaux', 'Quiz & QCM', "Sujets d'évaluation",
  "Grilles d'évaluation", 'Feedback sur copies', 'Appréciations de bulletin', 'Fiches différenciées',
  'Adaptation de textes', 'Messages aux parents',
]

export default function HomePage() {
  useEffect(() => {
    const io = new IntersectionObserver((es) => {
      es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } })
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' })
    document.querySelectorAll('.rev').forEach(el => io.observe(el))
    return () => io.disconnect()
  }, [])

  return (
    <>
      <style>{`
        html{scroll-behavior:smooth;}
        a{text-decoration:none;}
        a:hover{text-decoration:none;}
        .lp-wrap{max-width:1180px;margin:0 auto;padding:0 28px;}
        .gt{background:var(--grad-signature);-webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;font-style:italic;}
        .eyebrow{font-size:12px;font-weight:800;letter-spacing:.2em;text-transform:uppercase;color:var(--orange-700);display:inline-flex;align-items:center;gap:9px;}
        .eyebrow::before{content:"";width:22px;height:2px;border-radius:2px;background:var(--orange);}
        .eyebrow.c{justify-content:center;}
        .btn{display:inline-flex;align-items:center;justify-content:center;gap:9px;border:none;cursor:pointer;font-family:var(--sans);font-weight:700;border-radius:999px;padding:15px 28px;font-size:15.5px;transition:transform .16s ease,box-shadow .16s ease,background .16s;}
        .btn:hover{transform:translateY(-2px);}
        .btn-primary{background:var(--grad-signature);color:#fff;box-shadow:0 16px 40px rgba(221,94,58,.32);}
        .btn-primary:hover{box-shadow:0 20px 48px rgba(221,94,58,.42);}
        .btn-outline{background:rgba(255,255,255,.7);color:var(--ink);border:1.5px solid var(--line);backdrop-filter:blur(6px);}
        .btn-outline:hover{border-color:var(--gold);background:#fff;}
        .btn-white{background:#fff;color:var(--orange-700);box-shadow:0 14px 34px rgba(0,0,0,.16);}
        .btn-glass{background:rgba(255,255,255,.16);color:#fff;border:1.5px solid rgba(255,255,255,.45);}
        .btn-sm{padding:10px 20px;font-size:14px;}
        /* Bandeau institutionnel */
        .topbar{background:var(--ink);color:rgba(255,255,255,.82);font-size:12.5px;font-weight:600;letter-spacing:.02em;}
        .topbar .lp-wrap{display:flex;justify-content:space-between;align-items:center;height:36px;gap:16px;}
        .topbar a{color:var(--gold-300);font-weight:700;}
        /* Navigation */
        .nav{position:sticky;top:0;z-index:50;background:rgba(250,246,238,.88);backdrop-filter:blur(14px);border-bottom:1px solid var(--line-soft);}
        .nav-in{display:flex;align-items:center;justify-content:space-between;height:74px;gap:20px;}
        .brand{display:flex;align-items:center;gap:12px;color:var(--ink);}
        .brand .wm{font-family:var(--serif);font-size:22px;font-weight:700;letter-spacing:-.02em;line-height:1;}
        .brand .sb{font-size:9px;font-weight:800;letter-spacing:.2em;text-transform:uppercase;color:var(--ink-mut);margin-top:3px;}
        .nav-links{display:flex;gap:28px;}
        .nav-links a{font-size:14.5px;font-weight:600;color:var(--ink-mut);}
        .nav-links a:hover{color:var(--ink);}
        .nav-cta{display:flex;align-items:center;gap:16px;}
        .nav-cta .login{font-size:14.5px;font-weight:700;color:var(--ink);}
        /* Hero */
        .hero{position:relative;overflow:hidden;padding:76px 0 90px;}
        .hero::before{content:"";position:absolute;inset:0;background:
          radial-gradient(600px 400px at 8% -5%,rgba(249,199,90,.42),transparent 70%),
          radial-gradient(520px 380px at 96% 8%,rgba(240,137,74,.30),transparent 70%),
          radial-gradient(480px 360px at 55% 110%,rgba(22,196,188,.20),transparent 70%);}
        .hero-grid{position:relative;display:grid;grid-template-columns:1.05fr .95fr;gap:56px;align-items:center;}
        .pill{display:inline-flex;align-items:center;gap:10px;background:#fff;border:1px solid var(--line);border-radius:999px;padding:6px 16px 6px 6px;box-shadow:var(--sh-1);font-size:13px;font-weight:600;color:var(--ink-mut);margin-bottom:26px;}
        .pill b{background:var(--grad-ia);color:#fff;font-size:11px;letter-spacing:.06em;padding:4px 11px;border-radius:999px;}
        .hero h1{font-size:clamp(40px,5.2vw,66px);line-height:1.02;letter-spacing:-.03em;font-weight:600;}
        .hero .lead{margin-top:24px;font-size:19px;color:var(--ink-mut);line-height:1.6;max-width:36ch;}
        .cta-row{display:flex;gap:14px;margin-top:34px;flex-wrap:wrap;}
        .reassure{margin-top:20px;display:flex;gap:20px;flex-wrap:wrap;font-size:13px;font-weight:600;color:var(--ink-mut);}
        .reassure span::before{content:"✓ ";color:var(--turq-700);font-weight:900;}
        /* Mock produit */
        .mock{position:relative;}
        .mock-card{background:#fff;border:1px solid var(--line);border-radius:28px;box-shadow:var(--sh-3);overflow:hidden;}
        .mock-top{background:var(--grad-ia);color:#fff;padding:16px 20px;display:flex;align-items:center;gap:12px;}
        .mock-top .ic{width:36px;height:36px;border-radius:11px;background:rgba(255,255,255,.22);display:grid;place-items:center;font-size:18px;}
        .mock-top b{font-family:var(--serif);font-size:17px;font-weight:600;display:block;line-height:1.1;}
        .mock-top small{font-size:10px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;opacity:.85;}
        .mock-body{padding:18px;}
        .chips{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px;}
        .chip{font-size:12px;font-weight:700;padding:6px 12px;border-radius:999px;background:var(--gold-50);color:var(--gold-900);border:1px solid var(--gold-100);}
        .chip.on{background:var(--grad-signature);color:#fff;border-color:transparent;}
        .q{border:1px solid var(--line);border-radius:16px;padding:14px 16px;}
        .q p{font-weight:700;font-size:14px;line-height:1.5;margin-bottom:10px;}
        .opt{font-size:13px;padding:8px 12px;border-radius:10px;border:1.5px solid var(--line);margin-bottom:6px;color:var(--ink-mut);}
        .opt.ok{border-color:var(--turq);background:var(--turq-50);color:var(--turq-900);font-weight:700;}
        .float{position:absolute;background:#fff;border:1px solid var(--line);border-radius:18px;box-shadow:var(--sh-2);padding:12px 16px;font-size:13px;max-width:250px;line-height:1.45;}
        .float.f1{bottom:-26px;left:-34px;}
        .float.f2{top:-20px;right:-16px;display:flex;align-items:center;gap:10px;font-weight:700;}
        .float .tag{display:block;font-size:10px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:var(--turq-700);margin-bottom:3px;}
        /* Valeurs */
        .values{background:#fff;border-top:1px solid var(--line);border-bottom:1px solid var(--line);}
        .values .lp-wrap{display:grid;grid-template-columns:repeat(4,1fr);gap:24px;padding-top:30px;padding-bottom:30px;}
        .val{display:flex;gap:12px;align-items:flex-start;}
        .val i{font-style:normal;width:42px;height:42px;border-radius:12px;background:var(--gold-50);display:grid;place-items:center;font-size:20px;flex-shrink:0;}
        .val b{display:block;font-size:14.5px;}
        .val span{font-size:13px;color:var(--ink-mut);line-height:1.45;}
        /* Sections */
        .sec{padding:96px 0;position:relative;}
        .sec-head{text-align:center;max-width:700px;margin:0 auto 56px;}
        .sec-head h2{font-size:clamp(32px,3.8vw,48px);letter-spacing:-.025em;line-height:1.06;margin:16px 0 14px;font-weight:600;}
        .sec-head p{font-size:18px;color:var(--ink-mut);line-height:1.6;}
        .pillars{display:grid;grid-template-columns:repeat(3,1fr);gap:22px;}
        .pillar{background:#fff;border:1px solid var(--line);border-radius:26px;padding:32px 28px;box-shadow:var(--sh-1);position:relative;overflow:hidden;transition:transform .2s,box-shadow .2s;}
        .pillar:hover{transform:translateY(-6px);box-shadow:var(--sh-3);}
        .pillar::before{content:"";position:absolute;top:0;left:0;right:0;height:5px;background:var(--c);}
        .pillar .ic{width:54px;height:54px;border-radius:16px;display:grid;place-items:center;font-size:26px;background:color-mix(in srgb,var(--c) 18%,white);margin-bottom:20px;}
        .pillar h3{font-size:25px;margin-bottom:6px;}
        .pillar .for{font-size:12px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:var(--c);margin-bottom:14px;display:block;}
        .pillar ul{list-style:none;display:grid;gap:12px;margin:18px 0 24px;}
        .pillar li{font-size:14.5px;color:var(--ink-mut);line-height:1.5;padding-left:26px;position:relative;}
        .pillar li::before{content:"✓";position:absolute;left:0;top:0;font-weight:900;color:var(--c);}
        .pillar li b{color:var(--ink);}
        .pillar a.more{font-weight:800;font-size:14.5px;color:var(--c);}
        /* Spotlight */
        .spot{display:grid;grid-template-columns:1fr 1fr;gap:64px;align-items:center;}
        .spot.rev-order .spot-copy{order:2;}
        .spot h2{font-size:clamp(30px,3.4vw,44px);letter-spacing:-.025em;line-height:1.08;margin:14px 0 16px;font-weight:600;}
        .spot p{font-size:17px;color:var(--ink-mut);line-height:1.65;}
        .spot ul{list-style:none;margin:22px 0 28px;display:grid;gap:12px;}
        .spot li{font-size:15px;line-height:1.5;padding-left:28px;position:relative;color:var(--ink);}
        .spot li::before{content:"";position:absolute;left:0;top:4px;width:16px;height:16px;border-radius:50%;background:var(--grad-ia);}
        .alt{background:var(--surface-2);border-top:1px solid var(--line);border-bottom:1px solid var(--line);}
        .chat{background:#fff;border:1px solid var(--line);border-radius:26px;box-shadow:var(--sh-3);padding:22px;display:grid;gap:12px;}
        .bub{max-width:86%;padding:12px 16px;border-radius:18px;font-size:14px;line-height:1.55;}
        .bub.ai{background:var(--gold-50);border:1px solid var(--line);border-bottom-left-radius:4px;}
        .bub.me{background:var(--turq);color:#fff;margin-left:auto;border-bottom-right-radius:4px;}
        .bub small{display:block;font-size:10px;font-weight:800;letter-spacing:.14em;text-transform:uppercase;color:var(--turq-700);margin-bottom:3px;}
        .studio{background:#fff;border:1px solid var(--line);border-radius:26px;box-shadow:var(--sh-3);padding:22px;}
        .studio .src{display:flex;align-items:center;gap:10px;padding:10px 14px;border:1px solid var(--line);border-radius:12px;background:var(--gold-50);font-size:13px;font-weight:700;margin-bottom:14px;}
        .outs{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;}
        .out{border-radius:16px;padding:16px 12px;text-align:center;color:#fff;font-weight:800;font-size:13px;line-height:1.3;}
        .out i{font-style:normal;display:block;font-size:24px;margin-bottom:6px;}
        .tools{display:flex;flex-wrap:wrap;gap:10px;margin:22px 0 28px;}
        .tools span{font-size:13px;font-weight:700;padding:8px 14px;border-radius:999px;background:#fff;border:1px solid var(--line);color:var(--ink);box-shadow:var(--sh-1);}
        /* Approche (bande sombre) */
        .dark{background:var(--ink);color:#fff;overflow:hidden;}
        .dark::before{content:"";position:absolute;inset:0;background:radial-gradient(500px 320px at 90% 0,rgba(244,176,30,.22),transparent 70%),radial-gradient(420px 300px at 0 100%,rgba(15,182,204,.18),transparent 70%);}
        .dark .eyebrow{color:var(--gold-300);}
        .dark .eyebrow::before{background:var(--gold);}
        .dark .sec-head h2{color:#fff;}
        .dark .sec-head p{color:rgba(255,255,255,.72);}
        .tenets{position:relative;display:grid;grid-template-columns:repeat(3,1fr);gap:20px;}
        .tenet{border:1px solid rgba(255,255,255,.14);border-radius:22px;padding:28px;background:rgba(255,255,255,.04);}
        .tenet h3{color:#fff;font-size:21px;margin:14px 0 8px;}
        .tenet p{color:rgba(255,255,255,.72);font-size:14.5px;line-height:1.6;}
        .tenet .n{font-family:var(--serif);font-size:38px;color:var(--gold);line-height:1;font-style:italic;}
        /* CTA final */
        .final{padding:100px 0;}
        .final-in{position:relative;background:var(--grad-signature);border-radius:34px;padding:76px 40px;text-align:center;color:#fff;overflow:hidden;box-shadow:var(--sh-3);}
        .final-in .glow{position:absolute;width:440px;height:440px;border-radius:50%;background:rgba(255,255,255,.16);filter:blur(70px);}
        .final-in .g1{top:-170px;left:-90px;} .final-in .g2{bottom:-190px;right:-70px;}
        .final-in .rel{position:relative;z-index:1;}
        .final-in h2{font-size:clamp(34px,4.4vw,56px);color:#fff;max-width:18ch;margin:0 auto;line-height:1.04;letter-spacing:-.03em;font-weight:600;}
        .final-in p{font-size:18.5px;color:rgba(255,255,255,.94);margin:20px auto 0;max-width:50ch;line-height:1.55;}
        .final-in .cta-row{justify-content:center;}
        .final-in .micro{margin-top:20px;font-size:13px;font-weight:600;color:rgba(255,255,255,.88);}
        /* Pied de page */
        .foot{padding:64px 0 36px;border-top:1px solid var(--line);background:#fff;}
        .foot-grid{display:grid;grid-template-columns:1.5fr 1fr 1fr 1fr;gap:40px;}
        .foot p{font-size:14px;color:var(--ink-mut);max-width:32ch;line-height:1.6;margin-top:14px;}
        .foot h5{font-size:12px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--ink-soft);margin-bottom:16px;}
        .foot ul{list-style:none;display:grid;gap:11px;}
        .foot ul a{font-size:14.5px;color:var(--ink-mut);font-weight:600;}
        .foot ul a:hover{color:var(--ink);}
        .foot-bot{margin-top:46px;padding-top:22px;border-top:1px solid var(--line);display:flex;justify-content:space-between;flex-wrap:wrap;gap:12px;font-size:13px;color:var(--ink-soft);font-weight:600;}
        /* Révélation */
        .rev{opacity:0;transform:translateY(24px);}
        @media (prefers-reduced-motion:no-preference){.rev{transition:opacity .75s cubic-bezier(.2,.7,.2,1),transform .75s cubic-bezier(.2,.7,.2,1);}}
        @media (prefers-reduced-motion:reduce){.rev{opacity:1;transform:none;}}
        .rev.in{opacity:1;transform:none;}
        @media (max-width:980px){
          .nav-links,.topbar .hide-m{display:none;}
          .hero{padding:48px 0 70px;}
          .hero-grid,.spot{grid-template-columns:1fr;gap:48px;}
          .spot.rev-order .spot-copy{order:0;}
          .values .lp-wrap{grid-template-columns:1fr 1fr;}
          .pillars,.tenets{grid-template-columns:1fr;}
          .float.f1{left:-8px;} .float.f2{right:-4px;}
          .foot-grid{grid-template-columns:1fr 1fr;gap:32px;}
          .sec{padding:72px 0;}
          .nav-cta .login{display:none;}
        }
        @media (max-width:520px){
          .lp-wrap{padding:0 18px;}
          .values .lp-wrap{grid-template-columns:1fr;}
          .outs{grid-template-columns:1fr 1fr;}
          .btn{width:100%;}
          .nav-cta .btn{width:auto;}
        }
      `}</style>

      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <defs>
          <linearGradient id="hp-sig" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#F9C75A" /><stop offset=".5" stopColor="#F0894A" /><stop offset="1" stopColor="#DD5E3A" /></linearGradient>
        </defs>
        <symbol id="hp-mark" viewBox="0 0 64 64">
          <rect width="64" height="64" rx="18" fill="url(#hp-sig)" />
          <g fill="#fff">
            <rect x="16" y="20" width="7" height="28" rx="3.5" /><rect x="16" y="20" width="25" height="7" rx="3.5" />
            <rect x="16" y="30.5" width="19" height="7" rx="3.5" /><rect x="16" y="41" width="25" height="7" rx="3.5" />
            <circle cx="47" cy="16" r="4.2" />
          </g>
        </symbol>
      </svg>

      {/* Bandeau institutionnel */}
      <div className="topbar">
        <div className="lp-wrap">
          <span>Plateforme d’enseignement numérique · Afrique francophone</span>
          <span className="hide-m">Établissements & institutions : <a href="mailto:admin@etagia-academie.com?subject=Partenariat%20institutionnel">nous contacter</a></span>
        </div>
      </div>

      {/* Navigation */}
      <nav className="nav" aria-label="Navigation principale">
        <div className="lp-wrap nav-in">
          <Link className="brand" href="/" aria-label="EtagIA Académie, accueil">
            <svg width="42" height="42" style={{ filter: 'drop-shadow(0 6px 14px rgba(221,94,58,.30))' }}><use href="#hp-mark" /></svg>
            <div><div className="wm">EtagIA</div><div className="sb">Académie</div></div>
          </Link>
          <div className="nav-links">
            <a href="#plateforme">Plateforme</a>
            <a href="#apprenants">Apprenants</a>
            <a href="#enseignants">Enseignants</a>
            <a href="#direct">Classes en direct</a>
            <Link href="/blog">Blog</Link>
          </div>
          <div className="nav-cta">
            <Link className="login" href="/auth">Se connecter</Link>
            <Link href="/auth" className="btn btn-primary btn-sm">Rejoindre l’Académie</Link>
          </div>
        </div>
      </nav>

      {/* Héros */}
      <header className="hero" id="top">
        <div className="lp-wrap hero-grid">
          <div>
            <div className="pill"><b>NOUVEAU</b><span>Studio d’étude · Tuteur Socratique · Atelier Baobab</span></div>
            <h1>L’éducation africaine, <span className="gt">augmentée</span> par l’intelligence artificielle.</h1>
            <p className="lead">Une académie numérique où chaque apprenant progresse à son rythme et où chaque enseignant gagne des heures — en français, pensée pour la réalité de nos classes.</p>
            <div className="cta-row">
              <Link href="/auth" className="btn btn-primary">Commencer gratuitement →</Link>
              <Link href="/auth" className="btn btn-outline">Je suis enseignant</Link>
            </div>
            <div className="reassure"><span>Gratuit pour démarrer</span><span>Sans carte bancaire</span><span>Accessible sur mobile</span></div>
          </div>

          <div className="mock" aria-hidden="true">
            <div className="mock-card">
              <div className="mock-top"><span className="ic">📓</span><div><b>Studio d’étude</b><small>Vos documents, votre rythme</small></div></div>
              <div className="mock-body">
                <div className="chips"><span className="chip">💬 Discussion</span><span className="chip">📝 Résumé</span><span className="chip on">🎯 Quiz</span><span className="chip">🧭 Carte mentale</span></div>
                <div className="q">
                  <p>Pourquoi la saison des pluies est-elle essentielle pour les cultures vivrières&nbsp;?</p>
                  <div className="opt">A. Elle réduit la température du sol</div>
                  <div className="opt ok">B. Elle apporte l’eau nécessaire à la germination ✓</div>
                  <div className="opt">C. Elle augmente le prix des semences</div>
                </div>
              </div>
            </div>
            <div className="float f1"><span className="tag">Tuteur Socratique</span>Si tu partages 12 sacs de riz entre 3 familles, que remarques-tu&nbsp;?</div>
            <div className="float f2"><span style={{ fontSize: 22 }}>🌳</span>Atelier Baobab</div>
          </div>
        </div>
      </header>

      {/* Engagements */}
      <section className="values" aria-label="Nos engagements">
        <div className="lp-wrap">
          <div className="val"><i>🌍</i><div><b>Pensée pour l’Afrique</b><span>Exemples, monnaie et situations du quotidien local.</span></div></div>
          <div className="val"><i>🧠</i><div><b>L’IA au service du pédagogue</b><span>Elle assiste, l’enseignant décide.</span></div></div>
          <div className="val"><i>📱</i><div><b>Accessible sur mobile</b><span>Conçue pour les écrans et connexions du terrain.</span></div></div>
          <div className="val"><i>🖨️</i><div><b>Utilisable hors ligne</b><span>Tout contenu s’imprime ou s’exporte en PDF.</span></div></div>
        </div>
      </section>

      {/* Trois piliers */}
      <section className="sec" id="plateforme">
        <div className="lp-wrap">
          <div className="sec-head rev">
            <div className="eyebrow c">La plateforme</div>
            <h2>Une seule académie pour <span className="gt">apprendre, enseigner et piloter.</span></h2>
            <p>Des outils pensés ensemble, pour que la technologie reste au service de la pédagogie.</p>
          </div>
          <div className="pillars">
            <article className="pillar rev" style={{ ['--c' as string]: '#0A8797' }}>
              <div className="ic">🎓</div><span className="for">Pour les apprenants</span>
              <h3>Apprendre en profondeur</h3>
              <ul>
                <li><b>Studio d’étude</b> : déposez vos cours, obtenez quiz, cartes mentales et fiches.</li>
                <li><b>Tuteur Socratique</b> : il vous fait trouver, pas copier.</li>
                <li><b>Parcours adaptatif</b> et évaluation diagnostique.</li>
              </ul>
              <a className="more" href="#apprenants">Découvrir l’espace apprenant →</a>
            </article>
            <article className="pillar rev" style={{ ['--c' as string]: '#C94908' }}>
              <div className="ic">🌳</div><span className="for">Pour les enseignants</span>
              <h3>Enseigner avec sérénité</h3>
              <ul>
                <li><b>Atelier Baobab</b> : 11 outils IA pour préparer, évaluer, différencier.</li>
                <li><b>Coach IA vocal</b> : présentation, explication à voix haute, conseils.</li>
                <li><b>Classe virtuelle</b> intégrée pour l’enseignement à distance.</li>
              </ul>
              <a className="more" href="#enseignants">Découvrir l’espace enseignant →</a>
            </article>
            <article className="pillar rev" style={{ ['--c' as string]: '#C28705' }}>
              <div className="ic">🏛️</div><span className="for">Pour les établissements</span>
              <h3>Piloter avec clarté</h3>
              <ul>
                <li><b>Suivi des apprenants</b> et statistiques de progression.</li>
                <li><b>Standards ouverts</b> : SCORM, H5P, LTI pour s’intégrer à l’existant.</li>
                <li><b>Marque blanche</b> : votre identité, vos couleurs.</li>
              </ul>
              <a className="more" href="mailto:admin@etagia-academie.com?subject=Partenariat%20institutionnel">Parler à l’équipe →</a>
            </article>
          </div>
        </div>
      </section>

      {/* Tuteur Socratique */}
      <section className="sec alt" id="apprenants">
        <div className="lp-wrap spot">
          <div className="spot-copy rev">
            <div className="eyebrow">Tuteur Socratique</div>
            <h2>Un tuteur qui apprend à <span className="gt">réfléchir</span>, pas à recopier.</h2>
            <p>Inspiré de la méthode socratique, il pose la bonne question au bon moment, donne des indices progressifs et s’appuie sur des exemples que vous connaissez : le marché, le FCFA, le champ, le car rapide.</p>
            <ul>
              <li>Questions guidées, une étape à la fois</li>
              <li>Indices progressifs, solution détaillée si besoin</li>
              <li>Réponses courtes, adaptées aux connexions lentes</li>
            </ul>
            <Link href="/auth" className="btn btn-primary">Essayer le Tuteur Socratique →</Link>
          </div>
          <div className="chat rev" aria-hidden="true">
            <div className="bub me">Je ne comprends pas les pourcentages.</div>
            <div className="bub ai"><small>Tuteur Socratique</small>Imaginons une vendeuse de tissu au marché qui annonce −20&nbsp;% sur un pagne à 5&nbsp;000&nbsp;FCFA. À ton avis, combien de FCFA vas-tu économiser&nbsp;?</div>
            <div className="bub me">Je dirais 1 000 ?</div>
            <div className="bub ai"><small>Tuteur Socratique</small>Exactement ! Comment as-tu fait pour le trouver aussi vite&nbsp;?</div>
          </div>
        </div>
      </section>

      {/* Studio d'étude */}
      <section className="sec">
        <div className="lp-wrap spot rev-order">
          <div className="spot-copy rev">
            <div className="eyebrow">Studio d’étude</div>
            <h2>Vos documents deviennent un <span className="gt">espace d’apprentissage.</span></h2>
            <p>Déposez un PDF, un polycopié Word ou vos notes. Le Studio répond à vos questions à partir de vos documents, et fabrique tout ce qu’il faut pour réviser.</p>
            <ul>
              <li>Questions-réponses ancrées dans vos sources</li>
              <li>Quiz interactif avec correction expliquée</li>
              <li>Carte mentale, cartes de révision, fiche apprenante</li>
              <li>Export en PDF ou impression en un clic</li>
            </ul>
            <Link href="/auth" className="btn btn-primary">Ouvrir mon Studio →</Link>
          </div>
          <div className="studio rev" aria-hidden="true">
            <div className="src">📕 cours-svt-terminale.pdf <span style={{ marginLeft: 'auto', color: 'var(--turq-700)' }}>✓ analysé</span></div>
            <div className="outs">
              <div className="out" style={{ background: 'var(--grad-ia)' }}><i>🎯</i>Quiz interactif</div>
              <div className="out" style={{ background: 'var(--grad-energie)' }}><i>🧭</i>Carte mentale</div>
              <div className="out" style={{ background: 'var(--grad-signature)' }}><i>📄</i>Fiche à imprimer</div>
              <div className="out" style={{ background: 'linear-gradient(118deg,#7A45FF,#5A27D4)' }}><i>🗂️</i>Cartes mémo</div>
              <div className="out" style={{ background: 'linear-gradient(118deg,#12A596,#0A8797)' }}><i>📝</i>Résumé</div>
              <div className="out" style={{ background: 'linear-gradient(118deg,#F0894A,#C94908)' }}><i>💬</i>Questions</div>
            </div>
          </div>
        </div>
      </section>

      {/* Atelier Baobab + Coach */}
      <section className="sec alt" id="enseignants">
        <div className="lp-wrap">
          <div className="sec-head rev">
            <div className="eyebrow c">Atelier Baobab</div>
            <h2>L’assistant de l’enseignant qui <span className="gt">libère votre temps.</span></h2>
            <p>De la préparation à l’évaluation, onze outils IA calibrés pour les classes nombreuses et les ressources limitées. Vous gardez la main : relire, adapter, imprimer.</p>
          </div>
          <div className="tools rev" style={{ justifyContent: 'center' }}>
            {TOOLS.map(t => <span key={t}>{t}</span>)}
          </div>
          <div style={{ textAlign: 'center' }} className="rev">
            <Link href="/auth" className="btn btn-primary">Découvrir l’Atelier Baobab →</Link>
          </div>
        </div>
      </section>

      {/* Classes en direct */}
      <section className="sec" id="direct">
        <div className="lp-wrap spot">
          <div className="spot-copy rev">
            <div className="eyebrow">Classes en direct</div>
            <h2>Enseigner à distance, <span className="gt">comme en salle.</span></h2>
            <p>Classes virtuelles propulsées par BigBlueButton, la solution open source de référence pour l’enseignement : tableau blanc partagé, sondages, salles de groupe et enregistrement des séances.</p>
            <ul>
              <li>Tableau blanc collaboratif intégré</li>
              <li>Sondages et salles de travail en groupe</li>
              <li>Enregistrement pour les absents ou la révision</li>
            </ul>
            <Link href="/live" className="btn btn-outline">Voir les classes en direct</Link>
          </div>
          <div className="chat rev" aria-hidden="true" style={{ background: 'var(--grad-ia)', color: '#fff', border: 'none' }}>
            <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: '.16em', textTransform: 'uppercase', opacity: .85 }}>● En direct</div>
            <div style={{ fontFamily: 'var(--serif)', fontSize: 26, lineHeight: 1.15 }}>Mathématiques — Terminale S</div>
            <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
              {['🖍 Tableau blanc', '📊 Sondage', '👥 Groupes', '⏺ Enregistrement'].map(x => (
                <span key={x} style={{ background: 'rgba(255,255,255,.18)', border: '1px solid rgba(255,255,255,.3)', borderRadius: 999, padding: '7px 14px', fontSize: 13, fontWeight: 700 }}>{x}</span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Approche */}
      <section className="sec dark" id="approche">
        <div className="lp-wrap" style={{ position: 'relative' }}>
          <div className="sec-head rev">
            <div className="eyebrow c">Notre approche</div>
            <h2>Une IA responsable, <span className="gt">au service de l’humain.</span></h2>
            <p>Nous croyons que l’intelligence artificielle doit renforcer l’autorité pédagogique de l’enseignant et l’autonomie de l’apprenant, jamais les remplacer.</p>
          </div>
          <div className="tenets">
            <div className="tenet rev"><div className="n">01</div><h3>L’humain décide</h3><p>Chaque contenu généré est un brouillon à relire, corriger et adapter par l’enseignant.</p></div>
            <div className="tenet rev"><div className="n">02</div><h3>Ancrée dans le réel local</h3><p>Exemples, monnaie, programmes et situations du quotidien d’Afrique francophone.</p></div>
            <div className="tenet rev"><div className="n">03</div><h3>Données respectées</h3><p>Dans le Studio d’étude, vos documents ne sont pas conservés : ils servent le temps de la réponse.</p></div>
          </div>
        </div>
      </section>

      {/* CTA final */}
      <section className="final">
        <div className="lp-wrap">
          <div className="final-in rev">
            <div className="glow g1" /><div className="glow g2" />
            <div className="rel">
              <h2>Donnez à l’éducation les moyens de son ambition.</h2>
              <p>Rejoignez EtagIA Académie : créez votre compte en une minute et découvrez l’espace apprenant ou enseignant.</p>
              <div className="cta-row">
                <Link href="/auth" className="btn btn-white">Créer mon compte gratuit →</Link>
                <a href="mailto:admin@etagia-academie.com?subject=Partenariat%20institutionnel" className="btn btn-glass">Équipe institutionnelle</a>
              </div>
              <div className="micro">Gratuit pour démarrer · Sans carte bancaire · Accès immédiat</div>
            </div>
          </div>
        </div>
      </section>

      {/* Pied de page */}
      <footer className="foot">
        <div className="lp-wrap">
          <div className="foot-grid">
            <div>
              <Link className="brand" href="/"><svg width="40" height="40"><use href="#hp-mark" /></svg><div><div className="wm">EtagIA</div><div className="sb">Académie</div></div></Link>
              <p>L’académie numérique qui allie intelligence artificielle et excellence pédagogique en Afrique francophone.</p>
            </div>
            <div><h5>Apprenants</h5><ul><li><Link href="/cours">Mes cours</Link></li><li><Link href="/apprenant/studio">Studio d’étude</Link></li><li><Link href="/tutor">Tuteur Socratique</Link></li><li><Link href="/live">Classes en direct</Link></li></ul></div>
            <div><h5>Enseignants</h5><ul><li><Link href="/formateur/outils-ia">Atelier Baobab</Link></li><li><Link href="/formateur/mes-cours">Mes cours</Link></li><li><Link href="/formateur">Espace formateur</Link></li></ul></div>
            <div><h5>Académie</h5><ul><li><Link href="/blog">Blog</Link></li><li><Link href="/guide">Guide</Link></li><li><a href="mailto:admin@etagia-academie.com">Contact</a></li><li><Link href="/auth">Se connecter</Link></li></ul></div>
          </div>
          <div className="foot-bot">
            <span>© 2026 EtagIA Académie. Tous droits réservés.</span>
            <span>Conçu pour l’Afrique francophone 🌍</span>
          </div>
        </div>
      </footer>
    </>
  )
}
