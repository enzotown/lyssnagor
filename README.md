# Lyssna och gör

Kotten står vid hyllan och säger vad som ska göras: **"Lägg den blå kuben i lådan."**
Barnet lyssnar, hittar rätt sak på hyllan och drar den till lådan eller korgen.
På de två sista rundorna kommer två saker i samma mening.

Live: https://lyssnagor.shipholm.dev/

## Mekaniken

- **En sak att träna: att lyssna och följa en muntlig instruktion.** Uppgiften finns i rösten
  (TTS `sv-SE`) och som stöd i text på kortet högst upp — men ingenstans pekas det på rätt sak.
  Instruktionen beskriver: färg + form ("den röda bollen") och rumsord ("i lådan", "i korgen").
- **Sex rundor, stigande svårighet.** Runda 1–2: två–tre saker på hyllan, en sak att lägga.
  Runda 3–4: tre–fyra saker. Runda 5–6: **två saker i samma instruktion** ("… och den gula
  stjärnan i korgen") — samma sak som arbetsminne: hålla två saker i minnet medan man letar.
- **Rösten kan upprepas.** Den stora högtalarknappen till höger om kortet läser instruktionen igen,
  hur många gånger som helst. Väntar barnet stilla i nio sekunder läser Kotten upp den själv, och
  efter nitton sekunder lyser rätt sak och rätt behållare med en gul ring.
- **Ingen förlust.** Fel behållare: saken skakar, glider tillbaka till hyllan och Kotten säger vad
  den ska ligga i ("Nästan! Den ska i korgen.") — sedan läses instruktionen upp på nytt. Rätt svar:
  pling, stjärna i raden och en liten konfettispräng.
- **Ingen tidspress, inga minuspoäng, ingen "game over".** Banan kan spelas om hur många gånger som
  helst; antalet klarade banor sparas bara i webbläsaren (`lyssnagor-klarade`).
- **Tala (valfritt).** På slutskärmen får barnet säga "tack, Kotten!" i mikrofonen
  (`SpeechRecognition`, `sv-SE`). Knappen är alltid kvar, och rösten används bara om barnet själv
  trycker på mikrofonknappen — mikrofonen är aldrig enda vägen fram. Saknar webbläsaren
  taligenkänning göms mikrofonknappen.

## Filer

- `index.html` – canvas, manifest, Lgr22-märke, `og:`-taggar för delning.
- `app.js` – allt: layout (porträtt/landskap), hyllan, lådan och korgen, Kotten, ljud (WebAudio),
  röst (inspelade mp3-filer, Shipholm TTS), mikrofon (valfritt), animationer, testkrok `window.__lg`.
- `kotten.js` – maskoten, kopierad från `verktyg/kotten/`.
- `sw.js` – cache-first, `kotten-lyssnagor-v1` (offline efter första besöket).
- `larare.html` – målgrupp, vad som tränas, Lgr22-koppling.
- `delningsbild.png` – 1200×630 för `og:image`.

## Testkrok

`__lg.state()` läser läget (skärm, fas, runda, stjärnor, instruktion, sakernas läge).
`__lg.start()` startar, `__lg.ratt()` ger rätt svar den här rundan, `__lg.dragTo(objId, boxId)`
lägger en sak i en behållare utan pekare (logiktest), `__lg.rep()` läser instruktionen igen,
`__lg.hint(n)` sätter hjälpnivån, `__lg.klar()`/`__lg.clear()` läser och nollställer sparningen.
`__lg.state().errs` ska vara 0 efter en genomspelning.

## Testad

- Genomspelad med riktiga `PointerEvent` (touch) i landskap 1024×768 och porträtt 768×1024:
  alla sex rundor, 6 stjärnor, slutskärm, TACK-knappen och mikrofonknappen — noll JS-fel
  (`__errs` tom).
- Fel låda testad: saken skakar, glider hem till sin plats på hyllan och fasen går tillbaka till
  spel med instruktionen uppläst igen.
- Rotation mitt i spelet (1024×768 → 768×1024) utan omladdning: hyllan, sakerna och behållarna
  räknas om, inget klipps.
- Skärmbilder granskade med vision i båda orienteringarna: saker i rad utan krock, sak i lådan
  ligger i öppningen (framsidan ritas över nederdelen), instruktionstexten ryms på två rader.
