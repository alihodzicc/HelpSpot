'use strict'

// Podaci su lokalni. Svaka kartica preglednika pamti svoj prijavljeni račun.
function currentAccount() {
  return board.accounts.find(account => account.id === user)
}

// Web Crypto iz lozinke i slučajne soli izračuna vrijednost za provjeru.
async function passwordHash(password, salt) {
  const bytes = new TextEncoder().encode(password)
  const passwordKey = await crypto.subtle.importKey('raw', bytes, 'PBKDF2', false, ['deriveBits'])
  const bits = await crypto.subtle.deriveBits({
    name: 'PBKDF2', hash: 'SHA-256', salt: new Uint8Array(salt), iterations: 600000
  }, passwordKey, 256)
  return btoa(String.fromCharCode(...new Uint8Array(bits)))
}

function accountNote(page) {
  if (page === 'setup') return tr(
    'Samo za stare račune bez lozinke u ovom pregledniku. Unesi raniji e-mail i novu probnu lozinku.',
    'Only for older accounts without a password in this browser. Enter the original email and a new test password.'
  )
  if (page === 'login') return tr(
    'Prijavi se e-mailom i lozinkom iz ovog preglednika. Kao gost možeš tražiti pomoć bez prijave.',
    'Sign in with the email and password you used in this browser. Guests can request help without signing in.'
  )
  return tr(
    'Lokalni demo. Koristi izmišljene podatke i jedinstvenu probnu lozinku. Račun ostaje u ovom pregledniku.',
    'Local demo. Use fictional details and a unique test password. Your account stays in this browser.'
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

async function submitAccount(page, fields, form) {
  const email = fields.email.trim().toLowerCase()
  guard(/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email), tr('Provjeri e-mail adresu.', 'Check your email address.'))
  const existing = board.accounts.find(a => a.email === email)
  const create = page === 'register'
  const setup = page === 'setup'
  const editing = page === 'profile'
  const account = editing ? currentAccount() : existing
  const invalid = tr('Pogrešan e-mail ili lozinka za ovaj preglednik.', 'Incorrect email or password for this browser.')

  if (create || editing) {
    guard(!existing || (editing && existing.id === user), tr('Ovaj e-mail već ima račun. Odaberi prijavu.', 'This email already has an account. Sign in instead.'))
  }
  if (setup) {
    guard(existing && !existing.passwordHash, tr('Nema starog računa bez lozinke s tim e-mailom.', 'No passwordless account with this email.'))
  } else if (!create) {
    guard(account, invalid)
    guard(account.passwordHash, tr('Odaberi „Postavi prvu lozinku“ za svoj stari račun.', 'Select “Set first password” for your older account.'))
  }

  const password = fields.password || ''
  guard(password.trim() && password.length >= 8 && password.length <= 128, tr('Lozinka mora imati od 8 do 128 znakova.', 'Use 8 to 128 characters for the password.'))
  const newPassword = create || setup
  if (newPassword) guard(password === fields.repeat, tr('Lozinke se ne podudaraju.', 'Passwords do not match.'))
  guard(globalThis.crypto?.subtle, tr('Otvori HelpSpot preko HTTPS veze u novijem pregledniku.', 'Open HelpSpot over HTTPS in a modern browser.'))
  const salt = newPassword ? Array.from(crypto.getRandomValues(new Uint8Array(16))) : account.salt
  const before = board
  const hash = await passwordHash(password, salt)
  // Dok se čeka izračun, korisnik može zatvoriti obrazac ili promijeniti podatke u drugoj kartici.
  if (!form.isConnected || !modal.open) return
  guard(before === board, tr('Podaci su izmijenjeni u drugoj kartici. Pokušaj ponovo.', 'Data changed in another tab. Please try again.'))
  if (!newPassword) guard(hash === account.passwordHash, invalid)

  if (setup || page === 'login') {
    if (setup) Object.assign(account, {salt, passwordHash: hash})
    user = account.id
  } else {
    const first = fields.first.trim()
    const last = fields.last.trim()
    const area = fields.area.trim()
    guard(first && last && area && area.length <= 50, tr('Unesi ime, prezime i naselje.', 'Enter your first name, last name and area.'))
    if (create) {
      user = board.next++
      board.accounts.push({id:user, first, last, area, email, salt, passwordHash: hash})
    } else {
      Object.assign(account, {first, last, area, email})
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
  const setup = page === 'setup'
  const needsDetails = register || page === 'profile'
  const newPassword = register || setup
  const profile = currentAccount() || {}
  const titles = {
    register: tr('Kreiraj račun volontera','Create a volunteer account'),
    login: tr('Prijava volontera','Volunteer sign-in'),
    setup: tr('Postavi prvu lozinku','Set first password'),
    profile: tr('Moj račun','My account')
  }
  const submit = {
    register: tr('Kreiraj račun','Create account'),
    login: tr('Prijavi se','Sign in'),
    setup: tr('Postavi lozinku i prijavi se','Set password and sign in'),
    profile: tr('Sačuvaj izmjene','Save changes')
  }
  const details = `
    <div class="pair">
      <label>${tr('Ime','First name')}<input name="first" required maxlength="30" autocomplete="given-name" value="${esc(profile.first||'')}"></label>
      <label>${tr('Prezime','Last name')}<input name="last" required maxlength="40" autocomplete="family-name" value="${esc(profile.last||'')}"></label>
    </div>
    <label>${tr('Naselje u Sarajevu','Sarajevo area')}
      <input name="area" required maxlength="50" placeholder="Grbavica" value="${esc(profile.area||'')}">
    </label>`
  const toggle = login ? tr('Nemam račun · Registracija','New here? Create an account') : tr('Nazad na prijavu','Go to sign-in')
  const legacy = login && board.accounts.some(a => !a.passwordHash)
  showModal(titles[page],`
    <p class="note">${accountNote(page)}</p>
    ${legacy?`<button class="outline" data-account="setup">${titles.setup}</button>`:''}
    <form data-kind="${page}">
      ${needsDetails?details:''}
      <label>E-mail<input name="email" required type="email" maxlength="120" autocomplete="username" placeholder="ime@example.com" value="${esc(profile.email||'')}"></label>
      <label>${newPassword?tr('Lozinka (najmanje 8 znakova)','Password (at least 8 characters)'):tr('Lozinka','Password')}
        <input type="password" name="password" required minlength="8" maxlength="128" autocomplete="${newPassword?'new-password':'current-password'}">
      </label>
      ${newPassword?`<label>${tr('Ponovi lozinku','Confirm password')}
        <input type="password" name="repeat" required minlength="8" maxlength="128" autocomplete="new-password">
      </label>`:''}
      ${needsDetails?`<p class="note">${tr('Na objavama se vide ime i početno slovo prezimena. E-mail se ne prikazuje.','Posts show your first name and last initial. Your email stays off the board.')}</p>`:''}
      <button class="primary" type="submit">${submit[page]}</button>
    </form>
    ${page!=='profile'?`<button data-account="${login?'register':'login'}" class="outline">${toggle}</button>`:
    `<button class="outline" data-account="logout">${tr('Odjavi se','Sign out')}</button>
       <button class="remove" data-account="delete">${tr('Obriši račun','Delete account')}</button>`}`)
}
