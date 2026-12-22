import answers from '../data/guide-results.json'
import highlights from '../data/guide-highlights.json'

const params = ['where', 'room_quantity', 'heat', 'aesthetics', 'form']
const inputs = [...params.slice(0, 4), '_form']
const base = import.meta.env.BASE_URL.replace(/\/?$/, '/')
const guide = base + 'pruvodce/'
const start = base + 'pruvodce-start/'
const urlFor = (values: string[]) => {
  const query = new URLSearchParams(values.map((value, i) => [params[i], value]))
  return guide + (query.size ? '?' + query.toString() : '')
}

async function result(host: HTMLElement, values: string[], signal: AbortSignal) {
  const query = urlFor(values.slice(0, 4)).slice(guide.length)
  const ids = (answers as Record<string, string[]>)[values.slice(0, 4).join('-')]
  host.innerHTML = `<div class="container">
    <div data-results aria-live="polite">Načítám přehled modelů…</div>
    <div class="comparator-small-text-left">Ceny jsou uvedeny včetně DPH 12%</div>
  </div>
  <div class="comparator_cta_content">
    <p>Sdílejte svůj porovnávač pomocí <b>unikátního odkazu:</b></p>
    <form method="dialog">
      <input type="text" aria-label="Odkaz na výsledek" readonly>
      <span role="button" tabindex="0">Zkopírovat</span>
    </form>
  </div>
  <div class="container text-center" style="margin-top: 50px">
    <p>Nejste si jistí, kterou vybrat? <b>Ozvěte se nám.</b></p>
    <a class="guider-button-A" href="${base}pruvodce-kontakt/${query}">Poradenství zdarma</a>
  </div>`
  const target = host.querySelector<HTMLElement>('[data-results]')!
  const link = host.querySelector('input')!
  link.value = new URL(urlFor(values), location.href).href
  const copy = host.querySelector<HTMLElement>('[role=button]')!
  copy.addEventListener('keydown', event => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      copy.click()
    }
  })
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(link.value)
      copy.textContent = 'Zkopírováno'
    } catch {
      link.select()
      copy.textContent = 'Ctrl/Cmd + C'
    }
  })
  if (!ids?.length) {
    target.innerHTML = `<div class="comp-abs-title d-lg-none">Modely klimatizací pro Vás</div>
      <div class="comparator">
        <div class="c-col first-col">
          <div class="c-title"><h2>Modely klimatizací pro Vás</h2></div>
          <div class="c-labels"><div style="border-bottom:none">Cena</div></div>
        </div>
        <p class="tk-guide-empty">Pro tuto kombinaci průvodce neuvádí žádný model.</p>
      </div>`
    return
  }
  try {
    const { renderGuide } = await import('../catalog')
    if (!signal.aborted && target.isConnected) target.innerHTML = renderGuide(ids, (highlights as Record<string, string[]>)[ids.join('-')])
  } catch {
    target.textContent = 'Přehled modelů se nepodařilo načíst. Obnovte prosím stránku nebo nám zavolejte.'
  }
}

export function setupGuide(host: HTMLElement, signal: AbortSignal, previewOnly: (form: HTMLFormElement) => void) {
  const first = host.querySelector('form')!
  const steps = [first, ...inputs.slice(1).map((_, i) =>
    document.querySelector<HTMLTemplateElement>(`template[data-guide-step="${i+1}"]`)!.content.querySelector('form')!
  )]
  const read = () => {
    const query = new URLSearchParams(location.search)
    const values: string[] = []
    for (let i = 0; i < steps.length; i++) {
      const value = query.get(params[i])
      const choices = Array.from(steps[i].querySelectorAll<HTMLInputElement>('[type=radio]'))
      if (!choices.some(el => el.value === value) || (i === 4 && value !== '0')) break
      values.push(value!)
    }
    return values
  }
  const render = (move = false) => {
    const values = read()
    const step = values.length
    if (step === steps.length) {
      void result(host, values, signal)
    } else {
      const form = step === 0 && first.isConnected ? first : steps[step].cloneNode(true) as HTMLFormElement
      const previous = history.state?.tkGuideChoice
      form.querySelector<HTMLInputElement>('[type=submit]')!.disabled = false
      form.querySelector<HTMLAnchorElement>('.guider-button-back')!.href = step ? urlFor(values.slice(0,-1)) : start
      if (!form.isConnected) host.replaceChildren(form)
      if (previous) {
        const choice = Array.from(form.querySelectorAll<HTMLInputElement>('[type=radio]')).find(el => el.value === previous)
        if (choice) choice.checked = true
      }
      const fields = form.querySelectorAll<HTMLInputElement>('.selection_guide6_form input')
      const toggle = () => {
        const consent = !!form.querySelector('input[name="_form"][value="1"]:checked')
        fields.forEach(el => {
          el.required = consent
          el.disabled = !!form.querySelector('input[name="_form"][value="0"]:checked')
          if (el.disabled) {
            el.value = el.type === 'checkbox' ? 'on' : ''
            el.checked = false
            el.setCustomValidity('')
          }
        })
      }
      toggle()
      form.addEventListener('change', toggle)
    }
    if (move) {
      const focus = host.querySelector<HTMLElement>('h2') ?? host
      focus.tabIndex = -1
      focus.focus({ preventScroll: true })
      window.scrollTo({ top: 0, behavior: 'instant' })
    }
  }
  host.addEventListener('submit', event => {
    event.preventDefault()
    const form = event.target as HTMLFormElement
    const values = read()
    const selected = form.querySelector<HTMLInputElement>('input[type=radio]:checked')
    if (!selected || !form.reportValidity()) return
    if (values.length === 4 && selected.value === '1') {
      previewOnly(form)
      return
    }
    // Z historie se nesmí dát obnovit žádné osobní údaje.
    history.replaceState({ ...history.state, tkGuideChoice: selected.value }, '')
    const next = urlFor([...values, selected.value])
    history.pushState({ ...history.state, tkGuideChoice: null, tkGuideFrom: urlFor(values) }, '', next)
    render(true)
  }, { signal })
  host.addEventListener('click', event => {
    const back = (event.target as Element).closest<HTMLAnchorElement>('.guider-button-back')
    if (!back || !read().length) return
    event.preventDefault()
    const values = read()
    const choice = values.pop()
    if (history.state?.tkGuideFrom === urlFor(values)) history.back()
    else {
      history.replaceState({ ...history.state, tkGuideChoice: choice }, '', urlFor(values))
      render(true)
    }
  }, { capture: true, signal })
  // Mezi kroky se mění jen parametry. Pokud by současně načítal stránku
  // i router Astra, opožděná výměna HTML přepíše právě změněnou odpověď.
  window.addEventListener('tk:guide-step', event => {
    if (!host.isConnected || location.pathname.replace(/\/?$/, '/') !== guide) return
    event.preventDefault()
    render(true)
  }, { capture: true, signal })
  render()
}
