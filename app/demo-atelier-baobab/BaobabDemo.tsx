'use client'

import { useState } from 'react'
import { baobabExamples } from './examples'
import styles from './demo.module.css'

export default function BaobabDemo() {
  const [exampleId, setExampleId] = useState<string>(baobabExamples[0].id)
  const [selected, setSelected] = useState<number | null>(null)
  const [checked, setChecked] = useState(false)
  const example = baobabExamples.find(item => item.id === exampleId) ?? baobabExamples[0]

  return (
    <div className={styles.demo}>
      <section className={styles.card} aria-labelledby="brief-title">
        <p className={styles.eyebrow}>01 · Point de départ</p>
        <h2 id="brief-title">Choisissez une situation</h2>
        <label htmlFor="demo-example">Exemple pédagogique</label>
        <select id="demo-example" value={example.id} onChange={(event) => {
          setExampleId(event.currentTarget.value)
          setSelected(null)
          setChecked(false)
        }}>
          {baobabExamples.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
        </select>
        <p className={styles.context}>{example.context}</p>
      </section>
      <section className={styles.card} aria-labelledby="alignment-title">
        <p className={styles.eyebrow}>02 · Brouillon de séance</p>
        <h2 id="alignment-title">De l’objectif à l’évaluation</h2>
        <dl className={styles.alignment}>
          <div><dt>Objectif observable</dt><dd>{example.objective}</dd></div>
          <div><dt>Niveau de Bloom</dt><dd>{example.level}</dd></div>
          <div><dt>Activité d’entraînement</dt><dd>{example.activity}</dd></div>
          <div><dt>Critère de réussite</dt><dd>{example.criterion}</dd></div>
        </dl>
      </section>
      <section className={styles.card} aria-labelledby="quiz-title">
        <p className={styles.eyebrow}>03 · Essayez le quiz</p>
        <h2 id="quiz-title">Testez le corrigé</h2>
        <form onSubmit={event => {
          event.preventDefault()
          if (selected !== null) setChecked(true)
        }}>
          <fieldset className={styles.quiz}>
            <legend>{example.prompt}</legend>
            {example.answers.map((answer, index) => (
              <label className={styles.choice} key={answer}>
                <input type="radio" name="baobab-demo-answer" checked={selected === index} onChange={() => {
                  setSelected(index)
                  setChecked(false)
                }} />
                <span>{answer}</span>
              </label>
            ))}
          </fieldset>
          <button className={styles.button} type="submit" disabled={selected === null}>Vérifier ma réponse</button>
          <div aria-live="polite">
            {checked && <div className={styles.correction}>
              <p><strong>{selected === example.answerIndex ? 'Bonne réponse.' : 'Pas tout à fait.'}</strong> {example.correction}</p>
              <p>Pour vérifier le critère en situation réelle, demandez aussi à l’apprenant d’expliquer son raisonnement sans les choix proposés.</p>
            </div>}
          </div>
        </form>
      </section>
    </div>
  )
}
