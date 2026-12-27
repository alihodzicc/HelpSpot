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
const myTasks = () => visible(board, actorId())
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

function updateLabels() {
  const l = labels()
  document.documentElement.lang = lang
  document.title = 'HelpSpot · '+tr('Pomoć u Sarajevu', 'Help in Sarajevo')
  $('#nav').setAttribute('aria-label', tr('Glavni meni', 'Main menu'))
  $('#nav').innerHTML=['explore','saved','activity','guide'].map((key,i)=>`<button data-nav="${key}" ${key==='guide'?'':active(tab===key)}>${icon(['grid','heart','activity','help'][i])}${l[key]}</button>`).join('')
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
  return `<div class="identity"><span class="avatar" aria-hidden="true">${esc(Array.from(name)[0].toUpperCase())}</span><div><b>${esc(name)}${extra}</b><small>${role(give)}</small></div></div>`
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
  return `<div class="info"><div class="meta">${icon('pin')}${esc(t.area)} · Sarajevo</div><div class="meta">${icon('calendar')}${timeText(t.due)} · ${t.minutes} min</div></div>`
}

function stateText(t) {
  if (t.state === 'Matched') return tr('Dogovoreno', 'Matched')
  if (t.state === 'Completed') return tr('Završeno', 'Completed')
  if (t.state === 'Expired') return tr('Isteklo', 'Expired')
  if (t.state === 'Canceled') return tr('Otkazano', 'Canceled')
  if (t.mine) return t.offers.length?tr('Odgovori', 'Replies')+' ('+t.offers.length+')': tr('Čeka se odgovor', 'Awaiting replies')
  if (t.offered) return tr('Čeka se potvrda', 'Awaiting approval')
  return tr('Otvoreno', 'Open')
}

function respond(t) {return t.give?tr('Zatraži pomoć', 'Request help'): tr('Ponudi pomoć', 'Offer help')}

function nextAction(t) {
  if (t.state === 'Matched') return tr('Otvori razgovor', 'Open chat')
  if (t.state !== 'Open') return tr('Detalji', 'Details')
  if (t.mine) return t.offers.length?tr('Pregledaj', 'Review'): tr('Moja objava', 'My post')
  if (t.offered) return tr('Moj odgovor', 'My reply')
  return respond(t)
}

// Kartica uvijek pokazuje ulogu AUTORA. Dugme opisuje šta posjetilac može uraditi.

function card(t) {
  const saveText = t.saved?tr('Ukloni iz sačuvanog', 'Remove from saved'): tr('Sačuvaj', 'Save')
  const saveButton=t.state==='Open'?`<button data-mark="${t.id}" aria-label="${saveText} · ${esc(t.title)}" aria-pressed="${t.saved}" class="heart ${t.saved?'current':''}">${icon('heart',22)}</button>`:''
  return `<article class="${t.give?'give':'need'}"><div class="spread">${person(t.name,t.give,t.mine?tr(' (ti)',' (you)'):'')}${saveButton}</div>
  <h3>${esc(t.title)}</h3>${info(t)}
  ${t.mine||t.offered?`<p class="note" >${stateText(t)}${t.state==='Matched'?` · ${esc(t.mine?t.offers[0].name:t.name)}`:''}</p>`:''}
  <div class="bottom"><span class="pill">${catName(t.category)}</span><button class="soft" data-open="${t.id}">${nextAction(t)} ${icon('arrow',16)}</button></div></article>`
}

// Tako pretraga za "Ilidza" pronalazi i "Ilidža".
const normalize = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replaceAll('đ', 'dj')

// Kombinujemo filtere i pretragu, zatim za svaku objavu pravimo karticu.

function renderList() {
  const q = normalize($('#search').value.trim())
  const tasks = myTasks().filter(t => {
    if (tab === 'activity' && !t.mine && !t.offered) return false
    if (tab !== 'activity' && t.state !== 'Open') return false
    if (tab === 'saved' && !t.saved) return false
    if (filter === 'give' && !t.give) return false
    if (filter === 'need' && t.give) return false
    return normalize([t.name, t.title, t.notes, t.area, catName(t.category)].join(' ')).includes(q)
  })
  $('#count').textContent = tasks.length
  const filtered = q || filter !== 'all'
  let hint = tr('Sačuvaj objavu klikom na srce.', 'Tap a heart to save a post.')
  if (tab === 'activity') hint = tr('Ovdje ćeš vidjeti svoje objave i odgovore.', 'Your posts and replies will appear here.')
  if (filtered) hint = tr('Nema objava za ove filtere.', 'No posts match your filters.')
  $('#list').innerHTML=tasks.map(card).join('')||`<div class="empty"><p>${hint}</p><button class="soft" data-clear>${filtered?tr('Ukloni filtere','Clear filters'):tr('Istraži objave','Explore posts')}</button></div>`
}

function render() {updateLabels(); renderList()}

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

function showGuide() {
  selected = null
  const sections = [
    [false, tr('Trebam pomoć', 'I need help'),
      tr('Bez računa objavi šta ti treba, gdje i kada. Ime možeš izostaviti. Na zelenoj objavi volontera možeš odmah odabrati „Zatraži pomoć“.', 'No account needed. Post what you need, where and when. Your name is optional. You can also choose “Request help” on a green volunteer post.')],
    [true, tr('Nudim pomoć', 'I can help'),
      tr('Odaberi „Postani volonter“ ili se prijavi. Na ljubičastoj objavi odaberi „Ponudi pomoć“ ili objavi vlastitu ponudu.', 'Choose “Volunteer sign-up” or sign in. Select “Offer help” on a purple request or post your own offer.')]
  ]
  const cards=sections.map(([give,title,body])=>`<div class="box ${give?'give':''}"><b>${title}</b><p>${body}</p><button class="${give?'green':'primary'}" data-browse="${give?'need':'give'}">${give?tr('Pogledaj zahtjeve','Browse requests'):tr('Pronađi volontere','Find volunteers')} ${icon('arrow')}</button></div>`).join('')
  const steps = [
    tr('Osoba koja je objavila oglas bira odgovor u „Moje aktivnosti“ i potvrđuje dogovor.', 'The person who posted reviews replies in My activity and accepts a match.'),
    tr('Dogovorite pristupačno javno mjesto u razgovoru. Ne šaljite novac, lozinke ni kućnu adresu.', 'Use the chat to agree on an accessible public meeting point. Never send money, passwords or a home address.'),
    tr('Kada se zadatak obavi, osoba koja je primila pomoć bira „Potvrdi završetak“.', 'Once the task is done, the person who received help selects “Confirm completion”.')
  ]
  showModal(tr('Kako radi HelpSpot?','How does HelpSpot work?'),cards+`
  <h3>${tr('Nakon odgovora','After a reply')}</h3>
  <ol class="steps">${steps.map(s=>`<li>${s}</li>`).join('')}</ol>
  <details open><summary>${tr('Gdje su moji zahtjevi kao gosta?', 'Where are my guest requests?')}</summary>
  <p>${tr('U istom pregledniku otvori „Moje aktivnosti“. Ako si prijavljen kao volonter, prvo se odjavi. Svi koji koriste isti profil preglednika mogu vidjeti zahtjeve i poruke gosta.', 'Open My activity in this browser. If signed in as a volunteer, sign out first. Anyone using this browser profile can see guest requests and messages.')}</p></details>
  <details><summary>${tr('Kako postati volonter?', 'How do I volunteer?')}</summary>
  <p>${tr('Unesi ime, prezime, naselje, e-mail i probnu lozinku od najmanje 8 znakova. Ponovi lozinku. Ako imaš stari račun bez lozinke, u prijavi odaberi „Postavi prvu lozinku“. Koristi izmišljene podatke.', 'Enter a first name, last name, area, email and a test password of at least 8 characters. Confirm the password. Older accounts can use “Set first password” at sign-in. Use fictional details.')}</p></details>
  <details><summary>${tr('Mogu li se povezati s drugim uređajem?', 'Can I connect to another device?')}</summary>
  <p>${tr('Objave i poruke ostaju u ovom pregledniku. Šest probnih objava automatski prihvata odgovore. Ne dogovaraj stvarne susrete. HelpSpot nije za hitne slučajeve.', 'Posts and chats stay in this browser. Six sample posts accept replies automatically. Do not arrange real meetings. HelpSpot is not an emergency service.')}</p></details>`)
}
function authorLabel() {
  const account = currentAccount()
  if (account) return '<p class="author">'+tr('Objavljuješ kao ', 'Posting as ')+esc(displayName(account))+'</p>'
  return `<label>${tr('Ime ili nadimak (nije obavezno)', 'Name or nickname (optional)')}
    <input name="nickname" maxlength="30" autocomplete="off" placeholder="${guestName()}"></label>
    <p class="note">${tr('Bez registracije. Zahtjev i poruke može vidjeti svako ko kao gost otvori „Moje aktivnosti“ u ovom pregledniku. Koristi izmišljene podatke.', 'No sign-up needed. Anyone using this browser as a guest can see the request and messages in My activity. Use fictional details.')}</p>`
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
  <label>${tr('Naselje','Area')}<input name="area" required maxlength="50" value="${esc(currentAccount()?.area || '')}"></label></div>
  <label>${tr('Termin po vremenu u Sarajevu','Date and time in Sarajevo')}
  <input name="when" type="datetime-local" required value="${nextDay()}" min="${localTime(Date.now()+60000)}" max="${localTime(Date.now()+31*24*hour)}"></label>
  <label>${tr('Trajanje','Duration')}<select name="minutes">${[15,20,30,45,60,90].map(n=>opt(n,n+' min')).join('')}</select></label>
  <label>${tr('Detalji','Details')}<textarea name="notes" required maxlength="400" placeholder="${give?tr('Napiši šta možeš uraditi i imaš li ograničenja.','Describe what you can do and any limitations.'):tr('Npr. dvije lagane kese do ulaza s rampom.','For example, two light bags to the entrance with a ramp.')}"></textarea></label>
  <p class="note">${tr('Koristi izmišljene podatke. Izostavi telefon, kućnu adresu i zdravstvene podatke.','Use fictional details. Leave out phone numbers, home addresses and health information.')}</p>
  <button class="${give?'green':'primary'}">${give?tr('Objavi ponudu','Post offer'):tr('Objavi zahtjev','Post request')}</button></form>`)
}

function chatMessages(t) {
  const contact = t.offers[0]
  return t.messages.map(m=>`<div class="box ${m.mine?'give':''}"><b>${m.mine?tr('Ti','You'):esc(t.mine?contact.name:t.name)}</b><p>${esc(m.body)}</p></div>`).join('')
}

function showTask(id) {
  const t = getTask(id)
  if (!t) {modal.close(); alertUser(tr('Objava više nije dostupna.', 'Post is no longer available.')); return}
  selected = t.id
  const button=(action,title,cls='outline',offer=0)=>`<button data-action="${action}" class="${cls}" data-offer="${offer}">${title}</button>`
  const requester = t.mine ? !t.give: t.give
  const closed = ['Completed', 'Expired', 'Canceled'].includes(t.state)
  const ownMark = tr(' (ti)', ' (you)')
  let body=`<div class="${t.give?'give':''}">${person(t.name,t.give,t.mine?ownMark:'')}
  <p class="note">${catName(t.category)} · ${stateText(t)}</p>${info(t)}
  <p>${esc(t.notes)}</p></div>`
  if (!user && (t.mine || t.offered)) {
    body += `<p class="note">${tr('Tvoj zahtjev je u „Moje aktivnosti“. Otvori ga kao gost u istom pregledniku.', 'Find this request in My activity as a guest in this browser.')}</p>`
  }
  if(t.demo)body+=`<p class="note">${tr('Probna objava · Automatska potvrda, bez stvarnog susreta.','Sample post · Automatic acceptance, no real meeting.')}</p>`
  // Autor bira odgovor. Drugi profil može poslati ili povući svoj odgovor.
  if (t.state === 'Open') {
    if (t.mine) {
      body+=`<h3>${t.give?tr('Ko traži tvoju pomoć?','Who needs your help?'):tr('Ko nudi pomoć?','Who can help?')}</h3>`
      if(!t.offers.length)body+=`<p>${tr('Još nema odgovora. Ovdje ćeš vidjeti ko se javio na objavu.','No replies yet. Replies to your post will appear here.')}</p>`
      for(const o of t.offers)body+=`<div class="box ${t.give?'':'give'}">${person(o.name,!t.give)}
        <p>${esc(o.intro)}</p>${button('accept',t.give?tr('Prihvati zahtjev','Accept request'):tr('Prihvati ponudu','Accept offer'),'primary',o.id)}</div>`
    }else if (t.offered) {
      body+=`<div class="box ${t.give?'':'give'}">${person(t.offers[0].name,!t.give,ownMark)}
        <p>${esc(t.offers[0].intro)}</p>
        <p>${tr('Čeka se potvrda autora objave.','Waiting for the author to accept.')}</p></div>
        ${button('withdraw',tr('Povuci odgovor','Withdraw reply'))}`
    }else if (!t.give && !user) {
      body += `<p class="note">${tr('Za ponudu pomoći prijavi se ili kreiraj račun volontera.', 'Sign in or create a volunteer account to offer help.')}</p>`
      body += button('join',respond(t),'green')
    }else{
      body+=`<form data-kind="offer"><h3>${respond(t)}</h3>${authorLabel()}
      <label>${t.give?tr('Opiši šta ti treba','Describe the help you need'):tr('Kako možeš pomoći?','How can you help?')}
        <textarea name="intro" maxlength="220" required placeholder="${t.give?tr('Npr. treba mi pomoć s dvije kutije.','For example, I need help with two boxes.'):tr('Npr. slobodan sam u tom terminu.','For example, I am free at that time.')}"></textarea></label>
        <button class="${t.give?'primary':'green'}">${t.give?tr('Pošalji zahtjev','Send request'):tr('Pošalji ponudu','Send offer')}</button></form>`
    }
  }
  // Nakon prihvatanja ostaje samo jedan odgovor.
  if (t.state === 'Matched' || t.state === 'Completed') {
    const contact = t.offers[0]
    body+=`<div class="box ${t.give?'':'give'}">${person(contact.name,!t.give,t.mine?'':ownMark)}<p>${esc(contact.intro)}</p></div>`
    if (t.state === 'Matched') {
      body+=`<h3>${tr('Razgovor','Chat')} · ${esc(t.mine?contact.name:t.name)}</h3>
      <p class="note">${tr('Dogovorite pristupačno javno mjesto. Koristite samo probne podatke.','Agree on an accessible public meeting point. Use fictional details only.')}</p>
      <div id="chat" role="log">${chatMessages(t)}</div>
      <form data-kind="message"><input type="hidden" name="match" value="${contact.id}"><label>${tr('Poruka','Message')}<input name="body" maxlength="400" required autocomplete="off"></label>
      <button class="primary">${tr('Pošalji poruku','Send message')}</button></form>`
      if (requester || t.demo) body += button('finish', tr('Potvrdi završetak', 'Confirm completion'))
      else body+=`<p class="note">${tr('Osoba koja prima pomoć potvrđuje završetak zadatka.','The person receiving help confirms completion.')}</p>`
      if (!t.mine) body += button('leave', tr('Odustani od dogovora', 'Leave match'))
    }
  }
  if (!closed && t.mine) body += button('cancel', tr('Otkaži objavu', 'Cancel post'))
  showModal(esc(t.title), body)
  const log = $('#chat')
  if (log) log.scrollTop = log.scrollHeight
}



// Promijeni podatke, osvježi prikaz i sačuvaj u pregledniku.

function act(d) {
  try{
    const id = change(board, actorId(), d)
    const msg = {
      create: tr('Objava je dodana.', 'Post created.'), offer: tr('Odgovor je poslan.', 'Reply sent.'),
      withdraw: tr('Odgovor je povučen.', 'Reply withdrawn.'), accept: tr('Dogovor potvrđen.', 'Match confirmed.'),
      message: tr('Poruka je poslana.', 'Message sent.'), cancel: tr('Objava otkazana.', 'Post canceled.'),
      leave: tr('Dogovor je prekinut.', 'Match ended.'), finish: tr('Zadatak je završen. Hvala!', 'Task completed. Thank you!'),
      save: tr('Sačuvano.', 'Saved.'), unsave: tr('Uklonjeno iz sačuvanog.', 'Removed from saved.')
    }
    if (['save', 'unsave'].includes(d.action)) {
      renderList()
      document.querySelector('[data-mark="'+id+'"]')?.focus({preventScroll: true})
    }else if (['create', 'offer', 'accept', 'message'].includes(d.action)) {
      if (d.action === 'create')navigate('activity')
      else render()
      showTask(id)
      if (d.action === 'message')$('[name=body]')?.focus()
    }else{
      modal.close()
      navigate('activity')
    }
    save(msg[d.action])
  }catch(err) {alertUser(err.message)}
}

// Jedan listener obrađuje i dugmad koja su nastala poslije učitavanja stranice.
document.addEventListener('click', event => {
  const b = event.target.closest('button')
  if (!b) return
  const d = b.dataset
  if (b.id === 'close') {pending = null; modal.close(); return}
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
    if (d.nav === 'guide')showGuide()
    else navigate(d.nav)
    return
  }
  if (d.post) {
    if (d.post === 'give') requireVolunteer(() => post(true))
    else post(false)
    return
  }
  if (d.browse) {
    modal.close()
    navigate('explore', d.browse)
    $('#heading').scrollIntoView({block: 'start'})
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
  if (d.open) {showTask(Number(d.open)); return}
  if ('clear' in d) {
    const filtered = $('#search').value || filter !== 'all'
    navigate(filtered ? tab: 'explore')
    return
  }
  if (d.action === 'join') {
    const id = selected
    requireVolunteer(() => showTask(id))
    return
  }
  if (d.action) {
    if (['accept', 'finish', 'leave', 'cancel', 'withdraw'].includes(d.action) && !confirm(b.textContent.trim()+'?')) return
    act({action: d.action, id: selected, offer: Number(d.offer)})
  }
})

// Bez osvježavanja stranice pročitaj polja obrasca i odredi radnju.
modal.onsubmit = async e => {
  e.preventDefault()
  const form = e.target, data = Object.fromEntries(new FormData(form))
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
  if (data.match) data.match = Number(data.match)
  act({...data, action: form.dataset.kind, give: form.dataset.give === 'true', id: selected})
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

// Svaka kartica ima svoj prijavljeni račun, ali dijele iste objave.
window.addEventListener('storage', event => {
  if (event.key !== key) return
  board = loadBoard()
  if (user && !currentAccount()) { logout(); return }
  render()
  if (!modal.open || !selected) return
  const task = getTask(selected)
  const chat = $('#chat')
  if (chat && task?.state === 'Matched') {
    chat.innerHTML = chatMessages(task)
    chat.scrollTop = chat.scrollHeight
  } else if (!$('#content textarea') || !task || task.state !== 'Open') {
    showTask(selected)
  }
})
refreshSamples()
render()
save()
setInterval(() => {
  if (modal.open || document.hidden || document.activeElement.closest('#list')) return
  refreshSamples()
  renderList()
}, 60000)
