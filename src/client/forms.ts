import type { Model } from '../catalog'

let active: AbortController | undefined

function previewOnly(form: HTMLFormElement) {
  const hint = form.querySelector<HTMLElement>('.tk-preview') ?? form.parentElement?.querySelector<HTMLElement>('.tk-preview')
  if (!hint) return
  const label = form.dataset.preview === 'appointment' || form.dataset.preview === 'service'
    ? 'Náhled nic neodesílá. Termín není rezervován. '
    : 'Náhled nic neodesílá. '
  hint.firstChild!.textContent = label
  hint.tabIndex = -1
  hint.focus()
}

function showProduct(dialog: HTMLDialogElement, model: Model, money: (price: number) => string) {
  const panel = dialog.querySelector<HTMLElement>('.popup-right-yz')!
  const img = panel.querySelector<HTMLImageElement>('.popup-thumb img')!
  img.src = model.image
  img.alt = model.name
  panel.querySelector('.popup-title h3')!.textContent = model.name
  panel.querySelector('.popup-thum-btn-yz span')!.textContent = model.sale
  panel.querySelector<HTMLElement>('.popup-thum-btn-yz')!.hidden = !model.sale
  panel.querySelector('.popup-list ul')!.replaceChildren(...model.tags.map(tag => {
    const item = document.createElement('li')
    item.textContent = tag
    return item
  }))
  panel.querySelector('[data-price]')!.textContent = money(model.price)
  panel.querySelector('[data-tax]')!.textContent = `vč. DPH ${model.vat}%`
  panel.querySelector('del')!.textContent = model.before ? money(model.before) : ''
  panel.hidden = false
}

function setupDialog(dialog: HTMLDialogElement, signal: AbortSignal) {
  const form = dialog.querySelector('form')!
  const heading = dialog.querySelector('#tk-request-heading')!
  const intro = dialog.querySelector('.popleft-top p')!
  const hint = dialog.querySelector('#tk-request-note')!
  const title = dialog.querySelector('.anyDialog-title')!
  const submit = form.querySelector<HTMLInputElement>('[type=submit]')!
  const panel = dialog.querySelector<HTMLElement>('.popup-right-yz')!
  const set = (key: string, value: string) => {
    form.querySelector<HTMLInputElement>(`[name="${key}"]`)!.value = value
  }
  document.addEventListener('click', async event => {
    const target = event.target as Element
    if (target === dialog || target.closest('#poptavka .anyDialog-btnClose')) {
      dialog.close()
      return
    }
    const link = target.closest<HTMLElement>('[data-request]')
    if (!link || event.defaultPrevented) return
    event.preventDefault()
    if (dialog.open) return
    const { request, modelId, subject, button, heading: customHeading, intro: copy } = link.dataset
    form.reset()
    form.dataset.preview = request
    panel.hidden = true
    title.textContent = ''
    heading.textContent = customHeading || subject || 'Poptávka'
    intro.textContent = copy || (modelId ? 'Po odeslání objednávky se Vám ozve náš technik.' : 'Po odeslání formuláře se Vám brzy ozve náš technik')
    hint.firstChild!.textContent = 'Náhled bez odesílání. '
    submit.value = button || 'Nezávazně poptat'
    set('source', location.pathname)
    set('subject', subject || '')
    set('productId', modelId || '')
    dialog.showModal()
    dialog.querySelector('.anyDialog-content')!.scrollTop = 0

    if (!modelId) return
    const catalog = await import('../catalog').catch(() => undefined)
    if (!dialog.open || signal.aborted || form.querySelector<HTMLInputElement>('[name=productId]')!.value !== modelId) return
    const model = catalog?.findModel(modelId)
    if (!catalog || !model) {
      intro.textContent = 'Údaje modelu se nepodařilo načíst. Kontaktujte nás prosím telefonicky.'
      return
    }
    set('subject', model.name)
    const featured = link.dataset.title === 'model' || link.closest('.product_card')?.querySelector('.product_card_thumb a[style]')
    if (featured) title.textContent = model.name
    heading.textContent = customHeading || (featured ? 'Poptávka' : model.name)
    showProduct(dialog, model, catalog.money)
  }, { capture: true, signal })
  dialog.addEventListener('close', () => {
    form.reset()
    form.querySelectorAll('input,textarea').forEach(el => (el as HTMLInputElement).setCustomValidity(''))
  }, { signal })
  document.addEventListener('astro:before-swap', () => dialog.close(), { signal })
}

export function initForms() {
  active?.abort()
  active = new AbortController()
  const { signal } = active
  const dialog = document.querySelector<HTMLDialogElement>('#poptavka')
  if (dialog) setupDialog(dialog, signal)

  document.querySelectorAll<HTMLButtonElement>('form[data-preview]:not([data-preview=guide]) [type=submit]').forEach(btn => btn.disabled = false)
  document.addEventListener('input', event => {
    const field = event.target
    if (!(field instanceof HTMLInputElement || field instanceof HTMLTextAreaElement) || !field.form?.dataset.preview) return
    field.setCustomValidity(field.required && field.value && !field.value.trim() ? 'Vyplňte prosím toto pole.' : '')
  }, { signal })
  document.addEventListener('submit', event => {
    const form = event.target
    if (!(form instanceof HTMLFormElement) || !form.dataset.preview) return
    event.preventDefault()
    if (form.dataset.preview !== 'guide') previewOnly(form)
  }, { signal })

  const host = document.querySelector<HTMLElement>('[data-guide]')
  if (host) {
    void import('./guide').then(({ setupGuide }) => {
      if (!signal.aborted) setupGuide(host, signal, previewOnly)
    })
  }
}
