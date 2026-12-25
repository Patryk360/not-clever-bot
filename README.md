# not-clever-bot

Własny, prosty chatbot po polsku: backend Express, baza RethinkDB i moduł `brain`
(logika rozmowy, wiedza uczona przez użytkowników, emocje, osobowość, komendy,
pogoda, Wikipedia i kalkulator). Goście mogą rozmawiać od razu; zalogowani
użytkownicy dostają własny klucz API i mogą uczyć bota nowych odpowiedzi.

Bot działa publicznie pod adresem https://notcleverbot.patrykp.com.pl

## Jak bot odpowiada

Kolejność w module `brain/logic.js`:

1. Komendy (`!ucz`, `!stats`, `!reset`, `!osobowość`, `!źle`).
2. Naturalna nauka — odpowiedź na pytanie bota „Co mam na to mówić?”.
3. Pamięć sesji (imię użytkownika) i emocje.
4. Minigry (moneta, kostka, losowa liczba), godzina i data, pogoda, kalkulator.
5. Wikipedia po słowach kluczowych (np. „co to jest…”, „wyjaśnij…”).
6. Wiedza z bazy, a potem wbudowana wiedza startowa (`brain/defaultKnowledge.js`).
7. Gdy nadal brak odpowiedzi i zdanie wygląda na pytanie — zapasowe wyszukiwanie
   na Wikipedii.

Dopasowanie wiedzy jest odporne na brak polskich znaków i drobne różnice
w zapisie: pytania porównuje się po złożeniu diakrytyków (`brain/utils.js`),
z podobieństwem bigramów i wspólnymi słowami. Odpowiedzi wyuczone od
użytkowników mają pierwszeństwo przed wiedzą startową.

## Jak nauczyć bota czegoś nowego

Potrzebne są tylko pary **pytanie → odpowiedź**. Są dwa sposoby:

- **W rozmowie:** gdy bot czegoś nie wie, pyta „Co mam na to mówić?” — kolejna
  wiadomość zapisuje się jako odpowiedź na to pytanie. Słowo `anuluj` przerywa.
- **Komendą:** `!ucz <pytanie> | <odpowiedź>`, np.
  `!ucz jak nazywa się mój kot | Twój kot nazywa się Filemon.`

Uczyć mogą tylko zalogowani użytkownicy: trzeba założyć konto, potwierdzić je
linkiem z maila, wygenerować klucz API w dashboardzie i wpisać go na stronie
czatu. Goście rozmawiają bez uczenia. Komenda `!źle` usuwa własną, ostatnio
użytą wyuczoną odpowiedź.

## Uruchomienie

Wymagania: Node.js >= 20, Yarn oraz dostępna instancja RethinkDB.

```bash
yarn install
cp .env.example .env
yarn start
```

Tabele i indeksy w bazie tworzą się same przy starcie. Stan aplikacji sprawdza
`GET /health` (200, gdy baza odpowiada; 503, gdy nie).

## Konfiguracja

Wszystkie zmienne są opisane w `.env.example`. Najważniejsze:

- `RETHINKDB_HOST` — wymagany adres bazy; opcjonalnie `RETHINKDB_PORT`,
  `RETHINKDB_DB`, `RETHINKDB_USER`, `RETHINKDB_PASSWORD` (starsza zmienna
  `PASSWORD` nadal działa jako hasło), `RETHINKDB_TLS`, `RETHINKDB_CA_FILE`
- `MAIL_USER` / `MAIL_PASS` (opcjonalnie `MAIL_HOST`) — wysyłka maili
  weryfikacyjnych; bez nich rejestracja zwraca 503
- `APP_URL` — publiczny adres aplikacji do linków weryfikacyjnych
- `OPENWEATHER_API_KEY` — klucz OpenWeather do funkcji pogody
- `DATA_RETENTION_DAYS` / `SESSION_RETENTION_DAYS` — retencja historii rozmów
  (domyślnie 30 dni) i sesji bota (domyślnie 90 dni)

## Konta i klucze API

Rejestracja w dashboardzie (`/dashboard/register`) wysyła mail z linkiem
weryfikacyjnym ważnym 24 godziny. Po zalogowaniu w dashboardzie można
wygenerować klucz API w formacie `ncb_...`; w bazie trzymany jest tylko jego
hash, a regeneracja unieważnia poprzedni klucz.

## API czatu

Rozmowa odbywa się przez `POST /api/response` z JSON-em:

```bash
curl -X POST http://localhost:7070/api/response \
  -H "Content-Type: application/json" \
  -d '{"sentence":"Cześć","key":"ncb_twoj_klucz"}'
```

Bez klucza albo z kluczem gościa `guest:<uuid>` bot odpowiada, ale nie uczy się
nowych odpowiedzi. Komendy w rozmowie: `!reset`, `!stats`,
`!ucz pytanie | odpowiedź`, `!osobowość <typ>` i `!źle` (kasuje własną
wyuczoną odpowiedź).

## Testy

```bash
yarn test
yarn lint
```

Testy używają wbudowanego `node:test` i nie wymagają bazy ani sieci.
