'use strict'

// Podaci su lokalni. Svaka kartica preglednika pamti svoj prijavljeni račun.
function currentAccount() {
  return board.accounts.find(account => account.id === user)
}

function accountNote(login) {
  if (login) return tr(
    'Unesi e-mail računa kreiranog u ovom pregledniku. Ovo je demo bez provjere e-maila.',
    'Enter an email registered in this browser. This demo does not verify email ownership.'
  )
  return tr(
    'Lokalni demo. Koristi izmišljene podatke. Svako ko zna e-mail može otvoriti ovaj račun u istom pregledniku.',
    'Local demo. Use fictional data. Anyone who knows the email can open this account in this browser.'
  )
}

// Po prijavi nastavljamo od dugmeta na koje je gost kliknuo.
let pending = null
function requireVolunteer(next) {
  if (currentAccount()) {
    next()
  } else {
    pending = next
    accountDialog('register')
  }
}

function submitAccount(page, fields) {
  const email = fields.email.trim().toLowerCase()
  guard(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), tr('Provjeri e-mail adresu.', 'Check your email address.'))
  const existing = board.accounts.find(a => a.email === email)
  if (page === 'login') {
    guard(existing, tr('Račun nije pronađen u ovom pregledniku. Kreiraj novi račun.', 'Account not found in this browser. Create one first.'))
    user = existing.id
  } else {
    const first = fields.first.trim()
    const last = fields.last.trim()
    const area = fields.area.trim()
    guard(first && last && area && area.length <= 50, tr('Unesi ime, prezime i naselje.', 'Enter your first name, last name and area.'))
    guard(!existing || existing.id === user, tr('Ovaj e-mail već ima račun. Odaberi prijavu.', 'This email already has an account. Sign in instead.'))
    if (page === 'register') {
      user = board.next++
      board.accounts.push({id:user, first, last, area, email})
    } else {
      Object.assign(currentAccount(), {first, last, area, email})
      // Ažuriraj ime i na ranijim objavama i odgovorima.
      const name = displayName(currentAccount())
      for (const task of board.tasks) {
        if (task.owner === user) task.name = name
        for (const reply of task.offers) {
          if (reply.user === user) reply.name = name
        }
      }
    }
  }

  if (!persist()) {
    board = loadBoard()
    user = activeId()
    throw Error(tr('Omogući lokalno čuvanje u pregledniku i pokušaj ponovo.', 'Enable browser storage and try again.'))
  }
  const next = pending
  pending = null
  modal.close()
  navigate('explore')
  if (next) next()
  else alertUser(page === 'profile' ? tr('Izmjene su sačuvane.', 'Changes saved.') : tr('Dobro došli, ', 'Welcome, ')+currentAccount().first+'!')
}

function logout() {
  user = null
  selected = null
  pending = null
  modal.close()
  $('#content').textContent = ''
  $('#status').textContent = ''
  navigate('explore')
  save(tr('Odjavljen je račun volontera. Sada si gost.', 'Signed out. You are now a guest.'))
}

// Brisanje jednog računa ne briše objave drugih ljudi.
function deleteAccount() {
  if (!confirm(tr('Obrisati ovaj lokalni račun, njegove objave, odgovore i poruke?', 'Delete this local account, its posts, replies and messages?'))) return
  board.accounts = board.accounts.filter(a => a.id !== user)
  board.tasks = board.tasks.filter(t => t.owner !== user)
  for (const task of board.tasks) {
    task.saved = task.saved.filter(id => id !== user)
    if (task.offers.some(o => o.user === user)) {
      task.offers = task.offers.filter(o => o.user !== user)
      task.messages = []
      if (task.state === 'Matched') task.state = 'Open'
      if (task.state === 'Completed') task.state = 'Canceled'
    }
  }
  logout()
}

// Samo skraćeno ime se prikazuje uz objavu ili odgovor.
function displayName(profile) {
  return profile.first + ' ' + profile.last.charAt(0).toUpperCase() + '.'
}
function profileBar() {
  if (!user) return `
    <span class="note">${tr('Lokalni demo · Račun je potreban samo volonterima.','Local demo · Only volunteers need an account.')}</span>
    <div class="row">
      <button data-account="login" class="outline">${tr('Prijava volontera','Volunteer sign-in')}</button>
      <button data-account="register" class="primary">${tr('Postani volonter','Volunteer sign-up')}</button>
    </div>`
  const person = currentAccount()
  return `<div class="identity">
    <span class="avatar">${esc(person.first[0].toUpperCase())}</span>
    <div><b>${esc(displayName(person))}</b><div class="note">${esc(person.area)} · Sarajevo</div></div>
  </div>
  <div class="row">
    <button data-account="profile" class="outline">${tr('Moj račun','My account')}</button>
    <button data-account="logout">${tr('Odjava','Sign out')}</button>
  </div>`
}
function accountDialog(page) {
  selected = null
  const register = page === 'register'
  const login = page === 'login'
  const profile = currentAccount() || {}
  const title = register ? tr('Kreiraj račun volontera','Create a volunteer account') : login ? tr('Prijava volontera','Volunteer sign-in') : tr('Moj račun','My account')
  const submit = register ? tr('Kreiraj račun','Create account') : login ? tr('Prijavi se','Sign in') : tr('Sačuvaj izmjene','Save changes')
  const details = `
    <div class="pair">
      <label>${tr('Ime','First name')}<input name="first" required maxlength="30" autocomplete="given-name" value="${esc(profile.first||'')}"></label>
      <label>${tr('Prezime','Last name')}<input name="last" required maxlength="40" autocomplete="family-name" value="${esc(profile.last||'')}"></label>
    </div>
    <label>${tr('Naselje u Sarajevu','Sarajevo area')}
      <input name="area" required maxlength="50" placeholder="Grbavica" value="${esc(profile.area||'')}">
    </label>`
  const toggle = register ? tr('Već imam račun · Prijava','I have an account · Sign in') : tr('Nemam račun · Registracija','New here? Create an account')
  showModal(title,`
    <p class="note">${accountNote(login)}</p>
    <form data-kind="${page}">
      ${login?'':details}
      <label>E-mail<input name="email" required type="email" maxlength="120" autocomplete="email" placeholder="ime@example.com" value="${esc(profile.email||'')}"></label>
      ${login?'':`<p class="note">${tr('Na objavama se vide ime i početno slovo prezimena. E-mail se ne prikazuje.','Posts show your first name and last initial. Your email stays off the board.')}</p>`}
      <button class="primary">${submit}</button>
    </form>
    ${register||login?`<button data-account="${register?'login':'register'}" class="outline">${toggle}</button>`:
    `<button class="outline" data-account="logout">${tr('Odjavi se','Sign out')}</button>
       <button class="remove" data-account="delete">${tr('Obriši račun','Delete account')}</button>`}`)
}
