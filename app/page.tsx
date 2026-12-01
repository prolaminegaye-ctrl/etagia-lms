'use client'
import Link from 'next/link'
import { useEffect } from 'react'
import { ArrowRight, Check, NotebookPen, TreePine, Presentation } from 'lucide-react'

const TOOLS = [
  'Plan de séance', 'Projet pédagogique', 'Texte à 3 niveaux', 'Quiz et QCM', "Sujet d'évaluation",
  "Grille d'évaluation", 'Feedback sur copie', 'Appréciations de bulletin', 'Fiche différenciée',
  'Adaptation de texte', 'Message aux parents',
]

export default function HomePage() {
  useEffect(() => {
    const io = new IntersectionObserver(es => {
      es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target) } })
    }, { threshold: 0.12, rootMargin: '0px 0px -8% 0px' })
    document.querySelectorAll('.rev').forEach(el => io.observe(el))
    return () => io.disconnect()
  }, [])

  return (
    <>
      <style>{`
        html{scroll-behavior:smooth;}
        a{text-decoration:none;} a:hover{text-decoration:none;}
        .wrap{max-width:1200px;margin:0 auto;padding:0 32px;}
        .btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;border:1px solid transparent;cursor:pointer;font-family:var(--sans);font-weight:500;border-radius:10px;padding:12px 20px;font-size:15px;line-height:24px;transition:background-color .15s,border-color .15s,color .15s;}
        .btn:focus-visible,.nav a:focus-visible{outline:2px solid var(--orange);outline-offset:2px;}
        .btn-primary{background:var(--orange);color:#fff;} .btn-primary:hover{background:var(--orange-700);}
        .btn-ghost{background:transparent;color:var(--ink);border-color:var(--line);} .btn-ghost:hover{background:var(--surface);border-color:var(--ink-soft);}
        .btn-light{background:#fff;color:var(--ink);} .btn-light:hover{background:var(--surface-2);}
        .btn-line{background:transparent;color:#fff;border-color:rgba(255,255,255,.3);} .btn-line:hover{border-color:#fff;}
        .mark{position:relative;white-space:nowrap;}
        .mark::after{content:"";position:absolute;left:-1%;right:-1%;bottom:-.12em;height:.26em;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 12' preserveAspectRatio='none'%3E%3Cpath d='M2 8 C 38 2, 78 12, 118 5 S 178 3, 198 7' fill='none' stroke='%23B45309' stroke-width='3' stroke-linecap='round'/%3E%3C/svg%3E") center/100% 100% no-repeat;}
        /* Navigation */
        .nav{position:sticky;top:0;z-index:50;background:rgba(247,245,242,.92);backdrop-filter:blur(12px);border-bottom:1px solid var(--line);}
        .nav-in{display:flex;align-items:center;justify-content:space-between;height:68px;gap:24px;}
        .brand{font-family:var(--serif);font-size:24px;font-weight:600;letter-spacing:-.02em;color:var(--ink);line-height:1;}
        .brand i{font-style:normal;color:var(--orange);}
        .nav-links{display:flex;gap:32px;} .nav-links a{font-size:15px;color:var(--ink-mut);} .nav-links a:hover{color:var(--ink);}
        .nav-cta{display:flex;align-items:center;gap:24px;} .nav-cta .login{font-size:15px;color:var(--ink);font-weight:500;}
        .nav .btn{padding:8px 16px;font-size:14px;}
        /* Héros */
        .hero{padding:80px 0 96px;}
        .hero-grid{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:56px;align-items:center;}
        .hero h1{font-size:clamp(34px,3.9vw,52px);line-height:1.08;letter-spacing:-.025em;font-weight:500;}
        .lead{margin-top:24px;font-size:18px;line-height:1.65;color:var(--ink-mut);max-width:46ch;}
        .cta-row{display:flex;gap:12px;margin-top:32px;flex-wrap:wrap;}
        .note{margin-top:16px;font-size:14px;color:var(--ink-soft);}
        /* Fenêtre produit */
        .win{background:var(--surface);border:1px solid var(--line);border-radius:16px;box-shadow:var(--sh-3);overflow:hidden;}
        .win-bar{display:flex;align-items:center;gap:12px;padding:12px 16px;border-bottom:1px solid var(--line);font-size:13px;color:var(--ink-mut);}
        .win-bar b{font-weight:500;color:var(--ink);}
        .win-src{margin-left:auto;font-variant-numeric:tabular-nums;color:var(--ink-soft);}
        .win-tabs{display:flex;gap:4px;padding:8px 16px;border-bottom:1px solid var(--line-soft);font-size:13px;}
        .win-tabs span{padding:4px 12px;border-radius:8px;color:var(--ink-mut);} .win-tabs .on{background:var(--surface-2);color:var(--ink);font-weight:500;}
        .win svg{display:block;width:100%;height:auto;background:var(--surface);}
        /* Sections */
        .sec{padding:96px 0;}
        .alt{background:var(--surface);border-top:1px solid var(--line);border-bottom:1px solid var(--line);}
        .head{max-width:680px;margin-bottom:48px;}
        .head h2{font-size:clamp(30px,3.4vw,44px);line-height:1.12;letter-spacing:-.02em;font-weight:500;}
        .head p{margin-top:16px;font-size:18px;line-height:1.65;color:var(--ink-mut);}
        .eyebrow{font-size:14px;color:var(--orange-700);font-weight:500;margin-bottom:12px;display:block;}
        .three{display:grid;grid-template-columns:repeat(3,1fr);gap:24px;}
        .card{background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:32px;}
        .card h3{font-size:24px;font-weight:500;margin:16px 0 8px;} .card .who{font-size:14px;color:var(--ink-soft);}
        .card ul,.list{list-style:none;display:grid;gap:12px;margin-top:20px;}
        .card li,.list li{display:flex;gap:12px;font-size:15px;line-height:1.55;color:var(--ink-mut);}
        .card li b,.list li b{color:var(--ink);font-weight:500;}
        .card li svg,.list li svg{flex-shrink:0;margin-top:3px;color:var(--orange);}
        .ic{width:40px;height:40px;border-radius:10px;background:var(--surface-2);display:grid;place-items:center;color:var(--ink);}
        .split{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:64px;align-items:center;}
        .split.flip>:first-child{order:2;}
        .split h2{font-size:clamp(28px,3.2vw,40px);line-height:1.12;letter-spacing:-.02em;font-weight:500;}
        .split p{margin-top:16px;font-size:17px;line-height:1.65;color:var(--ink-mut);}
        .split .btn{margin-top:32px;}
        .chat{background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:24px;display:grid;gap:12px;box-shadow:var(--sh-2);}
        .bub{max-width:88%;padding:12px 16px;border-radius:12px;font-size:15px;line-height:1.55;}
        .bub.ai{background:var(--surface-2);} .bub.me{background:var(--ink);color:#fff;margin-left:auto;}
        .bub small{display:block;font-size:12px;color:var(--ink-soft);margin-bottom:4px;}
        .files{display:grid;gap:8px;margin-top:20px;}
        .file{display:flex;align-items:center;gap:12px;padding:12px 16px;border:1px solid var(--line);border-radius:10px;background:var(--surface);font-size:14px;}
        .file span{margin-left:auto;color:var(--ink-soft);font-size:13px;}
        .quiz{border:1px solid var(--line);border-radius:12px;padding:16px;margin-top:12px;}
        .quiz p{font-size:15px;font-weight:500;line-height:1.5;margin:0 0 12px;}
        .opt{font-size:14px;padding:8px 12px;border-radius:8px;border:1px solid var(--line);margin-bottom:8px;color:var(--ink-mut);}
        .opt.ok{border-color:var(--orange);background:var(--orange-50);color:var(--ink);}
        .tools{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:32px;}
        .tools span{font-size:14px;padding:8px 16px;border-radius:8px;background:var(--surface);border:1px solid var(--line);color:var(--ink);}
        .live{background:var(--ink);color:#fff;border-radius:16px;padding:32px;}
        .live small{font-size:13px;color:rgba(255,255,255,.7);display:flex;align-items:center;gap:8px;}
        .live small i{width:8px;height:8px;border-radius:4px;background:#E26D5A;display:inline-block;}
        .live h3{color:#fff;font-size:28px;font-weight:500;margin:12px 0 20px;}
        .live div{display:flex;flex-wrap:wrap;gap:8px;} .live span{font-size:14px;padding:6px 12px;border:1px solid rgba(255,255,255,.22);border-radius:8px;color:rgba(255,255,255,.9);}
        /* Principes */
        .dark{background:var(--ink);color:#fff;}
        .dark .head h2{color:#fff;} .dark .head p{color:rgba(255,255,255,.72);} .dark .eyebrow{color:#E0A878;}
        .tenets{display:grid;grid-template-columns:repeat(3,1fr);gap:24px;}
        .tenet{border-top:1px solid rgba(255,255,255,.2);padding-top:24px;}
        .tenet h3{color:#fff;font-size:22px;font-weight:500;margin-bottom:8px;} .tenet p{color:rgba(255,255,255,.72);font-size:15px;line-height:1.65;}
        /* CTA final */
        .final{padding:96px 0;} .final-in{background:var(--surface);border:1px solid var(--line);border-radius:16px;padding:64px;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:40px;align-items:center;}
        .final h2{font-size:clamp(28px,3.4vw,40px);font-weight:500;line-height:1.12;letter-spacing:-.02em;max-width:22ch;}
        .final p{margin-top:12px;font-size:17px;color:var(--ink-mut);max-width:48ch;line-height:1.6;}
        .final .cta-row{margin:0;}
        /* Pied de page */
        .foot{padding:64px 0 32px;border-top:1px solid var(--line);}
        .foot-grid{display:grid;grid-template-columns:1.4fr 1fr 1fr 1fr;gap:40px;}
        .foot p{font-size:14px;color:var(--ink-mut);max-width:34ch;line-height:1.6;margin-top:12px;}
        .foot h5{font-size:13px;font-weight:500;color:var(--ink-soft);margin-bottom:16px;}
        .foot ul{list-style:none;display:grid;gap:12px;} .foot ul a{font-size:14px;color:var(--ink-mut);} .foot ul a:hover{color:var(--ink);}
        .foot-bot{margin-top:48px;padding-top:24px;border-top:1px solid var(--line);display:flex;justify-content:space-between;flex-wrap:wrap;gap:12px;font-size:13px;color:var(--ink-soft);}
        .rev{opacity:0;transform:translateY(16px);}
        @media (prefers-reduced-motion:no-preference){.rev{transition:opacity .5s ease-out,transform .5s ease-out;}}
        @media (prefers-reduced-motion:reduce){.rev{opacity:1;transform:none;}}
        .rev.in{opacity:1;transform:none;}
        @media (max-width:980px){
          .nav-links{display:none;} .nav-cta .login{display:none;}
          .hero{padding:48px 0 64px;} .hero-grid,.split{grid-template-columns:1fr;gap:48px;} .split.flip>:first-child{order:0;}
          .three,.tenets{grid-template-columns:1fr;} .sec{padding:64px 0;}
          .final-in{grid-template-columns:1fr;padding:40px 24px;} .foot-grid{grid-template-columns:1fr 1fr;}
        }
        @media (max-width:520px){ .wrap{padding:0 16px;} .btn{width:100%;} .nav .btn{width:auto;} .win-tabs span:nth-child(n+3){display:none;} }
      `}</style>

      <nav className="nav" aria-label="Navigation principale">
        <div className="wrap nav-in">
          <Link href="/" className="brand" aria-label="EtagIA Académie, accueil">EtagIA<i>.</i></Link>
          <div className="nav-links">
            <a href="#plateforme">Plateforme</a>
            <a href="#apprenants">Apprenants</a>
            <a href="#enseignants">Enseignants</a>
            <a href="#direct">Classes en direct</a>
            <Link href="/blog">Blog</Link>
          </div>
          <div className="nav-cta">
            <Link href="/auth" className="login">Se connecter</Link>
            <Link href="/auth" className="btn btn-primary">Créer un compte</Link>
          </div>
        </div>
      </nav>

      <header className="hero">
        <div className="wrap hero-grid">
          <div>
            <h1>Moins de préparation pour les enseignants, plus de <span className="mark">compréhension</span> pour les élèves.</h1>
            <p className="lead">EtagIA réunit un atelier d’outils IA pour les enseignants, un studio de révision à partir de vos propres documents et un tuteur qui pose des questions au lieu de donner les réponses. Tout est en français, avec des exemples d’ici.</p>
            <div className="cta-row">
              <Link href="/auth" className="btn btn-primary">Créer un compte <ArrowRight size={18} strokeWidth={1.5} /></Link>
              <a href="#enseignants" className="btn btn-ghost">Voir l’atelier des enseignants</a>
            </div>
            <p className="note">Gratuit pour commencer, sans carte bancaire.</p>
          </div>

          <div className="win" aria-hidden="true">
            <div className="win-bar"><b>Studio d’étude</b><span className="win-src">cours-svt-terminale.pdf</span></div>
            <div className="win-tabs"><span>Discussion</span><span>Résumé</span><span>Quiz</span><span className="on">Carte mentale</span><span>Fiche</span></div>
            <svg viewBox="0 0 640 360" role="img">
              <g fill="none" stroke="#D2C3A6" strokeWidth="1.5">
                <path d="M170 180 C 215 180, 215 90, 260 90" /><path d="M170 180 C 215 180, 215 180, 260 180" /><path d="M170 180 C 215 180, 215 270, 260 270" />
                <path d="M400 90 C 430 90, 430 56, 460 56" /><path d="M400 90 C 430 90, 430 124, 460 124" />
                <path d="M400 180 C 430 180, 430 160, 460 160" /><path d="M400 180 C 430 180, 430 200, 460 200" />
                <path d="M400 270 C 430 270, 430 250, 460 250" /><path d="M400 270 C 430 270, 430 290, 460 290" />
              </g>
              <path d="M170 180 C 215 180, 215 90, 260 90" fill="none" stroke="#B45309" strokeWidth="2" />
              <rect x="30" y="156" width="140" height="48" rx="10" fill="#1F1D1A" />
              <text x="100" y="185" textAnchor="middle" fontSize="15" fontWeight="500" fill="#fff" fontFamily="Hanken Grotesk, sans-serif">Photosynthèse</text>
              <g fontFamily="Hanken Grotesk, sans-serif" fontSize="14">
                <rect x="260" y="68" width="140" height="44" rx="10" fill="#B45309" /><text x="330" y="95" textAnchor="middle" fill="#fff" fontWeight="500">Ingrédients</text>
                <rect x="260" y="158" width="140" height="44" rx="10" fill="#F0EDE8" stroke="#D2C3A6" /><text x="330" y="185" textAnchor="middle" fill="#1F1D1A" fontWeight="500">Lieu</text>
                <rect x="260" y="248" width="140" height="44" rx="10" fill="#F0EDE8" stroke="#D2C3A6" /><text x="330" y="275" textAnchor="middle" fill="#1F1D1A" fontWeight="500">Produits</text>
                <g fill="#fff" stroke="#E4E0D9"><rect x="460" y="38" width="150" height="36" rx="8" /><rect x="460" y="106" width="150" height="36" rx="8" /><rect x="460" y="142" width="150" height="36" rx="8" /><rect x="460" y="182" width="150" height="36" rx="8" /><rect x="460" y="232" width="150" height="36" rx="8" /><rect x="460" y="272" width="150" height="36" rx="8" /></g>
                <g fill="#5C5750"><text x="535" y="61" textAnchor="middle">Eau et sels minéraux</text><text x="535" y="129" textAnchor="middle">Lumière, CO₂</text><text x="535" y="165" textAnchor="middle">Chloroplastes</text><text x="535" y="205" textAnchor="middle">Feuilles</text><text x="535" y="255" textAnchor="middle">Glucose</text><text x="535" y="295" textAnchor="middle">Dioxygène</text></g>
              </g>
            </svg>
          </div>
        </div>
      </header>

      <section className="sec alt" id="plateforme">
        <div className="wrap">
          <div className="head rev"><span className="eyebrow">La plateforme</span><h2>Trois espaces, un même outil de travail.</h2><p>Les apprenants révisent, les enseignants préparent, les établissements suivent la progression.</p></div>
          <div className="three">
            <article className="card rev"><div className="ic"><NotebookPen size={20} strokeWidth={1.5} /></div><h3>Apprenants</h3><span className="who">Révision et compréhension</span>
              <ul><li><Check size={16} strokeWidth={2} /><span><b>Studio d’étude</b> : quiz, carte mentale et fiche à partir de vos cours.</span></li><li><Check size={16} strokeWidth={2} /><span><b>Tuteur socratique</b> : il guide par des questions.</span></li><li><Check size={16} strokeWidth={2} /><span><b>Parcours adaptatif</b> et évaluation diagnostique.</span></li></ul></article>
            <article className="card rev"><div className="ic"><TreePine size={20} strokeWidth={1.5} /></div><h3>Enseignants</h3><span className="who">Préparation et évaluation</span>
              <ul><li><Check size={16} strokeWidth={2} /><span><b>Atelier Baobab</b> : 11 outils IA pour préparer, évaluer, différencier.</span></li><li><Check size={16} strokeWidth={2} /><span><b>Coach IA vocal</b> pour répéter une présentation.</span></li><li><Check size={16} strokeWidth={2} /><span><b>Classe virtuelle</b> intégrée.</span></li></ul></article>
            <article className="card rev"><div className="ic"><Presentation size={20} strokeWidth={1.5} /></div><h3>Établissements</h3><span className="who">Suivi et intégration</span>
              <ul><li><Check size={16} strokeWidth={2} /><span><b>Suivi des apprenants</b> et statistiques de progression.</span></li><li><Check size={16} strokeWidth={2} /><span><b>SCORM, H5P et LTI</b> pour s’intégrer à l’existant.</span></li><li><Check size={16} strokeWidth={2} /><span><b>Marque blanche</b> aux couleurs de l’établissement.</span></li></ul></article>
          </div>
        </div>
      </section>

      <section className="sec" id="apprenants">
        <div className="wrap split">
          <div className="rev"><span className="eyebrow">Tuteur socratique</span><h2>Un tuteur qui pose la bonne question au bon moment.</h2>
            <p>Il ne donne pas la réponse : il demande à l’élève ce qu’il remarque, donne un indice s’il bloque, puis la solution détaillée quand il a essayé. Les exemples viennent du marché, du FCFA, du champ, du transport.</p>
            <Link href="/auth" className="btn btn-primary">Essayer le tuteur <ArrowRight size={18} strokeWidth={1.5} /></Link></div>
          <div className="chat rev" aria-hidden="true">
            <div className="bub me">Je ne comprends pas les pourcentages.</div>
            <div className="bub ai"><small>Tuteur socratique</small>Une vendeuse annonce −20 % sur un pagne à 5 000 FCFA. Combien de FCFA économises-tu, à ton avis ?</div>
            <div className="bub me">1 000 ?</div>
            <div className="bub ai"><small>Tuteur socratique</small>Exact. Comment l’as-tu trouvé aussi vite ?</div>
          </div>
        </div>
      </section>

      <section className="sec alt">
        <div className="wrap split flip">
          <div className="rev"><span className="eyebrow">Studio d’étude</span><h2>Déposez vos documents, révisez à partir d’eux.</h2>
            <p>Un PDF, un polycopié Word ou vos notes. Le Studio répond à vos questions en s’appuyant sur ces documents, et prépare ce qu’il faut pour réviser.</p>
            <ul className="list"><li><Check size={16} strokeWidth={2} /><span>Questions-réponses fondées sur vos sources</span></li><li><Check size={16} strokeWidth={2} /><span>Quiz corrigé, carte mentale, cartes mémo, fiche, FAQ</span></li><li><Check size={16} strokeWidth={2} /><span>Export en PDF ou impression</span></li></ul>
            <Link href="/auth" className="btn btn-primary">Ouvrir le Studio <ArrowRight size={18} strokeWidth={1.5} /></Link></div>
          <div className="rev" aria-hidden="true">
            <div className="files"><div className="file">cours-svt-terminale.pdf<span>analysé</span></div><div className="file">notes-chapitre-2.docx<span>analysé</span></div></div>
            <div className="quiz"><p>Que produit la photosynthèse en plus du glucose ?</p><div className="opt">Du fer</div><div className="opt ok">Du dioxygène</div><div className="opt">Du sel</div></div>
          </div>
        </div>
      </section>

      <section className="sec" id="enseignants">
        <div className="wrap">
          <div className="head rev"><span className="eyebrow">Atelier Baobab</span><h2>Onze outils pour préparer, évaluer et différencier.</h2><p>Calibrés pour les classes nombreuses et les ressources limitées. Vous relisez, vous adaptez, vous imprimez.</p></div>
          <div className="tools rev">{TOOLS.map(t => <span key={t}>{t}</span>)}</div>
          <Link href="/auth" className="btn btn-primary">Découvrir l’atelier <ArrowRight size={18} strokeWidth={1.5} /></Link>
        </div>
      </section>

      <section className="sec alt" id="direct">
        <div className="wrap split">
          <div className="rev"><span className="eyebrow">Classes en direct</span><h2>La classe à distance, avec tableau blanc et enregistrement.</h2>
            <p>Les classes virtuelles reposent sur BigBlueButton, une solution libre conçue pour l’enseignement : tableau blanc partagé, sondages, salles de groupe, enregistrement des séances.</p>
            <Link href="/live" className="btn btn-ghost">Voir les classes en direct</Link></div>
          <div className="live rev" aria-hidden="true"><small><i />En direct</small><h3>Mathématiques, Terminale S</h3><div><span>Tableau blanc</span><span>Sondage</span><span>Salles de groupe</span><span>Enregistrement</span></div></div>
        </div>
      </section>

      <section className="sec dark" id="principes">
        <div className="wrap">
          <div className="head rev"><span className="eyebrow">Nos principes</span><h2>L’IA prépare, l’enseignant décide.</h2></div>
          <div className="tenets">
            <div className="tenet rev"><h3>Chaque contenu est un brouillon</h3><p>L’enseignant relit, corrige et adapte avant de distribuer.</p></div>
            <div className="tenet rev"><h3>Des exemples locaux</h3><p>FCFA, marché, transport, programmes de la région : pas de références importées.</p></div>
            <div className="tenet rev"><h3>Vos documents restent à vous</h3><p>Dans le Studio d’étude, les fichiers ne sont pas conservés : ils servent le temps de la réponse.</p></div>
          </div>
        </div>
      </section>

      <section className="final">
        <div className="wrap">
          <div className="final-in rev">
            <div><h2>Créez votre compte et essayez un outil dès aujourd’hui.</h2><p>Choisissez l’espace apprenant ou enseignant. Pour un établissement, écrivez à l’équipe.</p></div>
            <div className="cta-row"><Link href="/auth" className="btn btn-primary">Créer un compte</Link><a href="mailto:admin@etagia-academie.com?subject=Partenariat%20institutionnel" className="btn btn-ghost">Écrire à l’équipe</a></div>
          </div>
        </div>
      </section>

      <footer className="foot">
        <div className="wrap">
          <div className="foot-grid">
            <div><span className="brand">EtagIA<i>.</i></span><p>Académie numérique pour l’enseignement en Afrique francophone.</p></div>
            <div><h5>Apprenants</h5><ul><li><Link href="/cours">Mes cours</Link></li><li><Link href="/apprenant/studio">Studio d’étude</Link></li><li><Link href="/tutor">Tuteur socratique</Link></li><li><Link href="/live">Classes en direct</Link></li></ul></div>
            <div><h5>Enseignants</h5><ul><li><Link href="/formateur/outils-ia">Atelier Baobab</Link></li><li><Link href="/formateur/mes-cours">Mes cours</Link></li><li><Link href="/formateur">Espace formateur</Link></li></ul></div>
            <div><h5>Académie</h5><ul><li><Link href="/blog">Blog</Link></li><li><Link href="/guide">Guide</Link></li><li><a href="mailto:admin@etagia-academie.com">Contact</a></li><li><Link href="/auth">Se connecter</Link></li></ul></div>
          </div>
          <div className="foot-bot"><span>© 2026 EtagIA Académie</span><span>Afrique francophone</span></div>
        </div>
      </footer>
    </>
  )
}
