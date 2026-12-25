import { useCallback, useEffect, useMemo, useState } from 'react'
import { Copy, Loader2, Moon, RotateCcw, Sun } from 'lucide-react'
import { toast } from 'sonner'
import { adminAPI, apiError } from '@/services/api'
import { Button, Card, PageShell, Switch, inputClass } from '@/shared/components/ui'
import FormField from '@/shared/components/FormField'
import ResourcePage from '@/shared/components/ResourcePage'
import { DEFAULT_THEME, themeVars } from '@/shared/utils/palette'
import { cn } from '@/shared/utils/cn'
import { bannersConfig } from '@astrology/pages/admin/Banners'
import SignupEditor from '@astrology/pages/admin/SignupEditor'
import PhonePreview from './PhonePreview'
import PartnerRequirements from './PartnerRequirements'

// One page per topic (opened from the Global sidebar). Each page owns one settings document that the apps read.
const PAGES = {
  login: { title: 'User login', subtitle: 'Photos behind the login of the User app', screen: 'login', setting: 'app.appearance', group: 'login' },
  loginVendor: { title: 'Vendor login', subtitle: 'Photo of the Vendor login (partners who only sell products)', screen: 'vendorLogin', setting: 'app.appearance', group: 'login' },
  loginAstrologer: { title: 'Astrologer login', subtitle: 'Photo of the Astrologer login (partners who give consultations)', screen: 'astrologerLogin', setting: 'app.appearance', group: 'login' },
  colours: { title: 'Colours & theme', subtitle: 'Choose the colours of the user app for its light and dark theme', screen: 'home', setting: 'app.theme', group: 'theme' },
  slider: { title: 'Home slider', subtitle: 'The big slider at the top of the user app home screen', screen: 'home', setting: 'app.slider', group: 'slider' },
  poster: { title: 'Poster & home sections', subtitle: 'The poster card and section headings on the home screen', screen: 'home', setting: 'astrology.home', group: 'home' },
  signup: { title: 'User signup questions', subtitle: 'What a new user is asked after creating an account, with a photo for every section' },
  partnerSignup: { title: 'Registration & KYC rules', subtitle: 'What an astrologer or vendor must provide (details, PAN, Aadhaar, bank, GST …) before their profile is created' },
  partnerColours: { title: 'Astrologer & vendor app colours', subtitle: 'The colours of the partner panel and its login', setting: 'app.theme', group: 'theme', partner: true },
}

// photos each login page edits
const LOGIN_PHOTOS = {
  login: { intro: 'The user login fades through photos 1 to 3. Leave one empty to skip it; leave all empty to use the default photos.', fields: [['userLoginImage1', 'Photo 1'], ['userLoginImage2', 'Photo 2'], ['userLoginImage3', 'Photo 3']] },
  loginVendor: { intro: 'Shown on the Vendor login and on its box in the partner portal. Leave empty to use the default photo.', fields: [['vendorLoginImage', 'Vendor login photo']] },
  loginAstrologer: { intro: 'Shown on the Astrologer login and on its box in the partner portal. Leave empty to use the default photo.', fields: [['astrologerLoginImage', 'Astrologer login photo']] },
}
const isLoginPage = (p) => p in LOGIN_PHOTOS

const HOME_FIELDS = [
  { name: 'showDaily', label: 'Daily Horoscope', type: 'checkbox', checkboxLabel: 'Show the Daily Horoscope button', defaultValue: true, full: true },
  { name: 'dailyTitle', label: 'Button name', placeholder: 'Daily Horoscope' },
  { name: 'dailyLink', label: 'Opens this link', placeholder: "Empty = open the user's own horoscope" },
  { name: 'dailyImage', label: 'Button picture (optional)', type: 'image', full: true },
]
const POPUP_FIELDS = [
  { name: 'showPopup', label: 'Popup', type: 'checkbox', checkboxLabel: 'Show the free chat popup when the app opens', defaultValue: true, full: true },
  { name: 'popupTitle', label: 'Small line', placeholder: 'Consult with our AI Astrologers' },
  { name: 'popupHeading', label: 'Big heading', placeholder: 'Get Your Free Chat' },
  { name: 'popupButton', label: 'Button text', placeholder: 'Chat Free Now' },
  { name: 'popupImage', label: 'Poster picture (empty = the AI astrologers on a sunrise design)', type: 'image', full: true },
]
const TILE_FIELDS = [
  ['kundli', 'Kundli AI'], ['milan', 'Kundli Milan'], ['rashifal', 'Rashifal'], ['predictions', 'Predictions'], ['ai', 'AI Astrologer card'],
].map(([k, label]) => ({ name: `tile_${k}`, label: `${label} picture`, type: 'image' }))
const SECTION_FIELDS = [
  { name: 'showYearly', label: 'Yearly section', type: 'checkbox', checkboxLabel: 'Show yearly rashifal, gochar, muhurat, grahan and more', defaultValue: true },
  { name: 'showTools', label: 'Shortcuts', type: 'checkbox', checkboxLabel: 'Show Kundli AI, Kundli Milan, Rashifal and Predictions', defaultValue: true },
  { name: 'showAi', label: 'AI Astrologer', type: 'checkbox', checkboxLabel: 'Show the AI search bar and AI astrologers', defaultValue: true },
  { name: 'aiQuestions', label: 'Search bar questions (one per line)', type: 'textarea', placeholder: 'When will I get married?', full: true },
  { name: 'showSlider', label: 'Home slider', type: 'checkbox', checkboxLabel: 'Show the big slider', defaultValue: true },
  { name: 'showCallChat', label: 'Call & Chat', type: 'checkbox', checkboxLabel: 'Show the round astrologer photos', defaultValue: true },
  { name: 'showPlans', label: 'Membership', type: 'checkbox', checkboxLabel: 'Show the membership plans on the home screen', defaultValue: true },
  { name: 'plansTitle', label: 'Plans heading', placeholder: 'Membership Plans' },
  { name: 'showServices', label: 'Services', type: 'checkbox', checkboxLabel: 'Show service tiles', defaultValue: true },
  { name: 'servicesTitle', label: 'Services heading', placeholder: 'Our Services' },
  { name: 'showExperts', label: 'Experts', type: 'checkbox', checkboxLabel: 'Show the expert astrologers list', defaultValue: true },
  { name: 'expertsTitle', label: 'Experts heading', placeholder: 'Our Expert Astrologers' },
  { name: 'showStore', label: 'Store', type: 'checkbox', checkboxLabel: 'Show the spiritual store strip', defaultValue: true },
]

const ROLES = [['brand', 'Dark background', 'Headers, login screen, dark cards'], ['primary', 'Main colour', 'Links, selected items, outlines'], ['accent', 'Accent', 'Buttons, active tab, highlights']]
const isHex = (c) => /^#[0-9a-f]{6}$/i.test(c)

function ColorRow({ label, hint, value, onChange }) {
  const [text, setText] = useState(value)
  useEffect(() => setText(value), [value])
  return (
    <div className="flex items-center gap-3 py-2">
      <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="h-10 w-12 shrink-0 cursor-pointer rounded-lg border border-slate-300 bg-white p-0.5" aria-label={label} />
      <div className="min-w-0 flex-1"><p className="text-sm font-semibold text-slate-800">{label}</p><p className="text-xs text-slate-500">{hint}</p></div>
      <input className={cn(inputClass, 'w-28 font-mono text-xs uppercase', text && !isHex(text) && 'border-rose-400')} value={text} maxLength={7} onChange={(e) => { setText(e.target.value); if (isHex(e.target.value)) onChange(e.target.value.toLowerCase()) }} aria-label={`${label} hex`} />
    </div>
  )
}

const Segmented = ({ items, value, onChange, className }) => (
  <div className={cn('flex gap-1 rounded-xl bg-slate-200/70 p-1 text-xs font-medium', className)}>
    {items.map(([k, label, Icon]) => (
      <button key={k} onClick={() => onChange(k)} className={cn('flex flex-1 items-center justify-center gap-1.5 rounded-lg py-1.5', value === k ? 'bg-white text-indigo-900 shadow-sm' : 'text-slate-600')}>{Icon && <Icon className="h-3.5 w-3.5" />}{label}</button>
    ))}
  </div>
)

// older saved palettes were a single set; they count as the light theme
const mergeTheme = (v = {}) => {
  const src = v.light || v.dark ? v : { light: v }
  const side = (s = {}) => ({ astrology: { ...DEFAULT_THEME.astrology, ...s.astrology }, shop: { ...DEFAULT_THEME.shop, ...s.shop }, partner: { ...DEFAULT_THEME.partner, ...s.partner } })
  return { light: side(src.light), dark: side(src.dark) }
}

/** Admin > Global > (one of the App customization pages): an editor on the left and a live phone preview on the right. */
export default function AppCustomization({ page }) {
  const meta = PAGES[page]
  const [cfg, setCfg] = useState(null)
  const [saved, setSaved] = useState({})
  const [screen, setScreen] = useState(meta.screen || 'home')
  const [mode, setMode] = useState('light')
  const [banners, setBanners] = useState([])
  const [services, setServices] = useState([])
  const [saving, setSaving] = useState(false)

  const loadPreviewData = useCallback(() => {
    adminAPI.list('/admin/astrology/banners', { limit: 30, active: 'true' }).then((d) => setBanners(d.items)).catch(() => {})
    adminAPI.list('/admin/astrology/services', { limit: 12, active: 'true' }).then((d) => setServices(d.items)).catch(() => {})
  }, [])

  useEffect(() => { setScreen(meta.screen || 'home') }, [page]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!meta.group) return
    Promise.all(['app.appearance', 'app.theme', 'app.slider', 'astrology.home'].map((k) => adminAPI.getSetting(k)))
      .then(([login, theme, slider, home]) => {
        const next = { login: login || {}, theme: mergeTheme(theme), slider: { autoplay: true, autoplaySeconds: 4.5, ...slider }, home: home || {} }
        setCfg(next)
        setSaved(Object.fromEntries(Object.entries(next).map(([k, v]) => [k, JSON.stringify(v)])))
      })
      .catch((e) => toast.error(apiError(e, 'Could not load settings')))
    loadPreviewData()
  }, [meta.group, loadPreviewData])

  const dirty = useMemo(() => !!(cfg && meta.group && JSON.stringify(cfg[meta.group]) !== saved[meta.group]), [cfg, saved, meta.group])

  if (!meta.group) {
    return (
      <PageShell title={meta.title} subtitle={meta.subtitle}>
        <Card>{page === 'partnerSignup' ? <PartnerRequirements /> : <SignupEditor />}</Card>
      </PageShell>
    )
  }
  if (!cfg) return <PageShell title={meta.title}><Loader2 className="mx-auto h-6 w-6 animate-spin text-slate-400" /></PageShell>

  const patch = (group, p) => setCfg((c) => ({ ...c, [group]: { ...c[group], ...p } }))
  const sides = meta.partner ? ['partner'] : ['astrology', 'shop']
  const setColour = (section, k, v) => { setCfg((c) => ({ ...c, theme: { ...c.theme, [mode]: { ...c.theme[mode], [section]: { ...c.theme[mode][section], [k]: v } } } })); setScreen(section === 'shop' ? 'shop' : 'home') }
  const save = async () => {
    setSaving(true)
    try {
      await adminAPI.putSetting(meta.setting, cfg[meta.group])
      setSaved((s) => ({ ...s, [meta.group]: JSON.stringify(cfg[meta.group]) }))
      toast.success('Saved. The apps pick this up the next time they open.')
    } catch (e) { toast.error(apiError(e)) } finally { setSaving(false) }
  }
  const SaveBar = (
    <div className="mt-6 flex items-center gap-3 border-t border-slate-100 pt-4">
      <Button variant="gold" loading={saving} disabled={!dirty} onClick={save}>Save changes</Button>
      {dirty && <span className="text-xs font-medium text-amber-600">Not saved yet. The preview already shows it.</span>}
    </div>
  )
  const form = (fields, group) => (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      {fields.map((f) => <FormField key={f.name} field={f} value={cfg[group][f.name] ?? (f.type === 'checkbox' ? f.defaultValue : '')} onChange={(v) => patch(group, { [f.name]: v })} />)}
    </div>
  )

  return (
    <PageShell title={meta.title} subtitle={meta.subtitle}>
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_330px]">
        <div className="space-y-6">
          {isLoginPage(page) && (
            <Card title="Photos">
              <p className="mb-4 text-sm text-slate-500">{LOGIN_PHOTOS[page].intro}</p>
              <div className="grid gap-5 md:grid-cols-2">
                {LOGIN_PHOTOS[page].fields.map(([name, label]) => (
                  <FormField key={name} field={{ name, label, type: 'image' }} value={cfg.login[name] || ''} onChange={(v) => patch('login', { [name]: v })} />
                ))}
              </div>
              {SaveBar}
            </Card>
          )}

          {(page === 'colours' || page === 'partnerColours') && (
            <Card>
              {!meta.partner && <div className="mb-1 grid grid-cols-2 gap-2">
                {[['light', 'Light theme', Sun, 'White pages, navy header'], ['dark', 'Dark theme', Moon, 'Night mode of the user app']].map(([k, label, Icon, hint]) => (
                  <button key={k} onClick={() => setMode(k)} className={cn('flex items-center gap-3 rounded-xl border-2 p-3 text-left transition-colors', mode === k ? 'border-indigo-600 bg-indigo-50' : 'border-slate-200 hover:border-slate-300')}>
                    <span className={cn('flex h-10 w-10 items-center justify-center rounded-lg', k === 'light' ? 'bg-amber-100 text-amber-600' : 'bg-slate-800 text-amber-300')}><Icon className="h-5 w-5" /></span>
                    <span><b className="block text-sm text-slate-900">{label}</b><span className="text-xs text-slate-500">{hint}</span></span>
                  </button>
                ))}
              </div>}
              <p className="mb-2 mt-3 text-sm text-slate-500">{meta.partner ? 'These colours are used on the Astrologer and Vendor login and panel.' : <>You are editing the <b>{mode}</b> theme.</>} {' '}Shades for buttons, borders and backgrounds are worked out from these three colours.</p>
              {sides.map((section) => (
                <div key={section} className="mt-4 rounded-xl border border-slate-200 p-4">
                  <div className="mb-1 flex items-center justify-between">
                    <h3 className="text-base font-bold text-slate-900">{section === 'astrology' ? 'Astrology side' : section === 'shop' ? 'E-commerce side' : 'Partner app'}</h3>
                    <button className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600" onClick={() => { setCfg((c) => ({ ...c, theme: { ...c.theme, [mode]: { ...c.theme[mode], [section]: DEFAULT_THEME[section] } } })); setScreen(section === 'shop' ? 'shop' : 'home') }}><RotateCcw className="h-3 w-3" />Default</button>
                  </div>
                  {ROLES.map(([k, label, hint]) => <ColorRow key={k} label={label} hint={hint} value={cfg.theme[mode][section][k]} onChange={(v) => setColour(section, k, v)} />)}
                </div>
              ))}
              {mode === 'dark' && !meta.partner && (
                <button className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600" onClick={() => setCfg((c) => ({ ...c, theme: { ...c.theme, dark: JSON.parse(JSON.stringify(c.theme.light)) } }))}><Copy className="h-3.5 w-3.5" />Copy the light theme colours here</button>
              )}
              {SaveBar}
            </Card>
          )}

          {page === 'slider' && (
            <>
              <Card title="Behaviour">
                <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
                  <label className="flex items-center gap-3 text-sm font-medium text-slate-800"><Switch checked={cfg.slider.autoplay !== false} onChange={(v) => patch('slider', { autoplay: v })} />Auto-slide</label>
                  <label className="flex items-center gap-3 text-sm text-slate-700">Change slide every
                    <input type="range" min={2} max={15} step={0.5} value={cfg.slider.autoplaySeconds} onChange={(e) => patch('slider', { autoplaySeconds: Number(e.target.value) })} disabled={cfg.slider.autoplay === false} />
                    <b className="w-10 text-slate-900">{cfg.slider.autoplaySeconds}s</b>
                  </label>
                </div>
                {SaveBar}
              </Card>
              <Card title="Slides">
                <ResourcePage config={{ ...bannersConfig, title: '', embedded: true, onChange: loadPreviewData }} />
              </Card>
            </>
          )}

          {page === 'poster' && (
            <>
              <Card title="Free chat popup">
                <p className="mb-4 text-sm text-slate-500">Shown once each time the app is opened, only while the user has free AI chat left. A wide picture (about 800 x 600) fits best.</p>
                {form(POPUP_FIELDS, 'home')}{SaveBar}
              </Card>
              <Card title="Daily Horoscope button">{form(HOME_FIELDS, 'home')}{SaveBar}</Card>
              <Card title="Home shortcut pictures">
                <p className="mb-4 text-sm text-slate-500">Upload your own picture for each shortcut on the home screen. A small square image (about 200 x 200) works best. Leave empty to keep the default icon.</p>
                {form(TILE_FIELDS, 'home')}{SaveBar}
              </Card>
              <Card title="Home sections (on / off and headings)">
                <p className="mb-4 text-sm text-slate-500">Add, edit or switch off single services in Astrology → Services. The expert list comes from Astrologers.</p>
                {form(SECTION_FIELDS, 'home')}{SaveBar}
              </Card>
            </>
          )}
        </div>

        <div className="xl:sticky xl:top-4">
          <Card className="p-4">
            {meta.partner ? (
              <>
                <div style={themeVars(cfg.theme.light.partner)} className="light-island overflow-hidden rounded-2xl border border-slate-200 bg-neutral-100 text-xs shadow">
                  <div className="flex">
                    <div className="w-24 space-y-1.5 bg-brand-950 p-2.5 text-white">
                      <p className="font-[Cormorant_Garamond] text-sm font-bold text-gold">Samadhan</p>
                      {['Dashboard', 'Consultations', 'Products', 'Earnings'].map((l, i) => <p key={l} className={cn('rounded-md px-2 py-1', i === 0 ? 'bg-white/10 font-semibold' : 'text-indigo-100/80')}>{l}</p>)}
                    </div>
                    <div className="flex-1 space-y-2 p-3">
                      <p className="font-[Cormorant_Garamond] text-base font-bold text-indigo-950">Dashboard</p>
                      <div className="rounded-lg bg-white p-2.5 shadow-sm"><p className="text-slate-500">Awaiting payout</p><p className="text-base font-bold text-indigo-800">₹4,250</p></div>
                      <button className="rounded-lg bg-amber-400 px-3 py-1.5 font-semibold text-indigo-950">Request withdrawal</button>
                      <p className="text-indigo-600 underline">View all requests</p>
                    </div>
                  </div>
                </div>
                <p className="mt-3 text-center text-xs text-slate-500">Preview of the partner panel</p>
              </>
            ) : (
              <>
                {/* the partner logins have a single look, so only the user-side pages offer screen and theme switches */}
                <div className="mb-3 space-y-2">
                  {!isLoginPage(page) && <Segmented items={[['home', 'Home'], ['shop', 'Shop']]} value={screen} onChange={setScreen} />}
                  {page !== 'loginVendor' && page !== 'loginAstrologer' && <Segmented items={[['light', 'Light', Sun], ['dark', 'Dark', Moon]]} value={mode} onChange={setMode} />}
                </div>
                <PhonePreview screen={screen} cfg={cfg} banners={banners} services={services} mode={mode} />
                <p className="mt-3 text-center text-xs text-slate-500">Live preview of the user app</p>
              </>
            )}
          </Card>
        </div>
      </div>
    </PageShell>
  )
}
