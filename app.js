'use strict'
const modal = $('#modal')
let tab = 'explore', filter = 'all', selected = null, timer

// Male ikone su SVG linije. Za njih nije potrebna biblioteka.
const path = {
  search: 'M17 10a7 7 0 1 1-14 0a7 7 0 1 1 14 0m-2 5 6 6',
  pin: 'M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0m-5 0a3 3 0 1 1-6 0a3 3 0 1 1 6 0',
  grid: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  heart: 'M12 21 4 13C-3 6 6-1 12 6 18-1 27 6 20 13Z',
  activity: 'M8 5H5v16h14V5h-3M8 3h8v4H8zM8 12h8M8 16h6',
  help: 'M22 12a10 10 0 1 1-20 0a10 10 0 1 1 20 0M9 9a3 3 0 1 1 4 3q-1 .5-1 2m0 3h.01',
  calendar: 'M4 5h16v16H4zM4 10h16M8 3v4m8-4v4M8 14h2m4 0h2M8 17h2',
  plus: 'M12 5v14M5 12h14', close: 'M5 5l14 14M19 5 5 19',
  arrow: 'M4 12h16m-6-6 6 6-6 6'
}
const icon=(name,size=18)=>`<svg aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="${path[name]}"/></svg>`
const opt=(key,label)=>`<option value="${esc(key)}">${esc(label)}</option>`
const catMenu = () => categories.map(c => opt(c, catName(c))).join('')
const getTask = id => myTasks().find(t => t.id === Number(id))
const active=b=>`class="${b?'current':''}" aria-pressed="${b}"`

function alertUser(message) {
  const status = $('#status')
  const container = modal.open ? modal: document.body
  container.append(status)
  status.textContent = message
  clearTimeout(timer)
  timer = setTimeout(() => {status.textContent = ''}, 3600)
}

function save(message) {
  if (!persist()) alertUser(tr('Preglednik ne dozvoljava čuvanje. Izmjene traju do osvježavanja.', 'Storage unavailable. Changes will last until you reload.'))
  else if (message) alertUser(message)
}
const labels = () => ({
  explore: tr('Istraži', 'Explore'), saved: tr('Sačuvano', 'Saved'), activity: tr('Moje aktivnosti', 'My activity'), guide: tr('Kako radi?', 'How it works'),
  all: tr('Sve', 'All'), need: tr('Traže pomoć', 'Requests'), give: tr('Nude pomoć', 'Offers')
})

// Ponovo ispiši meni i filtere na odabranom jeziku.

function navigation(labels) {
  const icons = {explore:'grid', saved:'heart', activity:'activity', guide:'help'}
  let html = ''
  for (const name of Object.keys(icons)) {
    const selectedTab = name === 'guide' ? '' : active(tab === name)
    html += `<button data-nav="${name}" ${selectedTab}>${icon(icons[name])}${labels[name]}</button>`
  }
  return html
}

function updateLabels() {
  const l = labels()
  document.documentElement.lang = lang
  document.title = 'HelpSpot · '+tr('Pomoć u Sarajevu', 'Help in Sarajevo')
  $('#nav').setAttribute('aria-label', tr('Glavni meni', 'Main menu'))
  $('#nav').innerHTML = navigation(l)
  document.querySelectorAll('[data-lang]').forEach(b => {
    b.classList.toggle('current', b.dataset.lang === lang)
    b.setAttribute('aria-pressed', String(b.dataset.lang === lang))
  })
  $('#profiles').innerHTML = profileBar()
  $('#hero').hidden = tab !== 'explore'
  $('#welcome').innerHTML=`<div class="row place">${icon('pin')} Sarajevo, BiH</div>
  <h1>${tr('Pomoć u <em>komšiluku.</em>','Help <em>close to home.</em>')}</h1>
  <p>${tr('HelpSpot povezuje osobe smanjene pokretljivosti s volonterima za kupovinu, nošenje stvari i svakodnevne obaveze. Pomoć je besplatna.','HelpSpot connects people with limited mobility to local volunteers for shopping, carrying items and everyday errands. All help is free.')}</p>
  <div class="actions"><button class="primary" data-post="need">${icon('plus')}${tr('Trebam pomoć','I need help')}</button>
  <button class="green" data-post="give">${icon('heart')}${tr('Nudim pomoć','I can help')}</button></div>`
  $('#title').textContent = tab === 'explore'?tr('Objave u blizini', 'Nearby posts'): l[tab]
  $('#types').innerHTML=['all','need','give'].map(k=>`<button data-type="${k}" ${active(filter===k)}>${l[k]}</button>`).join('')
  const input = $('#search')
  input.placeholder = tr('Naselje, usluga ili ime…', 'Area, task or name…')
  input.setAttribute('aria-label', input.placeholder)
  $('#close').innerHTML = icon('close', 22)
  $('#close').setAttribute('aria-label', tr('Zatvori', 'Close'))
  $('#links').innerHTML = '<button data-nav="guide">'+l.guide+'</button>'
}

function person(name, give, extra = '') {
  const initial = Array.from(name)[0].toUpperCase()
  return `<div class="identity">
    <span class="avatar" aria-hidden="true">${esc(initial)}</span>
    <div><b>${esc(name)}${extra}</b><small>${role(give)}</small></div>
  </div>`
}

function timeText(due) {
  const [date, time] = localTime(due).split('T')
  const [year, month, day] = date.split('-')
  const today = localTime(Date.now()).slice(0, 10)
  const tomorrow = nextDay().slice(0, 10)
  let when = tr(day+'. '+month+'. '+year+'.', new Date(due).toLocaleDateString('en-GB', {timeZone: 'Europe/Sarajevo', day: 'numeric', month: 'short'}))
  if (date === today) when = tr('Danas', 'Today')
  if (date === tomorrow) when = tr('Sutra', 'Tomorrow')
  return when+' · '+time
}

function info(t) {
  return `<div class="info">
    <div class="meta">${icon('pin')}${esc(t.area)} · Sarajevo</div>
    <div class="meta">${icon('calendar')}${timeText(t.due)} · ${t.minutes} min</div>
  </div>`
}

function stateText(t) {
  if (t.state === 'Declined') return tr('Odgovor odbijen', 'Reply declined')
  if (t.state === 'Unavailable') return tr('Autor je odabrao drugu osobu', 'The author chose someone else')
  if (t.state === 'Matched') return tr('Prihvaćeno', 'Accepted')
  if (t.state === 'Completed') return tr('Završeno', 'Completed')
  if (t.state === 'Expired') return tr('Isteklo', 'Expired')
  if (t.state === 'Canceled') return tr('Otkazano', 'Canceled')
  if (t.mine) {
    const waiting = t.offers.filter(o => o.status === 'Pending').length
    if (waiting) return tr('Odgovori na čekanju', 'Pending replies')+' ('+waiting+')'
    return tr('Čeka se odgovor', 'Awaiting replies')
  }
  if (t.offered) return tr('Čeka se odluka autora', 'Waiting for the author')
  return tr('Otvoreno', 'Open')
}

function respond(t) {return t.give?tr('Zatraži pomoć', 'Request help'): tr('Ponudi pomoć', 'Offer help')}

function nextAction(t) {
  if (t.state === 'Matched') return tr('Otvori razgovor', 'Open chat')
  if (t.state !== 'Open') return tr('Detalji', 'Details')
  if (t.mine && !t.offers.length) return tr('Moja objava', 'My post')
  if (t.mine || t.offered) return tr('Poruke', 'Messages')
  return respond(t)
}

// Kartica uvijek pokazuje ulogu AUTORA. Dugme opisuje šta posjetilac može uraditi.

function card(t) {
  const ownMark = t.mine ? tr(' (ti)', ' (you)') : ''
  let heart = ''
  if (t.state === 'Open') {
    const label = t.saved ? tr('Ukloni iz sačuvanog', 'Remove from saved') : tr('Sačuvaj', 'Save')
    heart = `<button data-mark="${t.id}" aria-label="${label} · ${esc(t.title)}"
      aria-pressed="${t.saved}" class="heart ${t.saved?'current':''}">${icon('heart',22)}</button>`
  }
  let note = ''
  if (t.mine || t.offered) {
    let status = stateText(t)
    if (t.state === 'Matched') {
      const partner = t.mine ? t.offers[0].name : t.name
      status += ' · ' + esc(partner)
    }
    note = `<p class="note">${status}</p>`
  }
  return `<article class="${t.give?'give':'need'}">
    <div class="spread">${person(t.name,t.give,ownMark)}${heart}</div>
    <h3>${esc(t.title)}</h3>
    ${info(t)}
    ${note}
    <div class="bottom">
      <span class="pill">${catName(t.category)}</span>
      <button class="soft" data-open="${t.id}">${nextAction(t)} ${icon('arrow',16)}</button>
    </div>
  </article>`
}

// Tako pretraga za "Ilidza" pronalazi i "Ilidža".
const normalize = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replaceAll('đ', 'dj')

// Kombinujemo filtere i pretragu, zatim za svaku objavu pravimo karticu.

function renderList() {
  const list = $('#list')
  $('#heading').hidden = !user
  if (!user) {
    list.innerHTML = `<div class="start">
      <h2>${tr('Kako radi HelpSpot?', 'How does HelpSpot work?')}</h2>
      ${guideSteps()}<p class="note">${tr('Lokalni demo. Podaci ostaju u ovom pregledniku.', 'Local demo. Data stays in this browser.')}</p>
    </div>`
    return
  }
  const q = normalize($('#search').value.trim())
  const tasks = myTasks().filter(t => {
    if (tab === 'activity' && !t.mine && !t.offered) return false
    if (tab !== 'activity' && t.state !== 'Open') return false
    if (tab === 'saved' && !t.saved) return false
    if (filter === 'give' && !t.give) return false
    if (filter === 'need' && t.give) return false
    const words = [t.name, t.title, t.notes, t.area, catName(t.category)]
    return normalize(words.join(' ')).includes(q)
  })
  $('#count').textContent = tasks.length
  if (tasks.length) {
    list.innerHTML = tasks.map(card).join('')
    return
  }
  const filtered = q || filter !== 'all'
  let hint = tr('Nema otvorenih objava. Odaberi „Trebam pomoć“ ili „Nudim pomoć“ za prvu objavu.', 'No open posts. Choose “I need help” or “I can help” to create one.')
  if (tab === 'saved') hint = tr('Sačuvaj objavu klikom na srce.', 'Tap a heart to save a post.')
  if (tab === 'activity') hint = tr('Ovdje ćeš vidjeti svoje objave, poruke i odgovore.', 'Your posts, messages and replies will appear here.')
  if (filtered) hint = tr('Nema objava za ovu pretragu.', 'No posts match your search.')
  let action = ''
  if (filtered || tab !== 'explore') {
    action = `<button class="soft" data-clear>${filtered?tr('Ukloni filtere','Clear filters'):tr('Istraži objave','Explore posts')}</button>`
  }
  list.innerHTML = `<div class="empty"><p>${hint}</p>${action}</div>`
}

function render() {
  updateLabels()
  renderList()
}

function navigate(next, kind = 'all') {
  tab = next
  filter = kind
  $('#search').value = ''
  render()
}

function showModal(title, body) {
  clearTimeout(timer)
  $('#status').textContent = ''
  $('#content').innerHTML=`<h2 id="modalTitle">${title}</h2>${body}`
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
  $('#close').focus({preventScroll: true})
}

// Upute, obrazac i detalji koriste isti HTML dialog.

function guideSteps() {
  return `<ol class="steps">
    <li><b>${tr('Prijavi se', 'Sign in')}</b>
    ${tr('Napravi račun s imenom, prezimenom, naseljem, e-mailom i lozinkom. Jedan račun služi za obje uloge.', 'Create an account with your name, area, email and password. One account works for both roles.')}</li>
    <li><b>${tr('Objavi ili se javi', 'Post or reply')}</b>
    ${tr('Napiši koju pomoć tražiš ili nudiš, gdje i kada. Na tuđu objavu možeš poslati odgovor.', 'Say what help you need or can offer, where and when. You can also reply to someone else’s post.')}</li>
    <li><b>${tr('Dogovori detalje', 'Discuss the details')}</b>
    ${tr('U „Moje aktivnosti“ razmijenite poruke. Autor objave prihvata ili odbija odgovor. Osoba koja prima pomoć potvrđuje završetak.', 'Chat in My activity. The author accepts or declines a reply. The person receiving help confirms completion.')}</li>
  </ol>`
}

function showGuide() {
  selected = null
  const explain = tr(
    'Za probu otvori dvije kartice istog preglednika i u svakoj se prijavi drugim računom. Obje osobe moraju same poslati poruke. Koristi izmišljene podatke.',
    'For a demo, sign in to two different accounts in two tabs of the same browser. Each person sends their own messages. Use fictional details.'
  )
  showModal(tr('Kako radi HelpSpot?', 'How does HelpSpot work?'), guideSteps()+`
    <h3>${tr('Gdje su moji razgovori?', 'Where are my chats?')}</h3>
    <p>${tr('Otvori objavu u „Moje aktivnosti“. Svaka osoba koja se javi ima zaseban razgovor s autorom. Nakon odbijanja taj se razgovor zatvara.', 'Open a post in My activity. Each reply starts a separate conversation with the author. Declining a reply closes that conversation.')}</p>
    <h3>${tr('Lokalni demo', 'Local demo')}</h3>
    <p>${explain}</p>
    <p class="note">${tr('Podaci ostaju u ovom pregledniku. Ne šalji kućnu adresu, lozinku ili novac. HelpSpot nije za hitne slučajeve.', 'Data stays in this browser. Never share a home address, password or money. HelpSpot is not for emergencies.')}</p>`)
}

function authorLabel() {
  return '<p class="author">'+tr('Objavljuješ kao ', 'Posting as ')+esc(displayName(currentAccount()))+'</p>'
}

// Isti obrazac služi za zahtjev i ponudu.

function post(give) {
  selected = null
  const title = give?tr('Nudim pomoć', 'I can help'): tr('Trebam pomoć', 'I need help')
  const subtitle = give?tr('Volontiraš. Osobe kojima treba pomoć mogu ti se javiti.', 'You are volunteering. Someone who needs help can reply.'): tr('Tražiš pomoć. Volonteri ti mogu poslati ponude.', 'You are asking for help. Volunteers can send you offers.')
  const example = give?tr('Mogu ponijeti namirnice', 'I can carry shopping bags'): tr('Pomoć s namirnicama', 'Help with groceries')
  showModal(title,`<div class="box ${give?'give':''}">${subtitle}</div>
  <form data-kind="create" data-give="${give}">
  ${authorLabel()}
  <label>${give?tr('Kako možeš pomoći?','What help can you offer?'):tr('Za šta ti treba pomoć?','What do you need help with?')}
  <input name="title" required maxlength="65" placeholder="${example}"></label>
  <div class="pair">
  <label>${tr('Kategorija','Category')}<select name="category">${catMenu()}</select></label>
  <label>${tr('Naselje','Area')}<input name="area" required maxlength="50" value="${esc(currentAccount().area)}"></label></div>
  <label>${tr('Termin po vremenu u Sarajevu','Date and time in Sarajevo')}
  <input name="when" type="datetime-local" required value="${nextDay()}" min="${localTime(Date.now()+60000)}" max="${localTime(Date.now()+31*24*hour)}"></label>
  <label>${tr('Trajanje','Duration')}<select name="minutes">${[15,20,30,45,60,90].map(n=>opt(n,n+' min')).join('')}</select></label>
  <label>${tr('Detalji','Details')}<textarea name="notes" required maxlength="400" placeholder="${give?tr('Napiši šta možeš uraditi i imaš li ograničenja.','Describe what you can do and any limitations.'):tr('Npr. dvije lagane kese do ulaza s rampom.','For example, two light bags to the entrance with a ramp.')}"></textarea></label>
  <p class="note">${tr('Koristi izmišljene podatke. Izostavi telefon, kućnu adresu i zdravstvene podatke.','Use fictional details. Leave out phone numbers, home addresses and health information.')}</p>
  <button class="${give?'green':'primary'}">${give?tr('Objavi ponudu','Post offer'):tr('Objavi zahtjev','Post request')}</button></form>`)
}

function actionButton(action, label, style='outline', offer=0) {
  return `<button data-action="${action}" data-offer="${offer}" class="${style}">${label}</button>`
}

function replyForm(t) {
  const question = t.give ? tr('Opiši šta ti treba', 'What help do you need?') : tr('Kako možeš pomoći?', 'How can you help?')
  const send = t.give ? tr('Pošalji zahtjev', 'Send request') : tr('Pošalji ponudu', 'Send offer')
  return `<form data-kind="offer">
    <h3>${respond(t)}</h3>
    ${authorLabel()}
    <label>${question}<textarea id="intro" name="intro" maxlength="220" required></textarea></label>
    <button class="${t.give?'primary':'green'}">${send}</button>
  </form>`
}

// Svaki odgovor ima svoj razgovor. ID odgovora povezuje poruke s pravom osobom.

function conversation(t, reply) {
  const other = t.mine ? reply.name : t.name
  const declined = reply.status === 'Declined'
  const pending = t.state === 'Open' && reply.status === 'Pending'
  let html = `<section class="thread" id="thread-${reply.id}">
    <div class="box ${t.give?'':'give'}">
      ${person(reply.name, !t.give, t.mine ? '' : tr(' (ti)', ' (you)'))}
      <p>${esc(reply.intro)}</p>
    </div>`
  if (declined) {
    html += `<p><b>${tr('Odgovor odbijen', 'Reply declined')}</b></p>`
  }
  if (reply.status === 'Accepted') {
    html += `<p><b>${tr('Odgovor prihvaćen', 'Reply accepted')}</b></p>`
  }
  if (reply.messages.length || pending || t.state === 'Matched') {
    html += `<h3>${tr('Razgovor', 'Chat')} · ${esc(other)}</h3>
      <div class="chat" role="log">`
    for (const m of reply.messages) {
      const mine = m.user === user
      const name = mine ? tr('Ti', 'You') : other
      html += `<p class="${mine?'mine':''}"><b>${esc(name)}</b><br>${esc(m.body)}</p>`
    }
    html += '</div>'
  }
  if (pending || t.state === 'Matched') {
    html += `<form data-kind="message">
      <input type="hidden" name="offer" value="${reply.id}">
      <label>${tr('Poruka za', 'Message to')} ${esc(other)}
        <input name="body" id="message-${reply.id}" required maxlength="400" autocomplete="off">
      </label>
      <button class="primary">${tr('Pošalji poruku', 'Send message')}</button>
    </form>`
  }
  if (pending && t.mine) {
    html += `<div class="decision">
      ${actionButton('accept', tr('Prihvati','Accept'), 'green', reply.id)}
      ${actionButton('decline', tr('Odbij','Decline'), 'outline', reply.id)}
    </div>`
  }
  if (pending && !t.mine) {
    html += actionButton('withdraw', tr('Povuci odgovor','Withdraw reply'))
  }
  return html + '</section>'
}

function showTask(id) {
  const t = getTask(id)
  if (!t) {
    modal.close()
    alertUser(tr('Objava više nije dostupna.', 'Post is no longer available.'))
    return
  }
  selected = t.id
  const ownMark = t.mine ? tr(' (ti)', ' (you)') : ''
  let body = `<div class="${t.give?'give':''}">
    ${person(t.name,t.give,ownMark)}
    <p class="note">${catName(t.category)} · ${stateText(t)}</p>
    ${info(t)}
    <p>${esc(t.notes)}</p>
  </div>`

  if (t.state === 'Open' && !t.mine && !t.offered) body += replyForm(t)
  if (t.state === 'Open' && t.mine) {
    body += `<h3>${t.give?tr('Ko traži tvoju pomoć?','Who needs your help?'):tr('Ko nudi pomoć?','Who can help?')}</h3>`
    if (!t.offers.length) {
      body += `<p>${tr('Još nema odgovora. Ovdje ćeš vidjeti ko se javio.', 'No replies yet. Replies will appear here.')}</p>`
    } else {
      body += `<p class="note">${tr('Možeš poslati poruku prije odluke. Prihvati samo jednu osobu.', 'You can chat before deciding. Choose one person to accept.')}</p>`
    }
  }
  for (const reply of t.offers) body += conversation(t, reply)
  if (t.state === 'Matched') {
    const requester = t.mine ? !t.give : t.give
    if (requester) {
      body += actionButton('finish',tr('Potvrdi završetak','Confirm completion'),'green')
    } else {
      body += `<p class="note">${tr('Osoba koja prima pomoć potvrđuje završetak.', 'The person receiving help confirms completion.')}</p>`
    }
    if (!t.mine) body += actionButton('leave', tr('Odustani od dogovora', 'Leave match'))
  }
  if (t.mine && ['Open','Matched','Expired'].includes(t.state)) {
    body += actionButton('cancel',tr('Otkaži objavu','Cancel post'))
  }
  showModal(esc(t.title),body)
  for (const log of document.querySelectorAll('.chat')) log.scrollTop = log.scrollHeight
}

// Osvježi razgovor bez gubitka teksta koji korisnik još piše.

function refreshTask(sentTo) {
  const inputs = document.querySelectorAll('#intro, [name=body]')
  const focused = document.activeElement.id
  const scroll = modal.scrollTop
  showTask(selected)
  for (const old of inputs) {
    const field = $('#'+old.id)
    if (field && old.id !== 'message-'+sentTo) field.value = old.value
  }
  modal.scrollTop = scroll
  if (sentTo) $('#message-'+sentTo)?.focus()
  else if (focused) document.getElementById(focused)?.focus({preventScroll:true})
}

// Promijeni podatke, osvježi prikaz i sačuvaj u pregledniku.

function act(d) {
  try {
    const id = change(d)
    const msg = {
      create: tr('Objava je dodana.', 'Post created.'), offer: tr('Odgovor je poslan.', 'Reply sent.'),
      decline: tr('Odgovor je odbijen.', 'Reply declined.'),
      withdraw: tr('Odgovor je povučen.', 'Reply withdrawn.'), accept: tr('Dogovor potvrđen.', 'Match confirmed.'),
      message: tr('Poruka je poslana.', 'Message sent.'), cancel: tr('Objava otkazana.', 'Post canceled.'),
      leave: tr('Dogovor je prekinut.', 'Match ended.'), finish: tr('Zadatak je završen. Hvala!', 'Task completed. Thank you!'),
      save: tr('Sačuvano.', 'Saved.'), unsave: tr('Uklonjeno iz sačuvanog.', 'Removed from saved.')
    }
    if (['save', 'unsave'].includes(d.action)) {
      renderList()
      document.querySelector('[data-mark="'+id+'"]')?.focus({preventScroll: true})
    } else if (['create', 'offer'].includes(d.action)) {
      navigate('activity')
      showTask(id)
    } else if (['message', 'accept', 'decline'].includes(d.action)) {
      renderList()
      refreshTask(d.action === 'message' ? d.offer : null)
    } else {
      modal.close()
      navigate('activity')
    }
    save(msg[d.action])
  } catch (error) {
    alertUser(error.message)
  }
}

// Jedan listener obrađuje i dugmad koja su nastala poslije učitavanja stranice.
document.addEventListener('click', event => {
  const b = event.target.closest('button')
  if (!b) return
  const d = b.dataset
  if (b.id === 'close') {
    pending = null
    modal.close()
    return
  }
  if (d.account) {
    if (d.account === 'logout') logout()
    else if (d.account === 'delete') deleteAccount()
    else accountDialog(d.account)
    return
  }
  if (d.lang) {
    lang = d.lang
    render()
    save()
    return
  }
  if (d.nav) {
    if (d.nav === 'guide') showGuide()
    else if (d.nav === 'explore') navigate('explore')
    else requireAccount(() => navigate(d.nav))
    return
  }
  if (d.post) {
    requireAccount(() => post(d.post === 'give'))
    return
  }
  if (d.type) {
    filter = d.type
    render()
    document.querySelector('[data-type="'+d.type+'"]')?.focus({preventScroll: true})
    return
  }
  if (d.mark) {
    const t = getTask(d.mark)
    if (t) act({id: t.id, action: t.saved?'unsave': 'save'})
    return
  }
  if (d.open) {
    showTask(Number(d.open))
    return
  }
  if ('clear' in d) {
    const filtered = $('#search').value || filter !== 'all'
    navigate(filtered ? tab: 'explore')
    return
  }
  if (d.action) {
    const ask = ['accept', 'decline', 'finish', 'leave', 'cancel', 'withdraw']
    if (ask.includes(d.action) && !confirm(b.textContent.trim()+'?')) return
    act({action: d.action, id: selected, offer: Number(d.offer)})
  }
})

// Bez osvježavanja stranice pročitaj polja obrasca i odredi radnju.
modal.onsubmit = async e => {
  e.preventDefault()
  const form = e.target
  const data = Object.fromEntries(new FormData(form))
  if (['login', 'register', 'setup', 'profile'].includes(form.dataset.kind)) {
    const button = form.querySelector('button')
    if (button.disabled) return
    button.disabled = true
    try { await submitAccount(form.dataset.kind, data, form) }
    catch (error) { if (form.isConnected) alertUser(error.message) }
    finally { button.disabled = false }
    return
  }
  if (data.minutes) data.minutes = Number(data.minutes)
  if (data.offer) data.offer = Number(data.offer)
  data.action = form.dataset.kind
  data.give = form.dataset.give === 'true'
  data.id = selected
  act(data)
}

// Početno učitavanje i pretraga.
for (const item of document.querySelectorAll('[data-icon]'))item.innerHTML = icon(item.dataset.icon)
$('#search').oninput = renderList
modal.oncancel = () => { pending = null }
modal.onclose = () => {
  if (modal.open) return
  pending = null
  selected = null
  $('#content').textContent = ''
}

// Kartice istog preglednika dijele objave, ali svaka pamti svoj račun.
window.addEventListener('storage', event => {
  if (event.key !== key && event.key !== null) return
  board = loadBoard()
  if (user && !currentAccount()) {
    logout()
    return
  }
  render()
  if (modal.open && selected) refreshTask()
})

render()
setInterval(() => {
  if (modal.open || document.hidden || document.activeElement.closest('#list')) return
  renderList()
}, 60000)
