import { useTranslation } from 'react-i18next'

import type { City, ProfileCardData, ProfileOption, ProfileOptions } from '../../api'
import { cityName } from '../city'
import { InterestIcon } from './InterestIcon'
import { optionName } from './optionName'
import styles from './ProfileCard.module.css'

/** Варианты в порядке выбора. Код, которого нет в каталоге, назвать нечем — его пропускаем. */
function pick(codes: string[], options: ProfileOption[]): ProfileOption[] {
  return codes.flatMap((code) => options.find((option) => option.code === code) ?? [])
}

/** Открытка анкеты: одна и та же для владельца и для друга. Пустых полей на ней нет. */
export function ProfileCard({
  profile,
  options,
  city,
}: {
  profile: ProfileCardData
  /** Город друга; на своей анкете он уже в шапке профиля. */
  city?: City | null
  options: ProfileOptions
}) {
  const { t, i18n } = useTranslation('profile')

  const languages = pick(profile.languages, options.languages)
  const interests = pick(
    profile.interests,
    options.interest_groups.flatMap((group) => group.interests),
  )

  const facts = [
    profile.age !== null ? t('age', { count: profile.age }) : null,
    city ? cityName(city, i18n.language) : null,
  ].filter(Boolean)

  return (
    <article className={styles.card}>
      {facts.length > 0 ? <p className={styles.facts}>{facts.join(', ')}</p> : null}

      {profile.about ? <p className={styles.about}>{profile.about}</p> : null}

      {languages.length > 0 ? (
        <section>
          <h3 className={styles.title}>{t('languages')}</h3>
          <p className={styles.languages}>
            {languages.map((language) => optionName(language, i18n.language)).join(', ')}
          </p>
        </section>
      ) : null}

      {interests.length > 0 ? (
        <section>
          <h3 className={styles.title}>{t('interests')}</h3>
          <ul className={styles.stamps}>
            {interests.map((interest) => (
              <li key={interest.code} className={styles.stamp}>
                <InterestIcon code={interest.code} />
                <span>{optionName(interest, i18n.language)}</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </article>
  )
}
