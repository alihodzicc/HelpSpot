# HelpSpot Sarajevo

[Otvori HelpSpot / Open HelpSpot](https://alihodzicc.github.io/HelpSpot/)

HelpSpot povezuje osobe smanjene pokretljivosti s volonterima u Sarajevu. Korisnik može tražiti ili ponuditi besplatnu pomoć za kupovinu, nošenje stvari i druge svakodnevne obaveze.

## Kako isprobati aplikaciju

1. Otvori **Kreiraj račun** i unesi ime, prezime, naselje i e-mail. Za vježbu možeš koristiti Mia Novak, Grbavica i `mia@example.com`.
2. Odaberi **Trebam pomoć**. Objavi zahtjev za preuzimanje namirnica u budućem terminu. Objavu možeš pronaći u **Moje aktivnosti**.
3. Odjavi se i u istom pregledniku napravi drugi račun, na primjer Sam Marić, Centar i `sam@example.com`. Pronađi Mijinu objavu i klikni **Ponudi pomoć**.
4. Prijavi se kao Mia unosom njene e-mail adrese. U **Moje aktivnosti** odaberi objavu, prihvati odgovor i pošalji poruku o mjestu susreta.
5. Kao Sam odgovori na poruku. Na kraju Mia bira **Potvrdi završetak**.

Možeš koristiti i dvije kartice istog preglednika. U svakoj prijavi drugi račun. Ako otvoriš kopiju postojeće kartice, po potrebi se prvo odjavi u toj kopiji.

Ko god objavi **Nudim pomoć**, preuzima ulogu volontera. Druga osoba bira **Zatraži pomoć**. Šest početnih primjera automatski prihvata odgovor. U stvarnim korisničkim objavama o tome odlučuje autor.

## Kako radi kod

| Datoteka | Uloga |
| --- | --- |
| index.html | Osnovna struktura stranice, pretraga, prostor za objave i prozor za obrasce. |
| style.css | Izgled kartica, boje i raspored na telefonu i računaru. |
| tasks.js | Podaci o zadacima, provjere, lokalno čuvanje i promjene statusa. |
| accounts.js | Registracija, prijava, uređivanje, odjava i brisanje računa. |
| app.js | Prikaz sadržaja, čitanje obrazaca i reakcije na klikove. |
| neighborhood.svg | Ilustracija na početnoj stranici. |

- **Račun** dobija svoj broj `id`. Objave se povezuju s vlasnikom preko tog broja. Na kartici se prikazuju ime i prvo slovo prezimena. E-mail se ne kopira u objavu.
- **Uloga** zavisi od vrste objave. Kada je `give` jednako `true`, autor nudi pomoć. Kada je `false`, autor traži pomoć. Isti račun može imati obje vrste objava.
- **Slanje obrasca** pokreće JavaScript. Za zadatke funkcija `act` poziva `change`, koja provjerava pravila i mijenja podatke. Zatim se osvježava prikaz i čuvaju promjene.
- **Status** počinje kao `Open`. Autor prihvata jedan odgovor i status postaje `Matched`. Osoba koja je primila pomoć potvrđuje završetak i zadatak postaje `Completed`.
- **Pretraga** koristi `filter` nad nizom objava. Unos može biti naselje, ime, naslov, opis ili kategorija. Pretraga za Ilidza pronalazi i Ilidža.
- **Jezik** biraš pomoću BS i EN. Funkcija `tr` vraća odgovarajući tekst. Aplikacija ne prevodi korisničke poruke.
- **Čuvanje** koristi `localStorage` za račune i objave u istom pregledniku. `sessionStorage` pamti koji je račun prijavljen u trenutnoj kartici. `JSON.stringify` pretvara podatke u tekst, a `JSON.parse` ih vraća u objekte.
- **Unos** se provjerava u obrascu i JavaScriptu. Funkcija `esc` omogućava da se korisnički unos prikaže kao tekst.

## Ograničenja

Ovo je demonstracija za nastavu. Koristi izmišljene podatke. Računi, e-mail adrese i poruke čuvaju se lokalno u pregledniku u čitljivom obliku. Prijava nema lozinku ni provjeru vlasništva nad e-mailom. Svako s pristupom tom pregledniku može pregledati lokalne podatke. Nema zajedničkog servera za različite uređaje. Brisanje podataka stranice uklanja lokalnu evidenciju. Za stvarnu upotrebu potrebni su sigurna provjera identiteta, serverska kontrola pristupa i zaštita korisnika.

## English

HelpSpot is a bilingual classroom demo for requesting and offering everyday assistance. Open the link and select **EN**. Create two fictional accounts in the same browser and use separate tabs or sign out between roles. The post author accepts a reply. The person receiving help confirms completion. Data stays in this browser. The email-only sign-in does not verify identity. No installation is required.
