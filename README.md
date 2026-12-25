<!-- cappysoft.pl: NIE PUBLIKOWAĆ na stronie cappysoft.pl (decyzja właściciela). Pomiń przy dodawaniu aplikacji. -->
# CappyRoom

**Pokoje klasowe dla aplikacji „Kapi”: bez kont, bez nazwisk i bez własnego serwera.** Prowadzący pokazuje na rzutniku kod albo QR, uczniowie dołączają z telefonu. Jeden plik `kapi-room.js`, bez zależności i kroku budowania. Działa przez https, z localhost i z pliku na dysku.

```html
<script src="js/kapi-room.js"></script>
```

Skopiuj `kapi-room.js` do swojej aplikacji. **Pierwszy raz? Zacznij od [INTEGRACJA.md](INTEGRACJA.md).** Zmiany: [ZMIANY.md](ZMIANY.md).

Trzy przykłady do skopiowania, każdy w jednym pliku: [głosowanie na żywo](przyklady/1-glosowanie.html), [praca w drużynach](przyklady/2-druzyny.html), [wspólny dokument](przyklady/3-wspolny-dokument.html). Z dopiskiem `?local` w adresie działają bez internetu między kartami jednej przeglądarki.

## W minutę

```js
const cfg = { app: 'kapitraplab', joinUrl: 'https://app.cappysoft.pl/CappyTrapLab/', lang: 'pl' };

// rzutnik
const room = await CappyRoom.resumeHost(cfg) || await CappyRoom.create(cfg);
kod.textContent = room.displayCode;                 // K7MX-4QTR
CappyRoom.ui.host(panel, room);                     // albo gotowy panel z kodem, adresem i QR
room.setState({ ekran: 'pytanie', tekst: '…' });    // widzą wszyscy
room.on('message', m => { if (m.type === 'pulapka') { zapisz(m.from, m.data.tekst); m.reply('mam'); } });

// telefon
const g = await CappyRoom.resumeJoin(cfg) || await CappyRoom.join(location.hash || wpisanyKod, { ...cfg, nick });
g.on('state', rysuj); rysuj(g.state);               // stan jest już po dołączeniu, zdarzenia przychodzą po zmianach
await g.send('pulapka', { tekst });                 // Promise z odpowiedzią prowadzącego
```

Każde `create`, `join`, `resume…` może rzucić `RoomError`. Pokaż `CappyRoom.errorText(e, 'pl' | 'en')` i zostaw aplikację w trybie bez pokoju. `resumeJoin` rzuca `not-found`, gdy pokoju już nie ma.

## Opcje

| Opcja | Domyślnie | Znaczenie |
|---|---|---|
| `app` | `'kapi'` | przestrzeń pokoi; **ustaw własną** i tę samą po obu stronach |
| `joinUrl` | adres strony | publiczny adres aplikacji; konieczny, gdy prowadzący otwiera plik z dysku, inaczej `joinUrl` i `qrSvg()` są puste (sam kod działa) |
| `nicks` | `'approve'` | `'generated'`: tylko „Kapibara Turkusowa”; `'approve'`: własny dopiero po `acceptNick`; `'free'`: od razu |
| `roster` | `'count'` | `'full'` pokazuje uczniom pseudonimy i drużyny innych |
| `minResults` | `1` | w głosowaniu anonimowym poniżej tylu głosów wynik zostaje ukryty |
| `max` | `60` | limit osób |
| `role` | `'view'` | rola nowych osób przy wspólnym dokumencie: `'view'` albo `'edit'` |
| `casts` | `'host'` | ulotne sygnały (kursory): tylko do prowadzącego albo `'all'`: dalej do wszystkich |
| `saveDoc` | `true` | zapis dokumentu w karcie prowadzącego; `false`, gdy aplikacja zapisuje sama |
| `maxMessage`, `maxEdit`, `maxDoc` | 64 tys., 4 mln, 16 mln znaków | limity wiadomości, jednej zmiany i całego dokumentu |
| `joinPage` | `''` | adres wspólnej strony dołączania; bez niego panel pokazuje adres aplikacji |
| `lang` | `'pl'` | język wylosowanych pseudonimów |
| `rtc` | `true` | `false` wyłącza połączenia bezpośrednie |
| `local` | `false` | pokój tylko między kartami jednej przeglądarki; pokaz bez internetu |
| `brokers`, `ice`, `storage`, `timeout` | | własne serwery, magazyn (`null` = nic nie zapisuj), czas szukania pokoju |

Domyślne wartości dla całej aplikacji można zmienić w `CappyRoom.defaults`.

## Prowadzący

| API | Działanie |
|---|---|
| `code`, `displayCode`, `joinUrl`, `joinAddress`, `qrSvg({level, border, dark, light, title})` | dołączanie; `joinAddress` to krótki adres do przepisania |
| `people` → `[{id, nick, want, team, role, pilot, online, via, version, data}]`, `online` | obecni; `want` to prośba o pseudonim |
| `acceptNick(id)`, `rejectNick(id)`, `setNick(id, tekst)` | pseudonimy; pusty tekst losuje |
| `setTeams([{id, name, color}], 'auto' / 'choose' / 'host')`, `setTeam(id, team)`, `shuffleTeams()`, `teams` | drużyny |
| `setState(obj)`, `patchState(obj)`, `state` | stan wspólny; zawsze pełny, wraca po odświeżeniu |
| `setData(id, obj)` | trwałe dane jednej osoby, np. punkty |
| `sendTo(id, typ, dane, ttl)` | jednorazowa wiadomość; Promise po potwierdzeniu |
| `setHostData(obj)`, `hostData` | prywatne dane prowadzącego (np. lista pułapek), przeżywają odświeżenie, nigdzie nie są wysyłane |
| `setPilot(id)` | telefon prowadzącego: nie głosuje i nie liczy się do obecnych |
| `setLocked(bool)`, `kick(id)`, `end()` | porządek w pokoju |

Zdarzenia (`on` zwraca funkcję wyłączającą): `people`, `join`, `back`, `gone`, `message` (`{from, person, type, data, reply(v), reject(tekst)}`), `round`, `vote`, `closed`, `status` (`connected`, `reconnecting`, `replaced`, `ended`), `end`. `reply` i `reject` trzeba wywołać od razu, nie po `await`.

### Głosowanie

```js
room.openRound({ question, options: [{ id: 'a', text: '…' }, …], seconds: 60,
  anonymous: false, pick: 1, allowChange: true, autoClose: false, meta: {}, validate: (osoba, wybor) => true || 'powód' });
room.addTime(15); room.closeRound();
room.round      // { count, tally: {a: 3}, votes: {p1: 'a'}, open, endsAt, … }; timeLeft w ms
room.showResults({ correct: 'a', note: '…' });   // dopiero teraz uczniowie widzą wynik; { tally: false } ukrywa liczby
room.clearRound();
```

- Jeden głos na osobę; ponowiona wiadomość nie liczy się drugi raz. Limit czasu pilnuje prowadzący (0,7 s zapasu na sieć).
- **`anonymous: true`:** aplikacja nigdy nie dostaje listy, kto jak głosował, a wynik zna dopiero po zamknięciu. Głosu nie da się zmienić, bo powiązanie osoby z odpowiedzią nie jest nigdzie zapisywane.
- Poprawnej odpowiedzi nie wkładaj do `options`, `meta` ani `state` przed ujawnieniem: uczeń może je podejrzeć w narzędziach przeglądarki.

## Wspólny dokument

`room.doc` to słownik klucz → wartość JSON, taki sam u prowadzącego i uczestników. Nadaje się do kresek na tablicy, tematów mapy myśli czy zadań planu.

```js
room.doc.set('s:p3:1', { c: '#1d4ed8', p: [10, 20] });   // ustaw lub zastąp
room.doc.append('s:p3:1', [12, 25, 15, 31], 'p');        // dopisz do listy w polu p, bez wysyłania całości
room.doc.update({ a: 1, b: null });                      // kilka zmian naraz, null usuwa
room.doc.delete('a'); room.doc.clear();
room.doc.get(k); room.doc.has(k); room.doc.keys(); room.doc.entries(); room.doc.size;
room.on('doc', e => { for (const c of e.changes) { /* c.key, c.value (undefined = usunięto), c.by, czasem c.append i c.field */ } });
```

- **Kto wygrywa:** kolejność nadaje prowadzący. Własna zmiana jest widoczna od razu; odrzucona cofa się sama i przychodzi zdarzenie `refused` (`{code, detail}`). Przy tym samym kluczu wygrywa późniejsza zmiana, a `append` od wielu osób się sumuje. Trzymaj więc osobne rzeczy pod osobnymi kluczami, np. z `room.id` w środku.
- **Role:** `setRole(id, 'edit' | 'view' | null)`, `setDefaultRole(rola)`. Pilnuje ich komputer prowadzącego, więc przerobiona strona ucznia niczego nie zmieni. Dodatkowa reguła: `setEditGuard((osoba, {key, type, value, old}) => true || 'powód')`. Uczestnik sprawdza `room.me.role`.
- **Późniejsze dołączenie:** cały dokument przychodzi sam; `doc.ready`, zdarzenie `doc` z `initial: true` i `progress` (`{part, parts}`) do paska postępu.
- **Duże wartości**, np. obrazy jako `data:`, idą w kawałkach z osobnym potwierdzeniem. Obrazy i tak zmniejszaj, najlepiej poniżej 500 kB.
- `doc.unsaved` u uczestnika: ile zmian czeka na potwierdzenie. `doc.load(obiekt)` u prowadzącego zastępuje całość.
- `room.cast('kursor', {x, y})` wysyła ulotny sygnał bez potwierdzeń; odbiór: zdarzenie `cast` (`{from, type, data}`).
- Wartości z `doc` tylko czytaj. Zmiana obiektu w miejscu nie zostanie wysłana.
- Treści od innych sprawdzaj przed użyciem jak każde dane z zewnątrz (typ, długość, `textContent`).

## Gotowe ekrany

| API | Co wstawia |
|---|---|
| `CappyRoom.ui.host(element, room, {lang, controls, end, texts})` | panel prowadzącego: adres, kod, QR z powiększeniem, liczba osób, zamykanie i kończenie |
| `CappyRoom.ui.join(element, cfg, {lang, nick, button, onJoin, onCode, texts})` | formularz: sam bierze kod z linku, poprawia zapis, pokazuje błędy |
| `CappyRoom.ui.people(element, room, {lang, roles, teams, pilot, texts})` | osoby, zgody na pseudonimy, role, drużyny, usuwanie. **Nie na rzutniku** |

Każda funkcja zwraca `{ destroy(), … }`. Style są zamknięte w Shadow DOM. Wygląd dopasujesz zmiennymi na elemencie: `--kr-bg`, `--kr-fg`, `--kr-accent`, `--kr-accent-fg`, `--kr-muted`, `--kr-error`, `--kr-focus`, `--kr-line`, `--kr-border`, `--kr-radius`, `--kr-font`, `--kr-qr` (rozmiar QR). Kod QR zostaje czarny na białym, żeby dał się skanować.

## Strona „dołącz”

Folder [dolacz/](dolacz/) to prosta strona: uczeń wpisuje kod i trafia do właściwej aplikacji. Prowadzący podaje nazwę aplikacji (`app`) w zaszyfrowanej odpowiedzi, a strona szuka jej **na liście wpisanej w kod**; adres z sieci nigdy nie jest używany. Nowa aplikacja wymaga dopisania `app` i adresu do `APPS`. Adres: <https://app.cappysoft.pl/CappyRoom/dolacz/>. Aplikacja pokaże go na rzutniku po ustawieniu `joinPage: 'https://app.cappysoft.pl/CappyRoom/dolacz/'`. To samo zapytanie w kodzie: `CappyRoom.find(kod)` → `{app, version, code, fp}`.

## Wersje

Każda aplikacja ma własną kopię pliku. `CappyRoom.version` to wydanie, `CappyRoom.protocol` to sposób rozmowy. **Różne wydania z tym samym protokołem działają w jednym pokoju.** Przy różnych protokołach dołączanie kończy się błędem `version` z prośbą o odświeżenie strony. `room.hostVersion` i `person.version` mówią, kto czego używa.

```
node tools/aktualizuj.js                       która aplikacja ma którą wersję (nic nie zmienia)
node tools/aktualizuj.js --zapisz ../CappyBoard   podmienia starszą kopię; potem zbuduj dist/ aplikacji
```

## Uczestnik

`state`, `me` (`{id, nick, want, team, role, pilot}`), `data`, `count`, `people` (tylko przy `roster: 'full'`), `teams`, `canChooseTeam`, `locked`, `doc`, `hostVersion`, `round` (z `voted`, `mine`, a po ujawnieniu `result`), `timeLeft`, `status`, `via`.

`send(typ, dane)`, `vote(id | [id])`, `setNick(tekst | null)`, `chooseTeam(id)`, `leave()`. Zdarzenia: `state`, `me`, `data`, `people`, `round`, `message`, `status` (`connected`, `reconnecting`, `kicked`, `ended`, `replaced`, `left`), `end`.

Wysłane w czasie przerwy wiadomości i głosy czekają na powrót połączenia i dochodzą dokładnie raz.

Pomocnicze: `CappyRoom.parseJoin(tekst)` → `{code, fp}` lub `null`, `formatCode`, `cleanText(tekst, max)`, `support()` → `''`, `'insecure'` lub `'unsupported'`, `qrSvg(tekst)`.

## Zasady dla aplikacji

1. **Nic od ucznia nie trafia na rzutnik bez zgody.** Dotyczy to też `want`. Gdy ekran komputera jest na rzutniku, zatwierdzaj z telefonu: prowadzący dołącza jak uczeń, klika „to mój telefon” na liście (`setPilot`), a aplikacja przyjmuje polecenia tylko wtedy, gdy `m.person.pilot`. Prośby wysyłaj mu przez `setData`.
2. Tekst uczniów wstawiaj przez `textContent`, nigdy `innerHTML`. Długość ogranicz przez `cleanText`.
3. Tryb bez pokoju ma zostać w pełni używalny.

## Jak to działa

- Prowadzący i uczniowie łączą się z dwoma publicznymi brokerami MQTT naraz (`broker.emqx.io`, `broker.hivemq.com`). Gdy sieć pozwala, prowadzący zestawia z każdym telefonem połączenie WebRTC i dane przestają iść przez brokery. Gdy nie pozwala, zostaje przekaźnik; aplikacja nie widzi różnicy.
- **Kod nie jest kluczem szyfrowania.** Prowadzący tworzy dla pokoju nową parę kluczy, a kod to pierwsze 40 bitów powolnego skrótu (PBKDF2, 400 tys. powtórzeń) klucza publicznego. Telefon odnajduje pokój po kodzie, dostaje klucz prowadzącego i sprawdza, czy pasuje do kodu. Potem obie strony ustalają osobne klucze (ECDH P-256, HKDF, AES-GCM). Wiadomości do wszystkich są dodatkowo podpisane (ECDSA), więc uczeń ich nie podrobi. Link i QR niosą 128-bitowy odcisk klucza po `#`, którego przeglądarka nie wysyła do serwera.
- Usunięcie osoby wymienia klucz grupy.

## Ograniczenia, uczciwie

- **Kto zna kod, może wejść**, dopóki pokój jest otwarty. Kod chroni przed odgadnięciem, nie przed uczniem, który prześle go koledze. Po wejściu klasy użyj `setLocked(true)`.
- **Usunięta osoba może wrócić jako nowa** (np. w oknie prywatnym), jeśli dołączanie jest otwarte. Tak samo ktoś z dwoma urządzeniami ma dwa głosy.
- 40 bitów to kompromis między bezpieczeństwem a wygodą przepisywania. Ktoś z dużą mocą obliczeniową mógłby z wyprzedzeniem przygotować klucze pasujące do części kodów i podszyć się pod prowadzącego wobec osób wpisujących kod ręcznie. QR i link tego problemu nie mają. To zabezpieczenie na lekcję, nie na dane wrażliwe.
- **Brokery nie widzą treści**, ale widzą adresy IP, godziny, liczbę i rozmiar wiadomości. Serwery STUN (Cloudflare, Google) widzą adresy IP. Przy WebRTC prowadzący i uczeń poznają technicznie swoje adresy IP; `rtc: false` to wyłącza.
- Prowadzący z przerobionym programem mógłby zobaczyć głosy „anonimowe”. Anonimowość dotyczy klasy i tego, co pokazuje aplikacja.
- Publiczne brokery są darmowe i **bez gwarancji**. Filtr szkolny może blokować porty 8084 i 8884; wtedy pomaga inna sieć albo własny broker (np. Mosquitto z WSS) w `brokers`.
- Bez internetu nie ma pokoju, nawet w jednej sieci Wi-Fi.
- Pokój żyje, dopóki otwarta jest karta prowadzącego. Odświeżenie jest bezpieczne; zamknięcie karty kasuje pokój, chyba że przywróci ją Ctrl+Shift+T. Zapis wygasa po 12 godzinach.
- Uśpiony telefon znika z listy obecnych po ok. 25 s i wraca po odblokowaniu.
- `state` idzie w całości do każdego przy każdej zmianie. Trzymaj go poniżej ok. 100 kB; rzeczy większe i zmieniane po kawałku trzymaj w `doc`.
- Dokument żyje u prowadzącego. Bez niego nikt nie wprowadzi trwałej zmiany; to nie jest edycja bez prowadzącego jak w CappyPlannerze. Zapis w karcie mieści ok. 5 MB; ponad to ustaw `saveDoc: false` i zapisuj w aplikacji.
- Nazwa aplikacji jest widoczna dla każdego, kto zna kod.

## Pomiary (22.12.2026, jeden komputer z Windows)

| Warunki | Dołączenie | Zmiana stanu | Głos potwierdzony |
|---|---|---|---|
| 30 osób, tylko przekaźnik, oba publiczne brokery | mediana 0,6 s, najdłużej 0,8 s | mediana 76 ms, 95% 105 ms | mediana 91 ms, 95% 146 ms |
| 30 osób, tylko przekaźnik, lokalny broker z opóźnieniem ok. 40 ms | mediana 0,5 s, najdłużej 0,9 s | mediana 80 ms, 95% 149 ms | mediana 93 ms, 95% 111 ms |
| 29 osób, WebRTC w Chrome, lokalny broker | 27 osób: mediana 0,1 s, najdłużej 0,2 s | mediana 31 ms, 95% 35 ms | 27 naraz w 14 ms |

Wcześniejsza próba na publicznych brokerach tego samego dnia była wolniejsza (dołączenie do 2,3 s, stan 95% 273 ms), więc licz się z wahaniami.

Sam EMQX dla 12 osób bywał wolny (wiadomości: mediana 1,8 s), dlatego domyślnie działają dwa brokery naraz. Przy 30% gubionych wiadomości wszystkie 20 próbnych dotarło dokładnie raz, ostatnia po 5–18 s (6 prób). Po zerwaniu wszystkich połączeń z brokerem pokój wracał w 0,8–1,8 s.

**Nie sprawdzono:** prawdziwych telefonów, Safari i Firefoksa, sieci szkolnej oraz skanowania kodu QR aparatem (treść QR odczytuje osobny dekoder w testach). Wszystkie próby szły z jednego komputera.

**Wspólny dokument, sam przekaźnik:** 4 osoby rysują naraz (po ok. 60 punktów/s), 30 w pokoju, lokalny broker z opóźnieniem ok. 40 ms: oglądający widzą kreskę po 126 ms (mediana; 95% 158 ms), obraz 0,5 MB jest u wszystkich po 1,1 s, a nowa osoba ma całość po 1,2 s. Publiczne brokery, 12 osób, 2 rysujące: 122 ms (95% 207 ms), obraz 2,0 s, nowa osoba 1,6 s.

## Testy

```
node tools/test.js            szyfrowanie, pokój, głosowania, dokument, role, wersje, próby oszustwa
node tools/browser-test.js    Chrome lub Edge: przykłady, 27 osób po WebRTC, tablica, strona dolacz, file://
node tools/load.js 30 40      pomiar pokoju przez lokalny przekaźnik („publiczne” na końcu = prawdziwe brokery)
node tools/load-doc.js 30 4   pomiar wspólnego rysowania
node tools/broker.js          lokalny broker; potem przyklady/1-glosowanie.html?broker=18883
```

Klient MQTT pochodzi z [CappyPlannera](https://github.com/thecappiestsoft/CappyPlanner), generator QR z [CappyCad](https://github.com/thecappiestsoft/CappyCad) (oba MIT, CappySoft.pl). „QR Code” to znak towarowy DENSO WAVE INCORPORATED. Licencja MIT. © 2026 [CappySoft.pl](https://cappysoft.pl)
