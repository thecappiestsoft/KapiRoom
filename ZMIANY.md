# Zmiany

## 1.1.0 (22.12.2026), protokół 1

- Wspólny dokument `room.doc` z rolami „tylko ogląda” i „może edytować”, regułą `setEditGuard` i kursorami (`cast`).
- Duże wiadomości i obrazy idą w kawałkach z osobnym potwierdzeniem.
- Gotowe ekrany `CappyRoom.ui`: panel prowadzącego, formularz dołączania, lista osób.
- Sprawdzanie zgodności wersji i aplikacji przy dołączaniu (błędy `version`, `other-app`), `CappyRoom.find`, `joinPage`.
- Strona `dolacz/`, trzy przykłady, `tools/aktualizuj.js`.
- Poprawka: po odblokowaniu telefonu połączenie budzi się od razu.

Nazwy z 1.0.0 działają bez zmian, ale **1.0.0 i 1.1.0 nie spotkają się w jednym pokoju**. Wersja 1.0.0 nie była publikowana.

## 1.0.0 (22.12.2026)

Pierwsza wersja robocza: pokoje, pseudonimy, drużyny, stan, wiadomości, głosowania, pilot.

## Kiedy podnosić numery

- Poprawka: 1.1.1. Nowa możliwość: 1.2.0. Protokół (`PROTO`) tylko wtedy, gdy stara kopia nie zrozumie nowej; razem z nim pierwszy numer wydania.
- Układu ramek WHO i HOST nie wolno zmieniać: dzięki niemu niezgodne wersje potrafią się rozpoznać.
