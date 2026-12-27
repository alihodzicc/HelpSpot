# HelpSpot Sarajevo

[Otvori aplikaciju / Open the app](https://alihodzicc.github.io/HelpSpot/)

HelpSpot povezuje osobe smanjene pokretljivosti s volonterima u Sarajevu. Korisnik može tražiti ili ponuditi besplatnu pomoć oko kupovine, nošenja stvari i svakodnevnih obaveza.

**Demo radi u jednom pregledniku.** Profili A i B služe za isprobavanje obje strane dogovora. Osobe na različitim uređajima imaju zasebne podatke. Koristi izmišljene primjere.

## Kako isprobati aplikaciju

1. Kao profil A klikni **Trebam pomoć**. Objavi zahtjev za preuzimanje namirnica.
2. Klikni **Pogledaj kao profil B**. Opiši kako možeš pomoći i pošalji ponudu.
3. Vrati se na profil A, prihvati ponudu i pošalji poruku o mjestu susreta.
4. Pređi na B i odgovori. Profil A sada može potvrditi završetak zadatka.
5. Isprobaj i obrnuti smjer. Kada A objavi **Nudim pomoć**, B može zatražiti pomoć i na kraju potvrditi da je zadatak završen.

Na šest početnih primjera dobit ćeš automatski odgovor. Dugme **Vrati početne podatke** briše lokalne izmjene za oba profila. Izborom **EN** mijenjaš jezik sučelja i primjera. Poruke i tekst korisnika ostaju u izvornom obliku.

## Gdje se šta nalazi

| Datoteka | Šta radi |
| --- | --- |
| index.html | Sadrži navigaciju, filtere, prostor za kartice i dijalog s obrascem. |
| style.css | Određuje izgled i broj kolona na telefonu i računaru. |
| tasks.js | Sadrži primjere, podatke o objavama, pravila dogovora i čuvanje u pregledniku. |
| app.js | Reaguje na klikove i unos, filtrira objave i prikazuje obrasce i razgovor. |
| neighborhood.svg | Ilustracija na početnoj stranici. |

## Kako objasniti kod

- **Ko nudi pomoć?** Polje `give` pripada objavi. Ako je `true`, autor je volonter. Ako je `false`, autor traži pomoć. Isti profil može imati obje vrste objava.
- **Šta se događa nakon klika?** Klik ili slanje obrasca pokreće radnju u `app.js`. Funkcija `act` poziva `change` u `tasks.js`. Ona provjerava pravila i mijenja podatke. Nakon toga aplikacija osvježava prikaz i sprema podatke.
- **Ko bira i ko potvrđuje?** Autor prihvata jedan odgovor. Objava iz stanja `Open` prelazi u `Matched`. Osoba koja prima pomoć potvrđuje završetak, pa stanje postaje `Completed`. Za početne primjere potvrdu može simulirati posjetilac.
- **Kako radi pretraga?** Funkcija `renderList` prolazi kroz objave pomoću `filter`, opcionalno ih sortira po terminu i poziva `card` za prikaz. Pretraga za Ilidza pronalazi i Ilidža.
- **Kako rade jezici?** Funkcija `tr` bira bosanski ili engleski tekst. Izbor jezika ne mijenja vrstu objave ni njen status.
- **Gdje su podaci?** `localStorage` čuva tekst. `JSON.stringify` pretvara objekat u tekst, a `JSON.parse` ga vraća pri otvaranju. Brisanjem podataka preglednika gubi se historija.
- **Kako prikazujemo unos korisnika?** Funkcija `esc` pretvara posebne HTML znakove u tekst. Time se uneseni tekst prikazuje kao sadržaj objave.

## Pokretanje i ograničenja

Otvori index.html u modernom pregledniku s ostalim datotekama u istom folderu ili koristi GitHub Pages. Nisu potrebni instalacija paketa ni kompajliranje.

Demo nema provjeru identiteta, odvojene korisničke račune ili zajednički server. Za stvarno povezivanje osoba potrebni su server, prijava, provjera dozvola i zaštita korisnika. Ne unositi privatne adrese i ne koristiti za stvarne hitne slučajeve.

## English

HelpSpot connects people with limited mobility to local volunteers. Switch to **EN**, then choose **I need help** or **I can help**. Try both sides by switching between profiles A and B. The post author selects a reply. The person receiving assistance confirms completion. This is a local demonstration with fictional examples. Data stays in the current browser.
