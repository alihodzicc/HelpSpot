'use strict'
const $ = selector => document.querySelector(selector)

// Tekst korisnika prikazujemo kao tekst, čak i ako sadrži HTML oznake.
const esc = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;')
const areas = ['Centar', 'Stari Grad', 'Novo Sarajevo', 'Novi Grad', 'Ilidža']
const categories = ['Groceries', 'Carrying', 'Errands', 'Other']
const hour = 3600000
const key = 'helpspot.accounts.1'
let lang = 'bs'

// Prvi argument je bosanski, drugi engleski. Korisničke poruke ne prevodimo.
const tr = (bs, en) => lang === 'bs'?bs: en

function catName(category) {
  const names = {
    Groceries: tr('Kupovina', 'Groceries'),
    Carrying: tr('Nošenje stvari', 'Carrying'),
    Errands: tr('Obaveze', 'Errands'),
    Other: tr('Ostalo', 'Other')
  }
  return names[category] || names.Other
}
const role = gives => gives?tr('Nudi pomoć', 'Offers help'): tr('Traži pomoć', 'Needs help')

// Svaki primjer sadrži ime, vrstu objave, kategoriju, naselje, trajanje, naslov i opis.

// true znači da autor nudi pomoć. false znači da autor traži pomoć.
const samples = [
  ['Lejla', false, 0, 0, 30, ['Preuzimanje namirnica', 'Grocery pickup'], ['Koristim hodalicu. Može li neko preuzeti dvije već plaćene kese i donijeti ih do rampe na ulazu u market?', 'I use a walker. Could someone collect two prepaid bags and bring them to the ramp at the market entrance?']],
  ['Amir', true, 1, 2, 30, ['Mogu ponijeti kutije', 'I can carry boxes'], ['Mogu pomoći s dvije manje kutije do 5 kg. Slobodan sam pola sata u blizini muzeja.', 'I can carry two small boxes up to 5 kg each. I have half an hour near the museum.']],
  ['Sara', false, 2, 1, 20, ['Povrat knjiga u biblioteku', 'Return library books'], ['Trebam pomoć da vratim tri knjige. Mogu doći do klupe ispred parka.', 'I need help returning three books. I can meet at the bench outside the park.']],
  ['Dino', true, 2, 3, 45, ['Mogu preuzeti paket', 'I can pick up a parcel'], ['Mogu preuzeti već plaćen paket iz prodavnice i donijeti ga do pristupačnog ulaza.', 'I can collect a prepaid parcel from a store and bring it to a step-free entrance.']],
  ['Ema', false, 1, 4, 15, ['Pomoć s koferom', 'Help with a suitcase'], ['Treba mi pomoć da prenesem mali kofer od stanice do taksi stajališta.', 'I need a hand carrying a small suitcase from the bus stop to the taxi stand.']],
  ['Hana', true, 0, 0, 60, ['Pomoć na pijaci', 'Help at the market'], ['Mogu pomoći pri odabiru voća i ponijeti kese do stanice.', 'I can help choose fruit and carry your shopping to the bus stop.']]
]
const localized = v => Array.isArray(v)?v[lang === 'bs'?0: 1]: v

function localTime(ms) {
  return new Date(ms).toLocaleString('sv-SE', {timeZone: 'Europe/Sarajevo'}).slice(0, 16).replace(' ', 'T')
}

function toTimestamp(when) {
  // Sarajevo koristi UTC+1 zimi i UTC+2 ljeti. Provjerimo koji pomak odgovara terminu.
  const utc = Date.parse(when+'Z')
  return [utc-7200000, utc-3600000].find(ms => Number.isFinite(ms) && localTime(ms) === when)
}

function nextDay() {
  return localTime(Date.now()+86400000).slice(0, 10)+'T15:00'
}

function sampleTime(i) {
  return toTimestamp(localTime(Date.now()+(i<3?24: 48)*hour).slice(0, 10)+'T'+[10, 12, 15, 9, 11, 14][i].toString().padStart(2, '0')+':00')
}

function fresh() {
  const tasks = samples.map(([name, give, cat, area, minutes, title, notes], i) => ({
    id: i+1, owner: 'sample', name, give, title, notes, category: categories[cat], area: areas[area],
    minutes, due: sampleTime(i), state: 'Open', offers: [], messages: [], saved: []
  }))
  return {tasks, accounts: [], next: 7}
}

function loadBoard() {
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    if (saved?.accounts && saved.tasks) return saved
  } catch {}
  return fresh()
}
let board = loadBoard()
// Stare prijave bez lozinke ne vrijede u novoj verziji.
const sessionKey = key + '.volunteer'
function activeId() {
  try {
    const id = Number(sessionStorage.getItem(sessionKey))
    if (board.accounts.some(a => a.id === id && a.passwordHash)) return id
  } catch {}
  return null
}
let user = activeId()

// Jedan gost po lokalnoj ploči. Ne upisujemo ga u listu računa.
const actorId = () => user ?? 'guest'
const guestName = () => tr('Gost', 'Guest')
try {
  if (localStorage.getItem('helpspot.lang') === 'en') lang = 'en'
} catch {}

function persist() {
  try {
    localStorage.setItem(key, JSON.stringify(board))
    localStorage.setItem('helpspot.lang',lang)
    if (user) sessionStorage.setItem(sessionKey,String(user))
    else sessionStorage.removeItem(sessionKey)
    return true
  } catch {
    return false
  }
}

function refreshSamples() {
  for (const t of board.tasks)if (t.owner === 'sample' && t.state === 'Open' && t.due<=Date.now())t.due = sampleTime(t.id-1)
}

function guard(ok, msg = tr('Ova radnja više nije dostupna.', 'This action is no longer available.')) {
  if (!ok) throw Error(msg)
}

// Jedino ova funkcija mijenja objave. Svaka radnja ima svoje uslove.

function change(data, person, input) {
  const author = data.accounts.find(account => account.id === person)
  guard(author?.passwordHash || person === 'guest')
  const volunteerOnly = tr('Za volontiranje se prijavi ili kreiraj račun.', 'Sign in or create an account to volunteer.')
  const name = author ? displayName(author) : (input.nickname || '').trim().slice(0, 30)
  const now = Date.now()
  const field = (k, max) => {
    const v = input[k]
    guard(typeof v === 'string' && v.trim() && v.length<=max, tr('Provjeri sva obavezna polja.', 'Check all required fields.'))
    return v.trim()
  }
  // Nova objava još nema odgovora ni poruka.
  if (input.action === 'create') {
    if (input.give) guard(author, volunteerOnly)
    const due = toTimestamp(field('when', 16))
    guard(due>now && due<=now+31*24*hour, tr('Odaberi budući termin unutar 31 dana po vremenu u Sarajevu.', 'Choose a future Sarajevo time within 31 days.'))
    guard(categories.includes(input.category) && [15, 20, 30, 45, 60, 90].includes(input.minutes))
    const title = field('title', 65), notes = field('notes', 400)
    const entry = {id: data.next++, owner: person, give: input.give === true, name, title, notes, category: input.category, area: field('area', 50),
      minutes: input.minutes, due, state: 'Open', offers: [], messages: [], saved: []}
    data.tasks.unshift(entry)
    return entry.id
  }
  const task = data.tasks.find(x => x.id === input.id)
  guard(task)
  const mine = task.owner === person, open = task.state === 'Open' && task.due>now
  const reply = task.offers.find(o => o.user === person)
  const matched = task.state === 'Matched' && (mine || reply)
  // Kada autor nudi pomoć, osoba koja odgovara je primalac pomoći.
  const requester = mine ? !task.give: task.give
  switch (input.action) {
  case 'save':
    guard(open)
    if (!task.saved.includes(person)) task.saved.push(person)
    break
  case 'unsave': task.saved = task.saved.filter(x => x !== person); break
  case 'offer': {
    // Odgovor na zahtjev je ponuda pomoći, pa mora doći od volontera.
    if (!task.give) guard(author, volunteerOnly)
    guard(open && !mine && !reply)
    const intro = field('intro', 220)
    task.offers.push({id: data.next++, user: person, name, intro})
    if (task.owner === 'sample') {
      task.state = 'Matched'
      task.messages.push({user: 'sample', body: ['Dogovoreno! Možemo li se naći kod pristupačnog ulaza?', 'Agreed! Can we meet at the step-free entrance?']})
    }
    break
  }
  case 'withdraw':
    guard(task.state === 'Open' && reply)
    task.offers = task.offers.filter(o => o.user !== person)
    break
  case 'accept': {
    const selected = task.offers.find(o => o.id === input.offer)
    guard(mine && open && selected)
    task.offers = [selected]
    task.state = 'Matched'
    break
  }
  case 'message':
    guard(matched && input.match === task.offers[0].id)
    task.messages.push({user: person, body: field('body', 400)})
    if (task.owner === 'sample') task.messages.push({user: 'sample', body: ['Hvala na poruci. Ovo je probni razgovor.', 'Thanks for your message. This is a simulated chat.']})
    break
  case 'finish':
    guard(matched && (requester || task.owner === 'sample'))
    task.state = 'Completed'
    task.messages = []
    break
  case 'leave':
    guard(matched && !mine)
    task.state = 'Open'
    task.offers = []
    task.messages = []
    break
  case 'cancel':
    guard(mine && ['Open', 'Matched'].includes(task.state))
    task.state = 'Canceled'
    task.messages = []
    task.offers = []
    break
  default: guard(false)
  }
  return task.id
}

// Prikaži otvorene objave i historiju trenutnog profila.

function visible(data, person) {
  const list = []
  for (const task of data.tasks) {
    const mine = task.owner === person, offered = task.offers.some(o => o.user === person)
    const state = task.state === 'Open' && task.due<=Date.now()?'Expired': task.state
    if (!mine && !offered && state !== 'Open') continue
    const {id, name, category, area, due, minutes, give} = task
    list.push({id, name: name || guestName(), category, area, due, minutes, give, mine, offered, state,
      title: localized(task.title), notes: localized(task.notes), demo: task.owner === 'sample', saved: task.saved.includes(person),
      offers: task.offers.filter(o => mine || o.user === person).map(({id, name, intro}) => ({id, name: name || guestName(), intro})),
      messages: state === 'Matched'?task.messages.map(m => ({mine: m.user === person, body: localized(m.body)})): []})
  }
  return list
}
