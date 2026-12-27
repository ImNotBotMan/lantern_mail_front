import { useTranslation } from 'react-i18next'
import { useParams } from 'react-router-dom'

import { GenerationForm, GenerationResult, UnfinishedStamp } from '../features/stampGeneration'

/** Своя марка: без id — заявка, с id — то, что по ней нарисовано. */
export function StampGenerationPage() {
  const { t } = useTranslation('stamps')
  const { id } = useParams()

  return (
    <section>
      <h1>{t('title')}</h1>
      {id ? (
        <GenerationResult key={id} id={id} />
      ) : (
        <>
          <UnfinishedStamp />
          <GenerationForm />
        </>
      )}
    </section>
  )
}
