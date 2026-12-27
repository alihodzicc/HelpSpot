# HelpSpot Sarajevo

[Otvori aplikaciju / Open HelpSpot](https://alihodzicc.github.io/HelpSpot/)

HelpSpot je dvojezični prototip za organizovanje besplatne pomoći osobama smanjene pokretljivosti. Osoba koja traži pomoć može opisati zadatak i dogovoriti pristupačno mjesto susreta s volonterom.

**Obje osobe trebaju račun.** Svaki korisnik može tražiti pomoć ili je ponuditi. Uloga zavisi od konkretne objave. Sve objave, odgovore i poruke pišu korisnici. Autor objave bira hoće li prihvatiti ili odbiti odgovor.

## Demonstracija

Otvori link u **dvije obične kartice istog profila preglednika**. Koristi izmišljene podatke, dvije različite e-mail adrese i posebne probne lozinke od najmanje osam znakova. Pri prvom pokretanju nema objava.

1. U prvoj kartici kreiraj prvi račun. Odaberi **Trebam pomoć**. Objavi zahtjev za nošenje namirnica u Centru s budućim terminom.
2. U drugoj kartici kreiraj drugi račun. Pronađi objavu, odaberi **Ponudi pomoć** i pošalji odgovor. Odgovor čeka odluku autora.
3. U **Moje aktivnosti** otvori objavu i razmijeni poruke između kartica. Za svaki odgovor postoji poseban razgovor.
4. Autor bira **Prihvati** ili **Odbij**. Prihvatanjem se bira jedna osoba. Nakon odbijanja taj se razgovor zatvara, a oglas ostaje otvoren za druge.
5. Nakon prihvatanja obje osobe mogu nastaviti dopisivanje. Osoba koja prima pomoć bira **Potvrdi završetak**.

Probaj i obrnut redoslijed. Volonter može prvo objaviti **Nudim pomoć**. U tom slučaju druga osoba bira **Zatraži pomoć**, a volonter donosi odluku o zahtjevu.

## Kako je kod organizovan

| Datoteka | Namjena |
| --- | --- |
| index.html | Zaglavlje, pretraga, lista, dijalog i redoslijed učitavanja skripti. |
| style.css | Boje, raspored, vidljivi fokus i prilagođavanje manjim ekranima. |
| tasks.js | Podaci, rokovi, pravila za promjene i odabir razgovora koje prikazuje aplikacija. |
| accounts.js | Registracija, provjera lozinke, uređivanje i brisanje računa. |
| app.js | Iscrtavanje HTML-a, dugmad, obrasci, poruke i osvježavanje prikaza. |
| neighborhood.svg | Ilustracija na početnoj stranici. |

### Primjer rada

- Klik na dugme **Prihvati** šalje funkciji `act` oznaku radnje te identifikatore objave i odgovora. Funkcija `change` provjerava da li je prijavljena osoba autor, da li je objava otvorena i da li odgovor još čeka odluku.
- Prihvatanje postavlja odgovor na `Accepted`, a zadatak iz `Open` prelazi u `Matched`. Odbijanje označava samo taj odgovor kao `Declined`. Završetak mijenja status zadatka u `Completed`.
- Funkcija `myTasks` bira objave i odgovore za prikaz. Razgovor se čuva u `reply.messages`. Prije odluke autor vidi razgovor za svaki odgovor, a ostali korisnici samo svoj.
- `localStorage` čuva račune i objave kao JSON tekst. `sessionStorage` čuva ID korisnika u trenutnoj kartici. Događaj `storage` osvježava ostale kartice u istom profilu.
- `tr` bira tekst na bosanskom ili engleskom. Funkcija `esc` kodira posebne znakove korisničkog unosa prije prikaza u HTML-u.

## Pokretanje i ograničenja

GitHub Pages isporučuje statičke datoteke. Za lokalnu probu pokreni `python -m http.server 3000` u folderu projekta i otvori http://localhost:3000/ u novijem pregledniku. Web Crypto zahtijeva sigurni kontekst, na primjer HTTPS ili localhost.

Računi iz prethodne verzije ostaju u istom pregledniku. Ako raniji račun nema lozinku, u prijavi odaberi **Postavi prvu lozinku**. U novu verziju prelaze objave i odgovori povezani s računima. Stara lokalna kopija ostaje sačuvana.

Lozinka se provjerava pomoću Web Crypto API-ja, PBKDF2 sa SHA-256, 600 000 iteracija i 16 slučajnih bajtova za svaki novi račun. Aplikacija čuva tu slučajnu vrijednost i rezultat za provjeru. Provjera pristupa radi na strani klijenta. Osoba koja može pristupiti lokalnoj pohrani može pregledati ili promijeniti podatke. Brisanje podataka stranice briše evidenciju.

Uređaji i preglednici imaju odvojene podatke. Za stvarnu upotrebu treba dodati zajedničku bazu, prijavu i kontrolu pristupa na serveru, provjeru volontera i mehanizam prijave problema. Ne unosi osjetljive podatke i ne dogovaraj stvarne susrete.

## English

Both participants need an account. Open the link in two regular tabs of the same browser profile and choose **EN**. Register two fictional accounts with distinct emails and unique test passwords. Post a request in one tab and reply from the other. Chat in **My activity** before the author chooses **Accept** or **Decline**. A declined reply closes that conversation and leaves the post open. After acceptance, the recipient confirms completion.

This classroom prototype stores data in the browser. It does not sync across devices or verify identity. Use fictional data only.
