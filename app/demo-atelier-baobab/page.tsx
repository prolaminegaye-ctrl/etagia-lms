import type { Metadata } from 'next'
import Link from 'next/link'
import BaobabDemo from './BaobabDemo'
import styles from './demo.module.css'

export const metadata: Metadata = {
  title: 'Démo Atelier Baobab : séance, objectif de Bloom et quiz | EtagIA',
  description: 'Essayez un exemple interactif de préparation pédagogique dans Atelier Baobab, sans inscription et sans utiliser de quota.',
  alternates: { canonical: '/demo-atelier-baobab' },
}

export default function DemoAtelierBaobab() {
  return (
    <main className={styles.page}>
      <div className={styles.wrap}>
        <Link className={styles.back} href="/outils-ia-formateurs">← Outils pour formateurs</Link>
        <header className={styles.hero}>
          <p className={styles.eyebrow}>EtagIA Académie · Démonstration gratuite</p>
          <h1>Essayez Atelier Baobab sans compte</h1>
          <p>Suivez le fil d’une séance : définissez ce que les apprenants devront savoir faire, choisissez une activité qui les y prépare, puis testez le quiz.</p>
          <p className={styles.note}>Les exemples sont préparés à l’avance. La démo ne lance aucune génération IA, ne consomme aucun quota et n’envoie pas vos réponses.</p>
        </header>
        <BaobabDemo />
        <footer className={styles.footer}>
          <h2>Préparer votre propre séance</h2>
          <p>L’atelier complet permet de partir de votre sujet, de votre public et de vos objectifs. Il nécessite un compte EtagIA vérifié.</p>
          <Link className={styles.button} href="/formateur/outils-ia">Ouvrir l’atelier complet</Link>
        </footer>
      </div>
    </main>
  )
}
