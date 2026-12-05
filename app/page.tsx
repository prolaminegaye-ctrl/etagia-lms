'use client'
import Link from 'next/link'
import { useEffect } from 'react'
import { ArrowRight, Check, NotebookPen, TreePine, Landmark, Globe, ShieldCheck, Smartphone, Printer, MessagesSquare, Video } from 'lucide-react'

const TOOL_GROUPS = [
  { name: 'Concevoir', color: '#BBD0FF', items: ['Déroulé pédagogique', 'Objectifs et alignement (Bloom)'] },
  { name: 'Préparer', color: '#F5D27A', items: ['Plan de séance', 'Projet pédagogique', 'Texte à 3 niveaux'] },
  { name: 'Évaluer', color: '#8EE6D2', items: ['Quiz et QCM', "Sujet d'évaluation", "Grille d'évaluation", 'Évaluation Kirkpatrick', 'Feedback sur copie', 'Appréciations de bulletin'] },
  { name: 'Différencier', color: '#FFB8A3', items: ['Fiche différenciée', 'Adaptation de texte'] },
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
        .hp{--navy:#0F2237;--navy-2:#16304D;--navy-3:#1D3D60;--gold:#D4A24C;--gold-d:#8A6212;--teal:#1E7F74;--teal-d:#14594F;--indigo:#2B4A7A;--ivory:#FAF7F0;--sand:#F2ECDF;--ink:#14202E;--mut:#4A5666;
          background:var(--ivory);color:var(--ink);font-family:var(--sans);}
        .hp *{box-sizing:border-box;}
        .hp a{text-decoration:none;color:inherit;} .hp a:hover{text-decoration:none;}
        .hp h1,.hp h2,.hp h3{font-family:var(--serif);font-weight:500;color:inherit;letter-spacing:-.02em;}
        html{scroll-behavior:smooth;}
        .wrap{max-width:1200px;margin:0 auto;padding:0 32px;}
        .btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;border:1px solid transparent;cursor:pointer;font-family:var(--sans);font-weight:600;border-radius:10px;padding:14px 24px;font-size:15px;line-height:24px;transition:background-color .15s,border-color .15s,color .15s,transform .15s;}
        .btn:hover{transform:translateY(-1px);}
        .btn:focus-visible,.nav a:focus-visible{outline:2px solid var(--gold);outline-offset:3px;}
        .hp .btn-gold{background:var(--gold);color:var(--navy);} .btn-gold:hover{background:#E0B25E;}
        .hp .btn-outline{background:transparent;color:#fff;border-color:rgba(255,255,255,.7);} .hp .btn-outline:hover{border-color:#fff;background:rgba(255,255,255,.16);}
        .hp .btn-navy{background:var(--navy);color:#fff;} .hp .btn-navy:hover{background:var(--navy-3);}
        .hp .btn-line{background:transparent;color:var(--navy);border-color:rgba(15,34,55,.25);} .hp .btn-line:hover{border-color:var(--navy);}
        .mark{position:relative;white-space:nowrap;}
        .mark::after{content:"";position:absolute;left:-1%;right:-1%;bottom:-.12em;height:.26em;background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 200 12' preserveAspectRatio='none'%3E%3Cpath d='M2 8 C 38 2, 78 12, 118 5 S 178 3, 198 7' fill='none' stroke='%23F5D27A' stroke-width='3.5' stroke-linecap='round'/%3E%3C/svg%3E") center/100% 100% no-repeat;}
        /* Bandeau + navigation */
        .topbar{background:#145E63;color:rgba(255,255,255,.92);font-size:13px;}
        .topbar .wrap{display:flex;justify-content:space-between;align-items:center;height:36px;gap:16px;}
        .topbar a{color:#FFE9B0;font-weight:600;}
        .nav{position:sticky;top:0;z-index:50;background:rgba(255,255,255,.94);backdrop-filter:blur(12px);border-bottom:1px solid rgba(15,34,55,.08);}
        .nav-in{display:flex;align-items:center;justify-content:space-between;height:72px;gap:24px;}
        .hp .brand{font-family:var(--serif);font-size:26px;font-weight:600;letter-spacing:-.02em;color:var(--navy);line-height:1;}
        .hp .brand i{font-style:normal;color:#1C9A94;}
        .hp .foot .brand{color:#fff;} .hp .foot .brand i{color:#9FE3D5;}
        .nav-links{display:flex;gap:32px;} .nav-links a{font-size:15px;color:rgba(15,34,55,.8);font-weight:500;} .nav-links a:hover{color:var(--navy);}
        .nav-cta{display:flex;align-items:center;gap:24px;} .nav-cta .login{font-size:15px;color:var(--navy);font-weight:600;}
        .nav .btn{padding:10px 18px;font-size:14px;}
        /* Héros */
        .hero{position:relative;background:linear-gradient(135deg,#17806F 0%,#1C9A94 48%,#2F6DB5 100%);color:#fff;overflow:hidden;padding:88px 0 140px;}
        .hero::before{content:"";position:absolute;inset:0;opacity:1;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='72' height='72' viewBox='0 0 72 72'%3E%3Cg fill='none' stroke='%23FFFFFF' stroke-opacity='.15' stroke-width='1.2'%3E%3Cpath d='M36 6 L66 36 L36 66 L6 36 Z'/%3E%3Cpath d='M36 22 L50 36 L36 50 L22 36 Z'/%3E%3Cpath d='M0 0 L12 12 M72 0 L60 12 M0 72 L12 60 M72 72 L60 60'/%3E%3C/g%3E%3Ccircle cx='36' cy='36' r='2' fill='%23FFFFFF' fill-opacity='.25'/%3E%3C/svg%3E");mask-image:linear-gradient(100deg,transparent 0%,rgba(0,0,0,.55) 45%,#000 100%);-webkit-mask-image:linear-gradient(100deg,transparent 0%,rgba(0,0,0,.55) 45%,#000 100%);}
        .hero::after{content:"";position:absolute;right:-120px;top:-120px;width:620px;height:620px;border-radius:50%;background:radial-gradient(circle,rgba(255,255,255,.28),transparent 68%);}
        .hero-grid{position:relative;z-index:1;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.02fr);gap:56px;align-items:center;}
        .tagline{display:inline-flex;align-items:center;gap:10px;font-size:14px;font-weight:600;color:rgba(255,255,255,.95);margin-bottom:24px;}
        .tagline::before{content:"";width:32px;height:2px;background:#F5D27A;}
        .hero h1{font-size:clamp(34px,3.7vw,52px);line-height:1.06;color:#fff;}
        .lead{margin-top:24px;font-size:18px;line-height:1.7;color:rgba(255,255,255,.92);max-width:48ch;}
        .cta-row{display:flex;gap:12px;margin-top:36px;flex-wrap:wrap;}
        .note{margin-top:16px;font-size:14px;color:rgba(255,255,255,.85);}
        /* Fenêtre produit */
        .win{background:#fff;border-radius:16px;box-shadow:0 30px 60px rgba(8,50,60,.35);overflow:hidden;color:var(--ink);}
        .win-bar{display:flex;align-items:center;gap:12px;padding:14px 18px;background:var(--sand);font-size:13px;color:var(--mut);}
        .win-bar b{font-weight:600;color:var(--navy);} .win-src{margin-left:auto;}
        .win-tabs{display:flex;gap:4px;padding:8px 16px;border-bottom:1px solid #EDE6D6;font-size:13px;}
        .win-tabs span{padding:4px 12px;border-radius:8px;color:var(--mut);} .win-tabs .on{background:#D4A24C;color:var(--navy);font-weight:600;}
        .win svg{display:block;width:100%;height:auto;}
        /* Bandeau de repères, chevauche le héros */
        .strip{position:relative;z-index:2;margin-top:-56px;}
        .strip-in{display:grid;grid-template-columns:repeat(4,1fr);background:#fff;border-radius:16px;box-shadow:0 18px 40px rgba(15,34,55,.14);border:1px solid #EDE6D6;}
        .strip-item{display:flex;gap:16px;align-items:flex-start;padding:28px 24px;border-right:1px solid #EDE6D6;}
        .strip-item:last-child{border-right:none;}
        .strip-item i{width:44px;height:44px;border-radius:12px;display:grid;place-items:center;color:#fff;flex-shrink:0;}
        .strip-item b{display:block;font-size:15px;color:var(--navy);margin-bottom:4px;} .strip-item span{font-size:14px;color:var(--mut);line-height:1.5;}
        /* Sections */
        .sec{padding:104px 0;}
        .head{max-width:720px;margin-bottom:56px;}
        .head h2{font-size:clamp(30px,3.6vw,46px);line-height:1.1;color:var(--navy);}
        .head p{margin-top:16px;font-size:18px;line-height:1.7;color:var(--mut);}
        .eyebrow{font-size:14px;font-weight:600;color:var(--gold-d);margin-bottom:12px;display:flex;align-items:center;gap:12px;}
        .eyebrow::before{content:"";width:28px;height:2px;background:var(--gold);}
        .three{display:grid;grid-template-columns:repeat(3,1fr);gap:24px;}
        .pillar{background:#fff;border-radius:16px;overflow:hidden;border:1px solid #EDE6D6;box-shadow:0 6px 20px rgba(15,34,55,.06);transition:transform .2s,box-shadow .2s;}
        .pillar:hover{transform:translateY(-4px);box-shadow:0 18px 40px rgba(15,34,55,.12);}
        .pillar-top{padding:28px 28px 24px;color:#fff;position:relative;overflow:hidden;}
        .pillar-top::after{content:"";position:absolute;right:-24px;top:-24px;width:120px;height:120px;border:1px solid rgba(255,255,255,.22);transform:rotate(45deg);}
        .pillar-top .ic{width:44px;height:44px;border-radius:12px;background:rgba(255,255,255,.16);display:grid;place-items:center;margin-bottom:20px;}
        .pillar-top h3{font-size:26px;color:inherit;} .pillar-top span{font-size:14px;opacity:.85;}
        .pillar ul{list-style:none;display:grid;gap:14px;padding:24px 28px 32px;}
        .pillar li{display:flex;gap:12px;font-size:15px;line-height:1.55;color:var(--mut);}
        .pillar li b{color:var(--navy);font-weight:600;} .pillar li svg{flex-shrink:0;margin-top:3px;}
        .split{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:72px;align-items:center;}
        .split.flip>:first-child{order:2;}
        .split h2{font-size:clamp(28px,3.3vw,42px);line-height:1.1;color:var(--navy);}
        .split p{margin-top:16px;font-size:17px;line-height:1.7;color:var(--mut);}
        .split .btn{margin-top:32px;}
        .list{list-style:none;display:grid;gap:12px;margin-top:24px;} .list li{display:flex;gap:12px;font-size:15.5px;color:var(--ink);line-height:1.55;} .list svg{flex-shrink:0;margin-top:3px;color:var(--teal);}
        .band-sand{background:var(--sand);}
        .panel{border-radius:20px;padding:32px;position:relative;overflow:hidden;box-shadow:0 24px 50px rgba(15,34,55,.18);}
        .panel.teal{background:linear-gradient(160deg,#1E7F74,#14594F);}
        .panel.teal::after,.panel.indigo::after{content:"";position:absolute;right:-40px;bottom:-40px;width:200px;height:200px;border:1px solid rgba(255,255,255,.3);transform:rotate(45deg);}
        .panel.indigo{background:linear-gradient(160deg,#F5C86B,#E8805F);}
        .chat{display:grid;gap:12px;position:relative;z-index:1;}
        .bub{max-width:88%;padding:14px 18px;border-radius:14px;font-size:15px;line-height:1.55;}
        .bub.ai{background:#fff;color:var(--ink);} .bub.me{background:rgba(255,255,255,.16);color:#fff;margin-left:auto;border:1px solid rgba(255,255,255,.22);}
        .bub small{display:block;font-size:12px;color:var(--teal-d);font-weight:600;margin-bottom:4px;}
        .doc{display:flex;align-items:center;gap:12px;padding:12px 16px;border-radius:10px;background:rgba(255,255,255,.45);border:1px solid rgba(15,34,55,.18);font-size:14px;color:var(--navy);font-weight:500;margin-bottom:8px;} .doc span{margin-left:auto;color:#5C3F08;font-size:13px;font-weight:600;}
        .quiz{background:#fff;color:var(--ink);border-radius:14px;padding:20px;margin-top:16px;position:relative;z-index:1;}
        .quiz p{font-size:15px;font-weight:600;margin:0 0 12px;line-height:1.5;color:var(--navy);}
        .opt{font-size:14px;padding:10px 14px;border-radius:8px;border:1px solid #E4DCCB;margin-bottom:8px;color:var(--mut);}
        .opt.ok{background:#E6F3F0;border-color:var(--teal);color:var(--teal-d);font-weight:600;}
        /* Atelier */
        .dark{background:linear-gradient(150deg,#2B62A8 0%,#2478A6 45%,#1E8C86 100%);color:#fff;position:relative;overflow:hidden;}
        .dark .eyebrow{color:#BDEFE6;} .dark .eyebrow::before{background:#BDEFE6;}
        .dark .head h2{color:#fff;} .dark .head p{color:rgba(255,255,255,.9);}
        .groups{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:20px;margin-bottom:40px;}
        .group{border-top:3px solid var(--c);background:rgba(255,255,255,.12);border-radius:0 0 12px 12px;padding:20px;}
        .group h4{font-family:var(--serif);font-size:20px;font-weight:500;color:var(--c);margin-bottom:12px;}
        .group div{display:flex;flex-wrap:wrap;gap:8px;} .group span{font-size:14px;padding:6px 12px;border-radius:8px;background:rgba(255,255,255,.18);color:#fff;}
        .tenets{display:grid;grid-template-columns:repeat(3,1fr);gap:24px;position:relative;z-index:1;}
        .tenet{border-top:1px solid rgba(255,255,255,.3);padding-top:24px;}
        .tenet b{font-family:var(--serif);font-size:44px;color:#F5D27A;font-weight:400;display:block;line-height:1;margin-bottom:12px;}
        .tenet h3{color:#fff;font-size:22px;margin-bottom:8px;} .tenet p{color:rgba(255,255,255,.9);font-size:15px;line-height:1.65;}
        /* CTA final */
        .final{padding:104px 0;}
        .final-in{position:relative;overflow:hidden;background:linear-gradient(135deg,#17806F,#1C9A94 50%,#2F6DB5);border-radius:24px;padding:72px;display:grid;grid-template-columns:minmax(0,1fr) auto;gap:40px;align-items:center;color:#fff;box-shadow:0 30px 60px rgba(20,94,99,.3);}
        .final-in::before{content:"";position:absolute;inset:0;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='72' height='72' viewBox='0 0 72 72'%3E%3Cg fill='none' stroke='%23FFFFFF' stroke-opacity='.12' stroke-width='1.2'%3E%3Cpath d='M36 6 L66 36 L36 66 L6 36 Z'/%3E%3Cpath d='M36 22 L50 36 L36 50 L22 36 Z'/%3E%3C/g%3E%3C/svg%3E");mask-image:linear-gradient(90deg,transparent,#000);-webkit-mask-image:linear-gradient(90deg,transparent,#000);}
        .final-in>*{position:relative;}
        .final h2{font-size:clamp(28px,3.4vw,42px);line-height:1.1;color:#fff;max-width:20ch;}
        .final p{margin-top:12px;font-size:17px;color:rgba(255,255,255,.92);max-width:46ch;line-height:1.6;}
        .final .cta-row{margin:0;}
        /* Pied de page */
        .foot{background:#15606A;color:rgba(255,255,255,.9);padding:72px 0 32px;}
        .foot-grid{display:grid;grid-template-columns:1.4fr 1fr 1fr 1fr;gap:40px;}
        .foot p{font-size:14px;max-width:34ch;line-height:1.6;margin-top:12px;}
        .foot h5{font-size:13px;font-weight:600;color:#9FE3D5;margin-bottom:16px;}
        .foot ul{list-style:none;display:grid;gap:12px;} .foot ul a{font-size:14px;color:rgba(255,255,255,.9);} .foot ul a:hover{color:#fff;text-decoration:underline;}
        .foot-bot{margin-top:48px;padding-top:24px;border-top:1px solid rgba(255,255,255,.25);display:flex;justify-content:space-between;flex-wrap:wrap;gap:12px;font-size:13px;color:rgba(255,255,255,.75);}
        .rev{opacity:0;transform:translateY(16px);}
        @media (prefers-reduced-motion:no-preference){.rev{transition:opacity .55s ease-out,transform .55s ease-out;}}
        @media (prefers-reduced-motion:reduce){.rev{opacity:1;transform:none;}.btn,.pillar{transition:none;}}
        .rev.in{opacity:1;transform:none;}
        @media (max-width:1040px){ .groups{grid-template-columns:1fr 1fr;} .strip-in{grid-template-columns:1fr 1fr;} .strip-item:nth-child(2){border-right:none;} .strip-item:nth-child(-n+2){border-bottom:1px solid #EDE6D6;} }
        .catalogue-mobile{display:none;}
        @media (max-width:980px){
          .catalogue-mobile{display:inline;font-size:13px;font-weight:600;}
          .nav-links,.nav-cta .login,.topbar .hide-m{display:none;}
          .hero{padding:56px 0 112px;} .hero-grid,.split{grid-template-columns:1fr;gap:48px;} .split.flip>:first-child{order:0;}
          .three,.tenets{grid-template-columns:1fr;} .sec{padding:72px 0;}
          .final-in{grid-template-columns:1fr;padding:40px 24px;} .foot-grid{grid-template-columns:1fr 1fr;}
        }
        @media (max-width:560px){ .wrap{padding:0 16px;} .btn{width:100%;} .nav .btn{width:auto;} .groups,.strip-in{grid-template-columns:1fr;} .strip-item{border-right:none!important;border-bottom:1px solid #EDE6D6;} .strip-item:last-child{border-bottom:none;} .win-tabs span:nth-child(n+4){display:none;} }
      `}</style>

      <div className="hp">
        <div className="topbar">
          <div className="wrap">
            <span>Académie numérique</span>
            <span className="hide-m">Établissements et institutions : <a href="mailto:admin@etagia-academie.com?subject=Partenariat%20institutionnel">contacter l’équipe</a></span>
          </div>
        </div>

        <nav className="nav" aria-label="Navigation principale">
          <div className="wrap nav-in">
            <Link href="/" className="brand" aria-label="EtagIA Académie, accueil">EtagIA<i>.</i></Link>
            <div className="nav-links">
              <a href="#plateforme">Plateforme</a>
              <Link href="/revision-eleves-etudiants">Apprenants</Link>
              <Link href="/outils-ia-formateurs">Enseignants</Link>
              <a href="#direct">Classes en direct</a>
              <Link href="/catalogue-ia">Catalogue formation IA</Link>
              <Link href="/blog">Blog</Link>
            </div>
            <div className="nav-cta">
              <Link href="/catalogue-ia" className="catalogue-mobile">Formations IA</Link>
              <Link href="/auth" className="login">Se connecter</Link>
              <Link href="/auth" className="btn btn-gold">Créer un compte</Link>
            </div>
          </div>
        </nav>

        <header className="hero">
          <div className="wrap hero-grid">
            <div>
              <span className="tagline">L’académie numérique</span>
              <h1>L’IA pour <span className="mark">l’éducation</span>, avec EtagIA Académie</h1>
              <p className="lead">EtagIA réunit un atelier d’outils IA pour les enseignants, un studio de révision à partir de vos propres documents et un tuteur qui pose des questions au lieu de donner les réponses. En français, avec des exemples du Sénégal et d’Afrique francophone.</p>
              <div className="cta-row">
                <Link href="/auth" className="btn btn-gold">Créer un compte <ArrowRight size={18} strokeWidth={1.75} /></Link>
                <a href="#enseignants" className="btn btn-outline">Découvrir l’atelier des enseignants</a>
              </div>
              <p className="note">Découverte libre. Créez un compte pour utiliser les outils. Le catalogue IA est sur demande.</p>
            </div>

            <div className="win" aria-hidden="true">
              <div className="win-bar"><b>Studio d’étude</b><span className="win-src">cours-svt-terminale.pdf</span></div>
              <div className="win-tabs"><span>Discussion</span><span>Résumé</span><span>Quiz</span><span className="on">Carte mentale</span><span>Fiche</span></div>
              <svg viewBox="0 0 640 360" role="img">
                <rect width="640" height="360" fill="#fff" />
                <g fill="none" strokeWidth="2">
                  <path d="M170 180 C 215 180, 215 90, 260 90" stroke="#1E7F74" /><path d="M170 180 C 215 180, 215 180, 260 180" stroke="#D4A24C" /><path d="M170 180 C 215 180, 215 270, 260 270" stroke="#2B4A7A" />
                  <path d="M400 90 C 430 90, 430 56, 460 56" stroke="#1E7F74" strokeOpacity=".5" /><path d="M400 90 C 430 90, 430 124, 460 124" stroke="#1E7F74" strokeOpacity=".5" />
                  <path d="M400 180 C 430 180, 430 160, 460 160" stroke="#D4A24C" strokeOpacity=".6" /><path d="M400 180 C 430 180, 430 200, 460 200" stroke="#D4A24C" strokeOpacity=".6" />
                  <path d="M400 270 C 430 270, 430 250, 460 250" stroke="#2B4A7A" strokeOpacity=".5" /><path d="M400 270 C 430 270, 430 290, 460 290" stroke="#2B4A7A" strokeOpacity=".5" />
                </g>
                <rect x="30" y="154" width="140" height="52" rx="12" fill="#D4A24C" />
                <text x="100" y="185" textAnchor="middle" fontSize="15" fontWeight="600" fill="#0F2237" fontFamily="Hanken Grotesk, sans-serif">Photosynthèse</text>
                <g fontFamily="Hanken Grotesk, sans-serif" fontSize="14" fontWeight="600">
                  <rect x="260" y="66" width="140" height="48" rx="10" fill="#1E7F74" /><text x="330" y="95" textAnchor="middle" fill="#fff">Ingrédients</text>
                  <rect x="260" y="156" width="140" height="48" rx="10" fill="#D4A24C" /><text x="330" y="185" textAnchor="middle" fill="#0F2237">Lieu</text>
                  <rect x="260" y="246" width="140" height="48" rx="10" fill="#2B4A7A" /><text x="330" y="275" textAnchor="middle" fill="#fff">Produits</text>
                </g>
                <g fontFamily="Hanken Grotesk, sans-serif" fontSize="14">
                  <g fill="#F2ECDF"><rect x="460" y="38" width="150" height="36" rx="8" /><rect x="460" y="106" width="150" height="36" rx="8" /><rect x="460" y="142" width="150" height="36" rx="8" /><rect x="460" y="182" width="150" height="36" rx="8" /><rect x="460" y="232" width="150" height="36" rx="8" /><rect x="460" y="272" width="150" height="36" rx="8" /></g>
                  <g fill="#14202E"><text x="535" y="61" textAnchor="middle">Eau et sels minéraux</text><text x="535" y="129" textAnchor="middle">Lumière, CO₂</text><text x="535" y="165" textAnchor="middle">Chloroplastes</text><text x="535" y="205" textAnchor="middle">Feuilles</text><text x="535" y="255" textAnchor="middle">Glucose</text><text x="535" y="295" textAnchor="middle">Dioxygène</text></g>
                </g>
              </svg>
            </div>
          </div>
        </header>

        <div className="strip">
          <div className="wrap">
            <div className="strip-in rev">
              <div className="strip-item"><i style={{ background: '#1E7F74' }}><Globe size={22} strokeWidth={1.75} /></i><div><b>Pensée pour l’Afrique</b><span>Exemples, monnaie et programmes de la région.</span></div></div>
              <div className="strip-item"><i style={{ background: '#2B4A7A' }}><ShieldCheck size={22} strokeWidth={1.75} /></i><div><b>L’enseignant décide</b><span>L’IA propose, vous relisez et adaptez.</span></div></div>
              <div className="strip-item"><i style={{ background: '#C8923A' }}><Smartphone size={22} strokeWidth={1.75} /></i><div><b>Accessible sur mobile</b><span>Conçue pour les écrans et connexions du terrain.</span></div></div>
              <div className="strip-item"><i style={{ background: '#C65D47' }}><Printer size={22} strokeWidth={1.75} /></i><div><b>Export PDF</b><span>Tout contenu s’imprime ou s’exporte.</span></div></div>
            </div>
          </div>
        </div>

        <section className="sec" id="plateforme">
          <div className="wrap">
            <div className="head rev"><span className="eyebrow">La plateforme</span><h2>Trois espaces, un même outil de travail.</h2><p>Les apprenants révisent, les enseignants préparent, les établissements suivent la progression.</p></div>
            <div className="three">
              <article className="pillar rev">
                <div className="pillar-top" style={{ background: 'linear-gradient(150deg,#1E7F74,#14594F)' }}><div className="ic"><NotebookPen size={22} strokeWidth={1.75} /></div><h3>Apprenants</h3><span>Révision et compréhension</span></div>
                <ul>
                  <li><Check size={16} strokeWidth={2.25} color="#1E7F74" /><span><b>Studio d’étude</b> : quiz, carte mentale et fiche à partir de vos cours.</span></li>
                  <li><Check size={16} strokeWidth={2.25} color="#1E7F74" /><span><b>Kocc Barma</b> : il guide par des questions.</span></li>
                  <li><Check size={16} strokeWidth={2.25} color="#1E7F74" /><span><b>Parcours adaptatif</b> et évaluation diagnostique.</span></li>
                </ul>
              </article>
              <article className="pillar rev">
                <div className="pillar-top" style={{ background: 'linear-gradient(150deg,#D4A24C,#B07F2A)', color: '#0F2237' }}><div className="ic" style={{ background: 'rgba(15,34,55,.12)' }}><TreePine size={22} strokeWidth={1.75} /></div><h3>Enseignants</h3><span>Préparation et évaluation</span></div>
                <ul>
                  <li><Check size={16} strokeWidth={2.25} color="#B07F2A" /><span><b>Atelier Baobab</b> : 13 outils IA pour concevoir, préparer, évaluer, différencier.</span></li>
                  <li><Check size={16} strokeWidth={2.25} color="#B07F2A" /><span><b>Coach IA vocal</b> pour répéter une présentation.</span></li>
                  <li><Check size={16} strokeWidth={2.25} color="#B07F2A" /><span><b>Classe virtuelle</b> intégrée.</span></li>
                </ul>
              </article>
              <article className="pillar rev">
                <div className="pillar-top" style={{ background: 'linear-gradient(150deg,#2B4A7A,#16304D)' }}><div className="ic"><Landmark size={22} strokeWidth={1.75} /></div><h3>Établissements</h3><span>Suivi et intégration</span></div>
                <ul>
                  <li><Check size={16} strokeWidth={2.25} color="#2B4A7A" /><span><b>Suivi des apprenants</b> et statistiques de progression.</span></li>
                  <li><Check size={16} strokeWidth={2.25} color="#2B4A7A" /><span><b>SCORM, H5P et LTI</b> pour s’intégrer à l’existant.</span></li>
                  <li><Check size={16} strokeWidth={2.25} color="#2B4A7A" /><span><b>Marque blanche</b> aux couleurs de l’établissement.</span></li>
                </ul>
              </article>
            </div>
          </div>
        </section>

        <section className="sec band-sand" id="apprenants">
          <div className="wrap split">
            <div className="rev"><span className="eyebrow">Kocc Barma</span><h2>Un tuteur qui pose la bonne question au bon moment.</h2>
              <p>Il ne donne pas la réponse : il demande à l’apprenant ce qu’il remarque, donne un indice s’il bloque, puis la solution détaillée quand il a essayé. Les exemples viennent du marché, du FCFA, du champ, du transport.</p>
              <Link href="/tutor" className="btn btn-navy">Essayer le tuteur <ArrowRight size={18} strokeWidth={1.75} /></Link></div>
            <div className="panel teal rev" aria-hidden="true">
              <div className="chat">
                <div className="bub me">Je ne comprends pas les pourcentages.</div>
                <div className="bub ai"><small>Kocc Barma</small>Une vendeuse annonce −20 % sur un pagne à 5 000 FCFA. Combien de FCFA économises-tu, à ton avis ?</div>
                <div className="bub me">1 000 ?</div>
                <div className="bub ai"><small>Kocc Barma</small>Exact. Comment l’as-tu trouvé aussi vite ?</div>
              </div>
            </div>
          </div>
        </section>

        <section className="sec">
          <div className="wrap split flip">
            <div className="rev"><span className="eyebrow">Studio d’étude</span><h2>Déposez vos documents, révisez à partir d’eux.</h2>
              <p>Un PDF, un polycopié Word ou vos notes. Le Studio répond à vos questions en s’appuyant sur ces documents, et prépare ce qu’il faut pour réviser.</p>
              <ul className="list"><li><Check size={16} strokeWidth={2.25} /><span>Questions-réponses fondées sur vos sources</span></li><li><Check size={16} strokeWidth={2.25} /><span>Quiz corrigé, carte mentale, cartes mémo, fiche, FAQ</span></li><li><Check size={16} strokeWidth={2.25} /><span>Export en PDF ou impression</span></li></ul>
              <Link href="/apprenant/studio" className="btn btn-navy">Ouvrir le Studio <ArrowRight size={18} strokeWidth={1.75} /></Link></div>
            <div className="panel indigo rev" aria-hidden="true">
              <div style={{ position: 'relative', zIndex: 1 }}>
                <div className="doc">cours-svt-terminale.pdf<span>analysé</span></div>
                <div className="doc">notes-chapitre-2.docx<span>analysé</span></div>
                <div className="quiz"><p>Que produit la photosynthèse en plus du glucose ?</p><div className="opt">Du fer</div><div className="opt ok">Du dioxygène</div><div className="opt">Du sel</div></div>
              </div>
            </div>
          </div>
        </section>

        <section className="sec dark" id="enseignants">
          <div className="wrap">
            <div className="head rev"><span className="eyebrow">Atelier Baobab</span><h2>Treize outils pour concevoir, évaluer et différencier.</h2><p>De l’ingénierie pédagogique (déroulé, taxonomie de Bloom, Kirkpatrick) à la préparation de classe, avec vos propres documents comme référence. Vous relisez, vous adaptez, vous exportez en PDF ou en Word.</p></div>
            <div className="groups rev">
              {TOOL_GROUPS.map(g => (
                <div key={g.name} className="group" style={{ ['--c' as string]: g.color }}>
                  <h4>{g.name}</h4>
                  <div>{g.items.map(i => <span key={i}>{i}</span>)}</div>
                </div>
              ))}
            </div>
            <Link href="/formateur/outils-ia" className="btn btn-gold">Découvrir l’atelier <ArrowRight size={18} strokeWidth={1.75} /></Link>
          </div>
        </section>

        <section className="sec band-sand" id="direct">
          <div className="wrap split">
            <div className="rev"><span className="eyebrow">Classes en direct</span><h2>La classe à distance, avec tableau blanc et enregistrement.</h2>
              <p>Les classes virtuelles reposent sur BigBlueButton, une solution libre conçue pour l’enseignement : tableau blanc partagé, sondages, salles de groupe, enregistrement des séances.</p>
              <Link href="/live" className="btn btn-line">Voir les classes en direct</Link></div>
            <div className="panel teal rev" aria-hidden="true" style={{ background: 'linear-gradient(160deg,#2F6DB5,#1C9A94)' }}>
              <div style={{ position: 'relative', zIndex: 1, color: '#fff' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'rgba(255,255,255,.88)' }}><Video size={16} strokeWidth={1.75} /> <span style={{ width: 8, height: 8, borderRadius: 4, background: '#E5806A', display: 'inline-block' }} /> En direct</div>
                <h3 style={{ fontSize: 30, margin: '12px 0 24px', color: '#fff' }}>Mathématiques, Terminale S</h3>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>{['Tableau blanc', 'Sondage', 'Salles de groupe', 'Enregistrement'].map(x => <span key={x} style={{ fontSize: 14, padding: '8px 14px', border: '1px solid rgba(255,255,255,.55)', color: '#fff', borderRadius: 8, background: 'rgba(255,255,255,.14)' }}>{x}</span>)}</div>
              </div>
            </div>
          </div>
        </section>

        <section className="sec dark" id="principes">
          <div className="wrap">
            <div className="head rev"><span className="eyebrow">Nos principes</span><h2>L’IA prépare, l’enseignant décide.</h2></div>
            <div className="tenets">
              <div className="tenet rev"><b>01</b><h3>Chaque contenu est un brouillon</h3><p>L’enseignant relit, corrige et adapte avant de distribuer.</p></div>
              <div className="tenet rev"><b>02</b><h3>Des exemples locaux</h3><p>FCFA, marché, transport, programmes de la région : pas de références importées.</p></div>
              <div className="tenet rev"><b>03</b><h3>Vos documents restent à vous</h3><p>Dans le Studio d’étude, les fichiers ne sont pas conservés : ils servent le temps de la réponse.</p></div>
            </div>
          </div>
        </section>

        <section className="final">
          <div className="wrap">
            <div className="final-in rev">
              <div><h2>Créez votre compte et essayez un outil dès aujourd’hui.</h2><p>Choisissez l’espace apprenant ou enseignant. Pour un établissement, écrivez à l’équipe.</p></div>
              <div className="cta-row"><Link href="/auth" className="btn btn-gold">Créer un compte</Link><a href="mailto:admin@etagia-academie.com?subject=Partenariat%20institutionnel" className="btn btn-outline">Écrire à l’équipe</a></div>
            </div>
          </div>
        </section>

        <footer className="foot">
          <div className="wrap">
            <div className="foot-grid">
              <div><span className="brand">EtagIA<i>.</i></span><p>Académie numérique pour l’enseignement.</p></div>
              <div><h5>Apprenants</h5><ul><li><Link href="/revision-eleves-etudiants">Réviser avec EtagIA</Link></li><li><Link href="/apprenant/khan-academy">Ressources gratuites de Khan Academy</Link></li><li><Link href="/cours">Mes cours</Link></li><li><Link href="/apprenant/studio">Studio d’étude</Link></li><li><Link href="/tutor">Kocc Barma</Link></li><li><Link href="/live">Classes en direct</Link></li></ul></div>
              <div><h5>Enseignants</h5><ul><li><Link href="/outils-ia-formateurs">Outils IA pour formateurs</Link></li><li><Link href="/formateur/tableau-blanc">Tableau blanc</Link></li><li><Link href="/formateur/outils-ia">Atelier Baobab</Link></li><li><Link href="/formateur">Espace formateur</Link></li><li><Link href="/formation-ia-enseignants-senegal">Formation IA pour enseignants au Sénégal</Link></li></ul></div>
              <div><h5>Académie</h5><ul><li><Link href="/blog">Blog</Link></li><li><Link href="/guide">Guide</Link></li><li><a href="mailto:admin@etagia-academie.com">Contact</a></li><li><Link href="/auth">Se connecter</Link></li></ul></div>
            </div>
            <div className="foot-bot"><span>© 2026 EtagIA Académie</span></div>
          </div>
        </footer>
      </div>
    </>
  )
}
