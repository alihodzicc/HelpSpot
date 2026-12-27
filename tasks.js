'use strict'
const $ = selector => document.querySelector(selector)

// Tekst korisnika prikazujemo kao tekst, čak i ako sadrži HTML oznake.
function esc(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}
const categories = ['Groceries', 'Carrying', 'Errands', 'Other']
const hour = 3600000
const key = 'helpspot.accounts.2'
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

// Ranija verzija imala je i izmišljene objave i anonimne goste.
// Prenosimo samo podatke vezane za račune. Stara kopija ostaje netaknuta.
function loadBoard() {
  try {
    const saved = localStorage.getItem(key)
    if (saved) return JSON.parse(saved)

    const old = JSON.parse(localStorage.getItem('helpspot.accounts.1'))
    if (old) {
      const hasAccount = id => old.accounts.some(a => a.id === id)
      old.tasks = old.tasks.filter(task => hasAccount(task.owner))
      for (const task of old.tasks) {
        task.saved = task.saved.filter(hasAccount)
        task.offers = task.offers.filter(reply => hasAccount(reply.user))
        const chosen = task.state === 'Matched' || task.state === 'Completed'
        if (chosen && !task.offers.length) task.state = 'Canceled'
        for (const reply of task.offers) {
          reply.status = chosen ? 'Accepted' : 'Pending'
          reply.messages = chosen ? task.messages : []
        }
        delete task.messages
      }
      return old
    }
  } catch {}
  return {tasks: [], accounts: [], next: 1}
}

let board = loadBoard()
const sessionKey = key + '.user'

function activeId() {
  try {
    const id = Number(sessionStorage.getItem(sessionKey))
    if (board.accounts.some(a => a.id === id && a.passwordHash)) return id
  } catch {}
  return null
}

let user = activeId()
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

// Svako pravilo ima istu provjeru. Ako uslov nije ispunjen, prekini radnju.
function guard(ok, msg = tr('Ova radnja više nije dostupna.', 'This action is no longer available.')) {
  if (!ok) throw Error(msg)
}

function field(value, max) {
  guard(typeof value === 'string' && value.trim() && value.length <= max,
    tr('Provjeri sva obavezna polja.', 'Check all required fields.'))
  return value.trim()
}

// Obje uloge koriste isti obrazac. give je true kada autor nudi pomoć.
function createTask(input, account) {
  const due = toTimestamp(field(input.when, 16))
  const now = Date.now()
  guard(due > now && due <= now + 31*24*hour,
    tr('Odaberi budući termin unutar 31 dana po vremenu u Sarajevu.', 'Choose a future Sarajevo time within 31 days.'))
  guard(categories.includes(input.category))
  guard([15, 20, 30, 45, 60, 90].includes(input.minutes))

  const task = {
    id: board.next,
    owner: account.id,
    name: displayName(account),
    give: input.give === true,
    title: field(input.title, 65),
    area: field(input.area, 50),
    notes: field(input.notes, 400),
    category: input.category,
    minutes: input.minutes,
    due,
    state: 'Open',
    offers: [],
    saved: []
  }
  board.next++
  board.tasks.unshift(task)
  return task.id
}

// Odgovor ima vlastiti status i svoj razgovor. Autor objave donosi odluku.
function change(input) {
  const account = currentAccount()
  guard(account?.passwordHash, tr('Prvo se prijavi.', 'Please sign in first.'))
  if (input.action === 'create') return createTask(input, account)

  const task = board.tasks.find(t => t.id === input.id)
  guard(task)
  const mine = task.owner === user
  const open = task.state === 'Open' && task.due > Date.now()
  const myReply = task.offers.find(o => o.user === user)
  const reply = task.offers.find(o => o.id === input.offer)
  const matched = task.state === 'Matched'

  switch (input.action) {
    case 'save':
      guard(open)
      if (!task.saved.includes(user)) task.saved.push(user)
      break
    case 'unsave':
      task.saved = task.saved.filter(id => id !== user)
      break
    case 'offer':
      guard(open && !mine && !myReply)
      task.offers.push({
        id: board.next, user, name: displayName(account),
        intro: field(input.intro, 220), status: 'Pending', messages: []
      })
      board.next++
      break
    case 'message':
      // Pisati mogu samo autor i osoba koja je poslala taj odgovor.
      guard(reply && (mine || reply.user === user))
      if (open) guard(reply.status === 'Pending')
      else guard(matched && reply.status === 'Accepted')
      reply.messages.push({user, body: field(input.body, 400)})
      break
    case 'accept':
      guard(mine && open && reply?.status === 'Pending')
      reply.status = 'Accepted'
      task.state = 'Matched'
      break
    case 'decline':
      guard(mine && open && reply?.status === 'Pending')
      reply.status = 'Declined'
      break
    case 'withdraw':
      guard(open && myReply?.status === 'Pending')
      task.offers = task.offers.filter(o => o.user !== user)
      break
    case 'leave':
      guard(matched && myReply?.status === 'Accepted')
      task.offers = task.offers.filter(o => o.user !== user)
      task.state = 'Open'
      break
    case 'finish':
      // Kad autor nudi pomoć, završetak potvrđuje osoba čiji je zahtjev prihvaćen.
      guard(matched)
      if (task.give) guard(myReply?.status === 'Accepted')
      else guard(mine)
      task.state = 'Completed'
      break
    case 'cancel':
      guard(mine && (task.state === 'Open' || matched))
      task.state = 'Canceled'
      break
    default:
      guard(false)
  }
  return task.id
}

// Za prikaz odaberi samo razgovore u kojima učestvuje prijavljena osoba.
function myTasks() {
  if (!currentAccount()) return []
  const list = []
  for (const task of board.tasks) {
    const mine = task.owner === user
    const myReply = task.offers.find(o => o.user === user)
    let state = task.state
    if (state === 'Open' && task.due <= Date.now()) state = 'Expired'
    if (!mine && !myReply && state !== 'Open') continue

    let offers = task.offers.filter(o => mine || o.user === user)
    if (mine && (state === 'Matched' || state === 'Completed')) {
      offers = offers.filter(o => o.status === 'Accepted')
    }
    if (myReply?.status === 'Declined') state = 'Declined'
    if (myReply?.status === 'Pending' && ['Matched', 'Completed'].includes(state)) {
      state = 'Unavailable'
    }
    list.push({...task, state, mine, offered: Boolean(myReply), offers, saved: task.saved.includes(user)})
  }
  return list
}
