import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'

const json = name => JSON.parse(readFileSync('src/data/' + name + '.json', 'utf8'))
const models = new Set(json('models').map(m => m.id))
const outcomes = json('guide-results')

test('Průvodce pokrývá všechny kombinace a používá ověřené modely', () => {
  const guide = readFileSync('src/content/stranky/pruvodce.html', 'utf8')
  let expected = ['']
  for (const [field, count] of [['where', 7], ['room_quantity', 5], ['heat', 2], ['aesthetics', 2]]) {
    const choices = [...guide.matchAll(/<input\b[^>]+type="radio"[^>]+>/g)]
      .filter(([tag]) => tag.includes('name="' + field + '"'))
      .map(([tag]) => tag.match(/value="(\d+)"/)[1])
    assert.equal(new Set(choices).size, count)
    expected = expected.flatMap(prefix => choices.map(id => prefix ? prefix + '-' + id : id))
  }
  assert.deepEqual(Object.keys(outcomes).sort(), expected.sort())
  for (const [selection, ids] of Object.entries(outcomes)) {
    assert.equal(new Set(ids).size, ids.length, selection)
    for (const id of ids) assert.ok(models.has(id), 'Chybí model ' + id + ' pro ' + selection)
  }
  assert.deepEqual(outcomes['61-63-68-70'], ['138', '143'])
  assert.deepEqual(outcomes['61-64-68-70'], ['164', '113', '145'])
  assert.deepEqual(expected.filter(key => outcomes[key].length === 0),
    ['74-63-69-71', '75-63-69-71', '76-63-69-71'])
})

test('Poptávky mají platná ID. Statické formuláře nemají síťový cíl ani původní ověřovací údaje.', () => {
  for (const path of readdirSync('src/content', { recursive: true }).filter(p => p.endsWith('.html'))) {
    const html = readFileSync('src/content/' + path, 'utf8')
    for (const [tag] of html.matchAll(/<form\b[^>]*>/gi)) {
      assert.match(tag, /method="dialog"/, path)
      assert.doesNotMatch(tag, /\baction=/i, path)
    }
    assert.doesNotMatch(html, /data-sitekey|recaptcha_token|\bformaction=|name="_do"|do=[^"]*showDemand/i, path)
    for (const [tag] of html.matchAll(/<a\b[^>]*data-request="model"[^>]*>/g)) {
      assert.ok(models.has(tag.match(/data-model-id="(\d+)"/)?.[1]), path)
    }
  }
})

