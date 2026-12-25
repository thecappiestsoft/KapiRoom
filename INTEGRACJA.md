# Jak dodać pokój do aplikacji

Dla osoby (albo sesji Claude), która widzi CappyRoom pierwszy raz. Pełny opis API: [README.md](README.md).

## 1. Czy pokój ma sens?

Tak, gdy wiele osób naraz coś wysyła, głosuje albo zmienia. Nie, gdy wystarczy jeden ekran i rozmowa. Aplikacja ma działać w całości **bez pokoju**; pokój to dodatek.

## 2. Wklej plik

Skopiuj `kapi-room.js` do `js/` aplikacji i dodaj przed własnym kodem:

```html
<script src="js/kapi-room.js"></script>
```

Plik tworzy jedną nazwę globalną: `CappyRoom`. Nie zmieniaj go w aplikacji; poprawki rób w repozytorium CappyRoom i rozsyłaj przez `tools/aktualizuj.js`. Jeśli aplikacja ma `sw.js` z listą plików, dopisz go tam. `tools/bundle.js` wklei go do wersji jednoplikowej jak każdy inny skrypt.

## 3. Minimalny kod

```html
<div id="pokoj"></div>
<script>
const cfg = { app: 'mojaaplikacja', joinUrl: 'https://app.cappysoft.pl/MojaAplikacja/', lang: 'pl' };
const box = document.getElementById('pokoj');

function prowadzacy(room) {
  CappyRoom.ui.host(box, room);
  room.setState({ pytanie: 'Ile to 7 × 8?' });
  room.on('message', m => { console.log(m.person.nick, m.data); m.reply('mam'); });
}
function uczestnik(room) {
  const rysuj = () => { box.textContent = room.state ? room.state.pytanie : 'Czekamy…'; };
  room.on('state', rysuj); rysuj();
  // room.send('odpowiedz', '56');
}
async function start() {                                  // na starcie strony
  try {
    const h = await CappyRoom.resumeHost(cfg); if (h) return prowadzacy(h);   // powrót po odświeżeniu
    const g = await CappyRoom.resumeJoin(cfg); if (g) return uczestnik(g);
  } catch (e) { alert(CappyRoom.errorText(e, 'pl')); }
  if (CappyRoom.parseJoin(location.hash)) CappyRoom.ui.join(box, cfg, { onJoin: uczestnik });  // wejście z linku lub QR
}
async function zaloz() { try { prowadzacy(await CappyRoom.create(cfg)); } catch (e) { alert(CappyRoom.errorText(e, 'pl')); } }
start();
</script>
```

Dalej skopiuj najbliższy przykład z [przyklady/](przyklady/): głosowanie, drużyny albo wspólny dokument.

## 4. Co wybrać do czego

| Potrzeba | Użyj |
|---|---|
| Ekran, etap gry, licznik: to samo dla wszystkich | `setState` |
| Wynik albo karta jednej osoby | `setData` |
| Uczeń coś oddaje | `send` → `message` z `reply` |
| Głos, quiz, ankieta | `openRound`; wrażliwy temat: `anonymous: true` i `minResults: 5` |
| Tablica, mapa, plan zmieniany przez wielu | `doc` i role |
| Wskaźniki myszy | `cast` |
| Notatki prowadzącego, odpowiedzi do sprawdzenia | `setHostData` |

## 5. Lista kontrolna

- [ ] Własne, stałe `app` (małe litery) i publiczny `joinUrl`.
- [ ] `app` i adres dopisane do listy `APPS` w `dolacz/index.html`.
- [ ] Tryb bez pokoju działa jak dawniej, także bez internetu i z `file://`.
- [ ] Błędy przez `errorText`; stany `reconnecting`, `ended`, `kicked`, `replaced` widoczne dla ucznia.
- [ ] Powrót po odświeżeniu po obu stronach.
- [ ] Na rzutniku nic od uczniów bez zgody: ani tekstów, ani próśb o pseudonim (`want`, `ui.people`).
- [ ] Teksty z pokoju tylko przez `textContent`, skrócone `cleanText`.
- [ ] Poprawna odpowiedź wychodzi dopiero w `showResults`.
- [ ] Ekran ucznia wygodny na telefonie 375 px, przyciski co najmniej 44 px.
- [ ] Teksty po polsku i angielsku, neutralne co do płci.
- [ ] Sprawdzone w dwóch osobnych przeglądarkach i przeliczone testy aplikacji.
- [ ] `dist/` zbudowane na nowo.

## 6. Typowe błędy

| Objaw | Przyczyna |
|---|---|
| Pusty QR, brak adresu | plik otwarty z dysku bez `joinUrl` |
| `not-found`, choć pokój działa | inne `brokers` po obu stronach, prowadzący zamknął kartę albo bardzo stara kopia modułu (1.0.0) |
| `other-app` | różne `app` albo kod z innej aplikacji |
| `version` | stara kopia po jednej stronie; Ctrl+F5, sprawdź też `sw.js` |
| `insecure` | strona przez `http://` z adresu w sieci; potrzebne https, localhost lub plik |
| Druga karta to ta sama lub inna osoba | w jednej przeglądarce to zależy od kolejności; testuj w dwóch przeglądarkach albo w oknie prywatnym |
| Zmiana w `doc` się nie wysyła | obiekt zmieniony w miejscu; użyj `set` lub `append` |
| `reply` nic nie robi | wywołane po `await`; odpowiedz od razu, wynik wyślij przez `sendTo` albo `setData` |
| Zdarzenie „nie przyszło” zaraz po dołączeniu | stan początkowy jest już w `room.state`, `room.round` i `room.doc`; narysuj go od razu |

## 7. Testowanie bez internetu

- Najprościej: `cfg.local = true` i dwie karty tej samej przeglądarki.
- Jak w sieci: `node tools/broker.js`, potem `cfg.brokers = ['ws://127.0.0.1:18883']`.
- W testach Node: `require('./kapi-room.js')` działa bez przeglądarki (bez WebRTC i ekranów), wzór w `tools/test.js`.

## 8. Ograniczenia, o których trzeba powiedzieć w aplikacji

Pokój wymaga internetu i otwartej karty prowadzącego. Filtr szkolny może blokować publiczne serwery pośredniczące. Kto zna kod, może wejść, dopóki dołączanie jest otwarte. Serwery nie widzą treści, ale widzą adresy IP. Szczegóły: [README.md](README.md#ograniczenia-uczciwie).
