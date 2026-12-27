# HelpSpot Sarajevo

[Otvori HelpSpot / Open HelpSpot](https://alihodzicc.github.io/HelpSpot/)

HelpSpot povezuje osobe smanjene pokretljivosti s volonterima u Sarajevu. Korisnik može tražiti ili ponuditi besplatnu pomoć za kupovinu, nošenje stvari i druge svakodnevne obaveze.

## Kako isprobati aplikaciju

Račun je potreban samo za volontiranje. Za demonstraciju koristi izmišljene podatke u dvije kartice istog preglednika.

1. U prvoj kartici odaberi **Trebam pomoć**. Ime ili nadimak možeš izostaviti. Unesi zahtjev za preuzimanje namirnica, naselje, termin i ostale detalje. Klikni **Objavi zahtjev**.
2. U drugoj kartici odaberi **Postani volonter**. Unesi, na primjer, Sam Marić, Centar i `sam@example.com`. Odaberi jedinstvenu probnu lozinku od najmanje 8 znakova i ponovi je. Otvori zahtjev iz prve kartice, napiši kako možeš pomoći i klikni **Pošalji ponudu**.
3. U prvoj kartici kao gost otvori **Moje aktivnosti** i prihvati ponudu. Pošalji volonteru poruku i odgovori iz druge kartice.
4. Kada je zadatak obavljen, gost bira **Potvrdi završetak**.

Ako koristiš samo jednu karticu, odjavi se s računa volontera da se vratiš na aktivnosti gosta. Svi gosti u istom profilu preglednika dijele zahtjeve, poruke i sačuvane objave.

Za ponovnu prijavu odaberi **Prijava volontera** i unesi e-mail i lozinku. Ako je račun ranije napravljen bez lozinke, u istom pregledniku odaberi **Prijava volontera → Postavi prvu lozinku**. Unesi raniji e-mail i dvaput upiši novu probnu lozinku. Ova opcija je dostupna samo za račune koji još nemaju lozinku. Ranije objave ostaju povezane s računom.

Volonter može objaviti i vlastitu ponudu pomoću **Nudim pomoć**. Gost tada bira **Zatraži pomoć** i šalje opis potrebne pomoći. Volonter prihvata jedan zahtjev. Šest probnih objava automatski prihvata odgovor.

## Kako radi kod

| Datoteka | Uloga |
| --- | --- |
| index.html | Osnovna struktura stranice, pretraga, prostor za objave i prozor za obrasce. |
| style.css | Izgled kartica, boje i raspored na telefonu i računaru. |
| tasks.js | Podaci o zadacima, provjere, lokalno čuvanje i promjene statusa. |
| accounts.js | Registracija, prijava, uređivanje, odjava i brisanje računa. |
| app.js | Prikaz sadržaja, čitanje obrazaca i reakcije na klikove. |
| neighborhood.svg | Ilustracija na početnoj stranici. |

- **Identitet** određuje funkcija `actorId()`. Za volontera vraća broj računa, a za gosta oznaku `guest`. Gost se ne dodaje u listu računa. Uz objavu gosta piše nadimak ili „Gost“. Uz objavu volontera se prikazuju ime i prvo slovo prezimena. E-mail se ne kopira u objavu.
- **Lozinka** se provjerava pomoću ugrađenog Web Crypto API-ja na HTTPS stranici. Za svaki novi račun preglednik generiše 16 slučajnih bajtova (salt). Funkcija `passwordHash` koristi PBKDF2 sa SHA-256 i 600 000 iteracija. Aplikacija čuva samo salt i rezultat za provjeru lozinke. Pri prijavi i izmjeni profila ponovi račun s istim saltom i uporedi rezultate.
- **Uloga** zavisi od vrste objave. Kada je `give` jednako `true`, autor nudi pomoć. Kada je `false`, autor traži pomoć. Funkcija `change` provjerava da li osoba ima račun prije objave ponude ili odgovora na tuđi zahtjev.
- **Slanje obrasca** pokreće JavaScript. Za zadatke funkcija `act` poziva `change`, koja provjerava pravila i mijenja podatke. Zatim se osvježava prikaz i čuvaju promjene.
- **Status** počinje kao `Open`. Autor prihvata jedan odgovor i status postaje `Matched`. Osoba koja je primila pomoć potvrđuje završetak i zadatak postaje `Completed`.
- **Pretraga** koristi `filter` nad nizom objava. Unos može biti naselje, ime, naslov, opis ili kategorija. Pretraga za Ilidza pronalazi i Ilidža.
- **Jezik** biraš pomoću BS i EN. Funkcija `tr` vraća odgovarajući tekst. Aplikacija ne prevodi korisničke poruke.
- **Čuvanje** koristi `localStorage` za račune i objave u istom pregledniku. `sessionStorage` pamti koji je račun prijavljen u trenutnoj kartici. `JSON.stringify` pretvara podatke u tekst, a `JSON.parse` ih vraća u objekte.
- **Unos** se provjerava u obrascu i JavaScriptu. Funkcija `esc` omogućava da se korisnički unos prikaže kao tekst.

## Ograničenja

Ovo je demonstracija za nastavu. Koristi izmišljene podatke. Računi, e-mail adrese i poruke čuvaju se lokalno u pregledniku u čitljivom obliku. Lozinka se provjerava lokalno. Aplikacija ne može provjeriti vlasništvo nad e-mailom, pa prvu lozinku starog računa može postaviti svako ko zna njegov e-mail i ima pristup tom profilu preglednika. Osoba s pristupom lokalnoj pohrani može pregledati ili izmijeniti podatke. Ne koristi stvarne podatke ili lozinke s drugih servisa. Nema zajedničkog servera za različite uređaje. Brisanje podataka stranice uklanja lokalnu evidenciju. Za stvarnu upotrebu potrebni su sigurna provjera identiteta, serverska kontrola pristupa i zaštita korisnika.

## English

HelpSpot is a bilingual classroom demo for everyday assistance. Select **EN**. Only volunteers need an account. In one tab, choose **I need help** and post a guest request. A name is optional. In another tab of the same browser, choose **Volunteer sign-up**, enter a unique test password of at least 8 characters twice and reply to that request. Return to **My activity** as a guest, accept the offer, chat and confirm completion. Guests can also request help directly from a volunteer's offer.

Sign in again with your email and password. For an older passwordless account, choose **Volunteer sign-in → Set first password** in the original browser. This local demo has no email verification or server-side access control. Use fictional details and a test password. Everyone using the same browser profile shares one guest history. Accounts, posts and messages do not sync across browsers or devices.
