# Samtal — fristående AI-samtalsapp

En självhostad, mobilanpassad samtalsupplevelse inspirerad av layouten i din skärmbild. Det här är en ny implementation, inte en kopia av originalets källkod eller privata tjänster.

## Funktioner

- Svenskt gränssnitt med mörk, filmisk layout
- Fyra samtalssteg och fyra minuters nedräkning
- AI-svar via OpenAI Responses API
- Webbläsarbaserad taligenkänning (SpeechRecognition) där den stöds
- Taluppläsning via SpeechSynthesis
- Textinmatning som alternativ till mikrofonen
- Enkel sessionsbaserad relationsindikator
- Valfri egen videofil som samtalspartnerns bakgrund
- Lokal samtalshistorik i webbläsaren

## Krav

- Node.js 20 eller senare
- En OpenAI API-nyckel för AI-svar
- HTTPS i produktion för mikrofonåtkomst (localhost fungerar också)

## Kör lokalt

1. Packa upp projektet.
2. Kopiera `.env.example` till `.env`.
3. Lägg din API-nyckel i `.env` som `OPENAI_API_KEY=...`.
4. Kör `npm start`. Node läser miljövariablerna direkt från `.env`.
5. Öppna `http://localhost:3000`.

Servern använder Node inbyggda `fetch` och har inga externa npm-beroenden.

## Driftsättning på egen domän

Appen kan köras på valfri Node-host (t.ex. VPS, Render, Railway eller annan plattform som stöder en långlivad Node-process).

- Startkommando: `npm start`
- Miljövariabel: `OPENAI_API_KEY`
- Valfri miljövariabel: `OPENAI_MODEL`
- Port: läses från `PORT` (standard 3000)
- Peka domänens DNS mot hosten och aktivera HTTPS.
- Lägg aldrig API-nyckeln i `public/`, frontendkod eller Git.

Exempel med systemd eller process manager: kör `npm start` i projektmappen och låt hosten/proxyservern terminera HTTPS och vidarebefordra till port 3000.

## Viktiga begränsningar och nästa steg

- Jag kunde inte läsa originalsidans HTML eller backend via den publika URL:en. Utseendet är därför återskapat utifrån skärmbilden, inte pixelverifierat mot originalet.
- Porträttet är en CSS-illustration. För en riktig talande videokaraktär behövs en egen/licensierad videofil eller en separat avatar-/videotjänst. Du kan testa en videofil via knappen Video.
- Taligenkänning beror på webbläsaren och kräver normalt HTTPS. På webbläsare utan SpeechRecognition kan användaren skriva text.
- Relationspoängen är en enkel demoindikator, inte en validerad analys av en relation.
- Samtalshistoriken sparas i användarens webbläsare. Ingen databas eller inloggning ingår.
- För publik drift bör du lägga till autentisering, hastighetsbegränsning, kostnadsgränser, dataskyddstext och serverbaserad lagring om du behöver användarkonton.

## API

`POST /api/chat` tar emot `{ "messages": [{ "role": "user|assistant", "content": "..." }], "stage": 1 }`.

`GET /api/health` visar om servern har en API-nyckel konfigurerad.
