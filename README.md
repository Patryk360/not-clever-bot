# not-clever-bot

Własny, prosty chatbot po polsku: backend Express, baza RethinkDB i moduł `brain`
(logika rozmowy, wiedza uczona przez użytkowników, emocje, osobowość, komendy,
pogoda, Wikipedia i kalkulator). Goście mogą rozmawiać od razu; zalogowani
użytkownicy dostają własny klucz API i mogą uczyć bota nowych odpowiedzi.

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
curl -X POST http://localhost:3000/api/response \
  -H "Content-Type: application/json" \
  -d '{"sentence":"Cześć","key":"ncb_twoj_klucz"}'
```

Bez klucza albo z kluczem gościa `guest:<uuid>` bot odpowiada, ale nie uczy się
nowych odpowiedzi. Komendy w rozmowie: `!reset`, `!stats`,
`!ucz pytanie | odpowiedź`, `!osobowość <typ>`, `!źle` (kasuje własną
wyuczoną odpowiedź) i `!pomoc`.

## Testy

```bash
yarn test
yarn lint
```

Testy używają wbudowanego `node:test` i nie wymagają bazy ani sieci.
