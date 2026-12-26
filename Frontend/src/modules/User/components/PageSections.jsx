import { cn } from '@/shared/utils/cn'
import { t, noTr } from '@/i18n/astroTerms'
import { currentLanguage } from '@/i18n/translate'

// Google leaves some short badges in English, so Hindi has its own words for them
const BADGE_HI = {
  Strong: 'मज़बूत', Average: 'मध्यम', Bad: 'बुरा', 'Needs care': 'देखभाल की ज़रूरत', 'Needs effort': 'मेहनत की ज़रूरत', Supportive: 'सहायक', Good: 'अच्छा', Careful: 'सावधान',
  Favourable: 'अनुकूल', 'Go carefully': 'सावधानी रखें', Present: 'उपस्थित', Partial: 'आंशिक', None: 'नहीं', Dosha: 'दोष', Clear: 'दोष नहीं', Relief: 'राहत',
  Upay: 'उपाय', Advice: 'सलाह', Best: 'श्रेष्ठ', Suitable: 'उपयुक्त', 'Running now': 'अभी चल रहा है', Reduced: 'कम', Medium: 'मध्यम', High: 'अधिक',
}
const badgeText = (badge) => (currentLanguage() === 'hi' && BADGE_HI[badge]) || t(badge)

/** The result of a yearly, panchang or report page: { note, sections: [{ heading, text, rows: [{ title, sub, badge, tone }] }] }. */
export default function PageSections({ data, emptyText = 'Nothing found.' }) {
  return (
    <>
      {data.note && <p className="rounded-xl bg-amber-50 p-2.5 text-[12px] text-amber-800">{t(data.note)}</p>}
      {data.sections.length === 0 && <p className="py-6 text-center text-[13px] text-slate-500">{emptyText}</p>}
      {data.sections.map((s, i) => (
        <section key={`${s.heading}-${i}`} className="rounded-2xl bg-white p-3.5 shadow-sm ring-1 ring-amber-200/70">
          <h2 {...noTr(t(s.heading))} className="font-[Outfit] text-[14px] font-semibold text-indigo-950">{t(s.heading)}</h2>
          {s.text && <p className="mt-1.5 whitespace-pre-line text-[13px] leading-relaxed text-slate-700">{t(s.text)}</p>}
          {s.rows?.length > 0 && (
            <ul className="mt-1 divide-y divide-amber-100">
              {s.rows.map((r, j) => (
                <li key={`${r.title}-${j}`} className="flex items-start gap-2 py-2">
                  <span className="min-w-0 flex-1"><b {...noTr(t(r.title))} className="block text-[13px] text-slate-900">{t(r.title)}</b>{r.sub && <span className="block text-[12px] leading-snug text-slate-500">{t(r.sub)}</span>}</span>
                  {r.badge && <span {...noTr(badgeText(r.badge))} className={cn('shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold', r.tone === 'good' ? 'bg-emerald-100 text-emerald-700' : r.tone === 'bad' ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800')}>{badgeText(r.badge)}</span>}
                </li>
              ))}
            </ul>
          )}
        </section>
      ))}
    </>
  )
}
