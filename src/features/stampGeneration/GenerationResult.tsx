import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'

import { CardBody, CardContainer, CardItem } from '@/components/ui/3d-card'

import { ApiError } from '../../api'
import type { StampGeneration } from '../../api'
import { errorMessage } from '../../shared/i18n/apiError'
import { Button, ErrorState, LinkButton, Spinner } from '../../shared/ui'
import { StampImage } from '../letters/StampCard'
import { lettersPaths } from '../letters/paths'
import { useSession } from '../session'
import { BlankStamp } from './BlankStamp'
import { forgetGeneration } from './lastGeneration'
import { stampGenerationPaths } from './paths'
import styles from './stampGeneration.module.css'
import { useGeneration, useGenerationQuota, usePublishGeneration } from './useStampGeneration'

/** После этого «обычно до полуминуты» уже неправда — говорим честно. */
const SLOW_AFTER_MS = 45_000

/** Лист марки слева, рассказ о ней и действия справа; на телефоне — друг под другом. */
function Workshop({ canvas, children }: { canvas: ReactNode; children: ReactNode }) {
  return (
    <div className={styles.workshop}>
      <div className={styles.canvas}>{canvas}</div>
      <div className={styles.story}>{children}</div>
    </div>
  )
}

function Drawing({ generation }: { generation: StampGeneration }) {
  const { t } = useTranslation('stamps')
  const [slow, setSlow] = useState(false)

  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), SLOW_AFTER_MS)
    return () => clearTimeout(timer)
  }, [])

  return (
    <Workshop canvas={<BlankStamp drawing />}>
      <div role="status">
        <h2 className={styles.name}>{generation.title}</h2>
        <p>{slow ? t('drawing.slow') : t('drawing.text')}</p>
      </div>
      <p className={styles.subjectText}>{generation.subject}</p>
      <p className={styles.note}>{t('drawing.leave')}</p>
    </Workshop>
  )
}

/** Уйти к форме с прежним текстом: новая попытка почти всегда — правка старой. */
function AgainButton({ generation, label }: { generation: StampGeneration; label: string }) {
  const navigate = useNavigate()
  const quota = useGenerationQuota()

  return (
    <Button
      variant="secondary"
      disabled={quota.data?.remaining === 0}
      onClick={() =>
        void navigate(stampGenerationPaths.new, {
          replace: true,
          state: { title: generation.title, subject: generation.subject },
        })
      }
    >
      {label}
    </Button>
  )
}

function Draft({ generation }: { generation: StampGeneration }) {
  const { t } = useTranslation('stamps')
  const quota = useGenerationQuota()
  const publish = usePublishGeneration(generation.id)
  const published = generation.status === 'published'

  // Черновик удаляют через неделю: генерация остаётся готовой, а картинки уже нет.
  if (generation.image_url === null && !published) {
    return (
      <Workshop canvas={<BlankStamp />}>
        <h2 className={styles.name}>{generation.title}</h2>
        <p>{t('draft.expired')}</p>
        <div className={styles.actions}>
          <AgainButton generation={generation} label={t('failed.again')} />
        </div>
      </Workshop>
    )
  }

  return (
    <Workshop
      canvas={
        <div className={styles.reveal}>
          <CardContainer containerClassName="py-0" className="w-full">
            <CardBody className="h-auto w-full">
              <CardItem translateZ={40} className="w-full">
                <StampImage stamp={generation} className="max-w-none" />
              </CardItem>
            </CardBody>
          </CardContainer>
        </div>
      }
    >
      <div role="status">
        <h2 className={styles.name}>{generation.title}</h2>
        <p>{published ? t('published.text') : t('draft.text')}</p>
      </div>
      <p className={styles.subjectText}>{generation.subject}</p>

      {publish.error ? (
        <p className={styles.alert} role="alert">
          {errorMessage(publish.error)}
        </p>
      ) : null}

      {published ? (
        <div className={styles.actions}>
          <LinkButton to={lettersPaths.newLetter} variant="primary">
            {t('published.write')}
          </LinkButton>
          <LinkButton to={stampGenerationPaths.collection}>{t('published.collection')}</LinkButton>
        </div>
      ) : (
        <>
          <div className={styles.actions}>
            <Button disabled={publish.isPending} onClick={() => publish.mutate()}>
              {publish.isPending ? t('draft.keeping') : t('draft.keep')}
            </Button>
            <AgainButton generation={generation} label={t('draft.again')} />
          </div>
          <p className={styles.note}>
            {quota.data?.remaining === 0
              ? t('quota.none')
              : quota.data
                ? t('draft.note', { count: quota.data.remaining, limit: quota.data.limit })
                : null}
          </p>
        </>
      )}
    </Workshop>
  )
}

function Failure({ generation }: { generation: StampGeneration }) {
  const { t, i18n } = useTranslation('stamps')
  const reason = `failed.${generation.error ?? ''}`

  return (
    <Workshop canvas={<BlankStamp />}>
      <div role="alert">
        <h2 className={styles.name}>{generation.title}</h2>
        <p>{i18n.exists(reason, { ns: 'stamps' }) ? t(reason) : t('failed.provider_error')}</p>
      </div>
      <p className={styles.note}>{t('failed.free')}</p>
      <div className={styles.actions}>
        <AgainButton generation={generation} label={t('failed.again')} />
      </div>
    </Workshop>
  )
}

/** Одна генерация по адресу: рисуется, готова, опубликована или не вышла — решает сервер. */
export function GenerationResult({ id }: { id: string }) {
  const { t } = useTranslation('stamps')
  const { user } = useSession()
  const { data, isPending, error, refetch } = useGeneration(id)

  const missing = error instanceof ApiError && error.status === 404
  // Марку забрали, она не вышла или её нет — напоминать о ней на экране «Марки» больше незачем.
  const settled =
    missing ||
    data?.status === 'published' ||
    data?.status === 'failed' ||
    data?.status === 'rejected'

  useEffect(() => {
    if (settled && user) forgetGeneration(user.id, id)
  }, [settled, user, id])

  if (isPending) return <Spinner />

  // Обрыв сети посреди опроса не прячет марку: последняя известная картина остаётся.
  if (!data) {
    return missing ? (
      <>
        <p>{t('missing')}</p>
        <LinkButton to={stampGenerationPaths.new}>{t('collection.create')}</LinkButton>
      </>
    ) : (
      <ErrorState message={errorMessage(error)} onRetry={() => void refetch()} />
    )
  }

  if (data.status === 'pending') return <Drawing generation={data} />
  if (data.status === 'failed' || data.status === 'rejected') return <Failure generation={data} />
  return <Draft generation={data} />
}
