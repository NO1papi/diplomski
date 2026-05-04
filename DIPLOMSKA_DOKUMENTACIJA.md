# Dokumentacija diplomskog rada

## Web aplikacija za obradu audio signala u realnom vremenu (DSP radna stanica)

Ovaj dokument sumira **cilj rada**, **teorijski okvir**, **šta je implementirano** i **kako je sistem izgrađen**, u formi pogodnoj za prateću dokumentaciju diplomskog projekta.

---

## 1. Uvod i predmet rada

Predmet projekta je **interaktivna web aplikacija** koja omogućava:

- učitavanje audio fajlova (npr. WAV, MP3 — u skladu sa mogućnostima pregledača),
- **lanac digitalne obrade signala** (filtri i kašnjenje) u **realnom vremenu** tokom reprodukcije,
- **vizuelizaciju** signala pre i posle obrade (vremenski oblik i frekvencijski spektar),
- **poređenje** „originalnog“ i „obrađenog“ zvuka bez ponovnog učitavanja fajla,
- **eksport** obradjenog snimka kao **16-bit PCM WAV** fajla.

Aplikacija je implementirana kao **jednostranična** (SPA) komponenta unutar **Next.js** okvira, sa naglaskom na **Web Audio API** i **React** arhitekturu stanja i prikaza.

---

## 2. Teorijski zadatak i motivacija (objašnjeno polako)

### 2.1. Od čega uopšte počinjemo: šta je „audio signal“?

Zvuk u vazduhu je **brza promena pritiska** — vazduh „drhti“ oko tvog uha. Mikrofon to pretvara u **električni napon** koji u vremenu ide gore-dole: to je **analogni** signal \(x(t)\) — zavisi od **neprekidnog** vremena \(t\).

Računar ne može da čuva beskonačno tačaka. Zato se signal **uzorkuje**: u ravnomernim trenucima uzima se **vrednost** (npr. koliko je membrana mikrofona „pomerena“) i pamti se kao broj. Tako dobijamo **niz brojeva** koji ide jedan za drugim:

- prvi broj = vrednost u trenutku 0  
- drugi broj = vrednost malo kasnije  
- treći… i tako redom.

Taj niz zovemo **diskretni** signal. Ako je uzorkovanje **44 100 puta u sekundi**, kažemo da je **frekvencija uzorkovanja** \(f_s = 44{,}1\,\text{kHz}\). Svaki element niza je **jedan uzorak**; u dokumentaciji se često piše \(x[n]\) gde je \(n\) redni broj uzorka (0, 1, 2, …).

**Intuicija:** audio fajl je zapravo **dugačak niz brojeva** koji opisuju kako se zvučni pritisak menjao kroz vreme. Reprodukcija znači: „pusti te brojeve kroz digitalno-analogni pretvarač i zvučnik“ da opet napraviš vazduh koji drhti.

### 2.2. Šta je „frekvencija“ u zvuku (bez matematike na početku)?

Ako čuješ **čist ton** (npr. štimer A = 440 Hz), membrana se u suštini **pokreće napred-nazad otprilike 440 puta u sekundi**. Broj **440** je **osnovna frekvencija** tog tona — meri se u **hercima (Hz)** = broj ciklusa u sekundi.

- **Niži ton** (bas) = manje Hz (sporije titranje).  
- **Viši ton** = više Hz (brže titranje).  
- **Šum** ili **udarac** = mnogo različitih frekvencija odjednom (širok „spektar“).

**Bitno za dalje:** mnogi zvuci nisu jedan ton, već **mešavina** frekvencija. Filtri služe da **namerno promeniš** kojim frekvencijama daš prednost, a koje da utišaš.

### 2.3. Šta je zadatak ovog projekta u jednoj rečenici

Zadatak je: **na računaru, nad nizom uzoraka, primeniti niz jednostavnih operacija (filtri + kašnjenje), omogućiti da korisnik menja parametre, vidi posledicu na grafikonima i sačuva rezultat u WAV fajl.**

To spada u oblast **DSP** (Digital Signal Processing) — **digitalna obrada signala**.

### 2.4. Zašto se zadatak deli na „lanac“, „parametre“ i „analizu“

1. **Lanac (kaskada)**  
   Zamisli **cevovod**: voda ulazi, prolazi kroz više ventila jedan za drugim, izlazi. Audio isto: uzorci ulaze, prolaze kroz **HP filter**, pa **LP**, pa eventualno **delay**… Svaki korak **transformiše** signal koji je dobio od prethodnog.

2. **Parametri**  
   Svaki „ventil“ ima podešavanje (npr. **na kojoj frekvenciji** počinje da seče ton). Ti parametri su **brojevi** koje aplikacija menja kada pomeriš klizač.

3. **Analiza (talas + spektar)**  
   Uho čuje, ali za rad/diplomski treba i **objektivniji** uvid:  
   - **Talasni oblik** = kako amplituda varira u **vremenu** (vidiš li oštre šiljke, periodičnost).  
   - **Spektar** = koliko ima „snage“ po **frekvencijama** (vidiš li da su basovi nestali posle high-pass filtera).

4. **Eksport (WAV)**  
   Kada si zadovoljan podešavanjem, želiš **isti matematički postupak** primenjen na **ceo snimak** i sačuvan kao fajl — to je **offline** obrada (vidi odeljak 3.7).

### 2.5. Zašto web i Web Audio API (ukratko, ali jasno)

Da bi se zvuk čuo **bez pucanja** i sa malim kašnjenjem, pregledač koristi poseban mehanizam: **graf audio čvorova** koji se izvršavaju **blizu realnog vremena** (često na posebnoj logici u odnosu na običan JavaScript koji crta dugmad).

**Web Audio API** je standard koji kaže: evo **gotovih kockica** (`BiquadFilterNode`, `DelayNode`, `AnalyserNode`…) i načina da ih **povežeš**. Ti ne pišeš ručno „za svaki uzorak izračunaj novu vrednost filtera“ — većina te matematike je u implementaciji pregledača; ti **podešavaš parametre** i **topologiju** (ko je s kim povezan).

---

## 3. Teorijski osnov — šire i pristupačnije

Ovaj odeljak možeš čitati redom: svaki podnaslov gradi na prethodnom.

### 3.1. Uzorkovanje i Nyquist (zašto postoji „gornja granica“ frekvencija)

Već znamo: računar pamti **\(f_s\)** uzoraka u sekundi.

**Nyquist–Šenonova teorema (intuicija):** ako želiš da ispravno predstaviš signal koji u sebi ima frekvencije do neke granice, mora da važi:

\[
f_s > 2 \cdot f_{\max}
\]

gde je \(f_{\max}\) najviša značajna frekvencija u signalu. Zato za muziku često biramo **44,1 kHz**: dovoljno je da se **čuje** sve što normalno slušamo (ljudi retko čuju iznad ~20 kHz, a praksa je da je \(f_s\) dosta iznad te granice).

**Nyquistova frekvencija** (u ovom dokumentu \(f_N\)) je:

\[
f_N = \frac{f_s}{2}
\]

To je **najviša frekvencija** koju diskretni sistem „po pravilu“ može da nosi bez **aliasingu** (pogrešnog mapiranja visokih frekvencija u niske — kao kada kamera snima rotirajući točak i izgleda da se sporije okreće).

**Za aplikaciju:** spektar koji crtaš ide od 0 Hz do otprilike \(f_N\). Ako je \(f_s = 44100\,\text{Hz}\), onda je \(f_N \approx 22050\,\text{Hz}\).

### 3.2. Filtar kao „vratar po frekvenciji“

**Filter** je sistem koji **ne menja snagu jednako za sve frekvencije**. Neki deo spektra **propusti**, neki **slabi**.

Zamisli diskoteku sa **vratarom**:

- **Low-pass (LP)** — „**ispod** ove granice slobodno unutra, iznad — manje ulaze**“. Zadržava **bas** i sredinu, **reže visoke**.  
- **High-pass (HP)** — obrnuto: „**niske napolje**, ostalo unutra“. Često se koristi da ukloni **rumble** (vibracije, saobraćaj) ispod npr. 50–100 Hz.

U aplikaciji parametar **frekvencija sečenja / centra** (\(f_c\) u hercima) govori **gde** se ta „vrata“ uglavnom nalaze. Tačno ponašanje oko te tačke zavisi od tipa filtera i od **Q** (sledeći podnaslovi).

### 3.3. Šta je „red“ filtera i zašto se spominje „biquad“

U teoriji DSP, **red** filtera govori koliko je sistem „složen“ (koliko prošlih uzoraka utiče na izlaz). **Drugi red** znači da u matematičkom smislu učestvuju do **dva uzorka unazad** (pojednostavljeno: „pamćenje“ je kratko, ali dovoljno da napraviš lepu krivu odziva).

**Biquad** (bikvadratni blok) je **česta građevinska jedinica** za audio: jedan mali filter **drugog reda**. Kompleksniji filteri u hardveru/softveru često se grade kao **niz biquad-ova**.

U Web Audio API-ju, `BiquadFilterNode` je upravo takav **parametrizovan** blok: ti biraš **tip** (HP, LP, …) i brojeve `frequency`, `Q`.

**Ne moraš da znaš diferencne jednačine napamet** — dovoljno je da znaš **šta tip radi spektralno** i šta **Q** menja osećaj.

### 3.4. Četiri tipa filtera u projektu — rečima i malo preciznije

| Tip | Šta radi u rečima | Kada to „čuješ“ / vidiš na spektru |
|-----|-------------------|-----------------------------------|
| **highpass** | Slabi **niske** ispod \(f_c\), više propusti **visoke**. | Bas gitara ili bubanj „gube telo“; na spektru levi deo (niski stubići) pada. |
| **lowpass** | Slabi **visoke** iznad \(f_c\), zadržava **niže**. | Zvuk postaje „topao“, „mutniji“ kao da si zatvorio zavese — visoki šištanji nestaju. |
| **bandpass** | Ističe **uski pojas** oko \(f_c\), ostalo više utišava. | Kao da slušaš kroz cev: čuješ sredinu, ostalo se skida. |
| **notch** | Pravi **užu rupu** oko \(f_c\) (slabi tu frekvenciju). | Korisno kada imaš **ujednačenu smetnju** na jednoj frekvenciji (npr. zujanje napajanja) — uži „procep“ na spektru. |

**Napomena:** realni filteri nisu „idealni pravougaonici“ na grafikonu — prelaz iz „propusti“ u „slabi“ je **kriva** (različita oštrina u zavisnosti od reda i tipa). Zato uvek gledaš **kombinaciju** sluha + spektra u aplikaciji.

### 3.5. Parametar Q — „koliko je usko ili široko“

**Q** (quality factor) u audio kontekstu najčešće kontroliše **širinu pojasa** oko \(f_c\):

- **Manji Q** → **širi** efekat (promena se dešava na širem opsegu frekvencija, često „blaži“ zvuk).  
- **Veći Q** → **uža** rezonanca ili uža rupa (kod **bandpass** / **notch** to je posebno očigledno: ili jako istakneš jedan uski deo, ili jako dubiš jednu usku frekvenciju).

Za **LP/HP**, veći Q može da zvuči „zvižduće“ / oštrije oko granice (zavisi od implementacije i normalizacije), pa se u praksi Q često drži umereno dok ne želiš namerno dramatičan efekat.

### 3.6. Delay (kašnjenje) — signal „iz prošlosti“

**Delay** najjednostavije: izlaz u trenutku \(t\) je ulaz malo ranije:

\[
y(t) = x(t - \tau)
\]

gde je \(\tau\) **vreme kašnjenja** u sekundama. U diskretnom svetu: „uzmi uzorak koji je bio **N** mesta ranije“, gde je \(N \approx \tau \cdot f_s\).

**Intuicija:** ako pustiš zvuk i **istovremeno** čuješ i verziju koja je zakasnelo za 0,3 s, dobijaš osećaj **odjeka** / prostora. U ovom projektu delay je **jednostavan** (bez feedback petlje kao kod „pravog“ echa sa povratkom) — ali i dalje pokazuje **vremensku obradu** koja **nije** samo „sečenje frekvencija“.

### 3.7. Real-time vs offline — dva načina da uradiš „isto matematički“

- **Real-time (`AudioContext`)**  
  Zvuk ide kroz graf **dok se reprodukuje**. Menjaš klizač → čuješ promenu. Ograničenje: mora da stigne da se izračuna **pre nego što sledeći uzorak treba da izađe** (inženjerski: latencija, prioritet audio niti).

- **Offline (`OfflineAudioContext`)**  
  Isti tip čvorova, ali sistem **ne čeka sat** — računa **koliko god brzo može** i na kraju ti da **ceo** novi `AudioBuffer`. To je savršeno za **eksport WAV**: fajl mora biti **determinističan** i isti pri svakom ponovnom renderu uz iste parametre.

U diplomskom smislu: **isti model obrade**, drugačiji **„sat“** koji određuje tempo računanja.

### 3.8. Talasni oblik — šta tačno gledaš

**Talasni oblik** je grafikon **amplitude (jačina)** u funkciji **vremena** za kratak prozor (u aplikaciji vezan za `fftSize` analizatora).

Šta možeš da „pročitaš“:

- da li signal **udara u granice** (klipovanje — ravni „krovovi“ na vrhu talasa),  
- da li je **periodičan** (čist ton — lepa sinusoida),  
- da li su **udarci** oštri (kratki šiljci).

To je **vremenska oblast** (engl. *time domain*).

### 3.9. Spektar i FFT — od talasa do „stubića po frekvenciji“

Zvuk u vremenu može da se predstavi i kao **zbir mnogo sinusoida** različitih frekvencija (ideja Furijeove analize). **FFT** (Fast Fourier Transform) je **brz algoritam** koji iz **N** uzoraka u vremenu izračuna **N kompleksnih brojeva** koji opisuju **koliko** koje frekvencije „ucestvuju“ u tom kratkom komadu signala.

**Intuicija:** zamisli **prizmu** koja belu svetlost razbije u duge boje. FFT nešto slično radi: iz „jednog mešanog talasa“ pravi **spektralnu sliku tog komada**.

U aplikaciji:

- uzima se prozor od **N = 2048** uzoraka,  
- frekvencijska rezolucija je približno \(\Delta f = f_s / N\) (npr. za 44,1 kHz: \(\approx 44100/2048 \approx 21{,5}\,\text{Hz}\) po binu — stubići su „grubi“, ali dovoljni za učenje),  
- `getByteFrequencyData` daje **pojednostavljene** vrednosti (0–255) — to je **vizuelizacija**, ne laboratorijska merenja.

**Glajenje** (`smoothingTimeConstant`) malo „inercijalno“ vuče prethodni frejm da spektar ne treperi previše iz frejma u frejm.

### 3.10. LTI i zašto filtri „zvuče predvidljivo“

Mnogi audio filtri su (u dobrom približenju) **linearni** i **vremenski invarijantni (LTI)**:

- **linearnost:** ako pojačaš ulaz 2×, izlaz se ponaša predvidljivo (nema „čudnih“ mešavina kao kod distorzije).  
- **vremenska invarijantnost:** ista podešavanja daju isti efekat bilo kada u pesmi pustiš signal — nema „tajmera koji menja pravila“.

**Delay** kao čista operacija kašnjenja takođe spada u linearne operacije u ovom smislu.

Zato je lanca filtara lako razmišljati kao **niz koraka** koji jedan za drugim **oblikuju spektar** na predvidljiv način — to je teorijski temelj da se u radu opravda „kaskadni lanac“.

### 3.11. Kako se sve to vezuje za tvoju aplikaciju (kratka mapa)

| Pojam | Gde u aplikaciji |
|--------|------------------|
| Niz uzoraka | `AudioBuffer` posle dekodiranja fajla |
| Filtri drugog reda | `BiquadFilterNode` (HP, LP, BP, notch) |
| Kašnjenje | `DelayNode` |
| Talas / spektar | `AnalyserNode` + canvas crtanje |
| Offline isto što i lanac | `OfflineAudioContext` u `render-offline.ts` |

---

## 4. Pregled arhitekture sistema

Visoki nivo:

```text
[Korisnik] → UI (React)
                ↓
         useAudioStudio (hook)
                ↓
    ┌───────────┴───────────┐
    │   AudioContext       │  ← real-time graf + AnalyserNode (pre/posle)
    │   BufferSource       │
    └───────────┬───────────┘
                │
         [Eksport WAV]  →  OfflineAudioContext (renderProcessedBuffer)
                         →  encodeAudioBufferToWav → download Blob
```

- **Model podataka** efekata: `ChainEffect[]` u `src/audio/types.ts`.
- **Poslovna logika** audio grafa: `src/hooks/use-audio-studio.ts`.
- **Offline render**: `src/audio/render-offline.ts`.
- **Kodiranje WAV**: `src/audio/wav-encode.ts`.
- **Prikaz**: komponente u `src/components/audio/`.

---

## 5. Detaljno: šta je implementirano i kako radi

### 5.1. Lanac efekata (pet koraka, fiksna semantika)

Implementiran je **fiksni lanac od pet koraka** (radi jednostavnosti i usklađenosti real-time / eksport):

1. High-pass  
2. Low-pass  
3. Band-pass  
4. Notch  
5. Delay  

Svaki korak ima:

- `enabled` — da li učestvuje u signalnom putu,
- parametre: za biquad `frequency`, `q`; za delay `delayTime` (sekunde u modelu, u UI prikaz u ms).

**Redosled filtara (prva četiri)** može se menjati korisnikom (`moveInChain` u hook-u): permutacija indeksa 0–3. **Delay ostaje poslednji** — u UI i logici eksplicitno ograničen, što odgovara uobičajenom DSP rasporedu „filtri → vremenski efekti“.

**Povezivanje aktivnih čvorova**: signal ide kroz **samo uključene** čvorove redom; preskočeni čvorovi se ne ubacuju u lanac (nema „bypass“ čvora sa jediničnim gain-om; jednostavno se ne `connect`-uju).

### 5.2. Slušanje: Original vs Obrađeno

U real-time modu implementiran je **paralelan dry/wet** pristup:

- **`pre` AnalyserNode** — meri signal **posle** ulaza sa izvora, a **pre** lanca filtara/delay-a (u kodu: izvor → `pre`, zatim grananje).
- **`post` AnalyserNode** — na **izlazu** lanca filtara/delay-a, pre spajanja u master.

Za slušanje:

- režim **„Original“**: `dryGain = 1`, `wetGain = 0` — korisnik čuje signal sa grane koja **ne prolazi** kroz efekat (ali vizuelizacija „posle“ i dalje može da prikaže stanje grafa kada je wet isključen — zvučno je dominantno original),
- režim **„Obrađeno“**: obrnuto.

**Napomena za dokumentaciju rada**: Eksport uvek predstavlja **procesiran** signal kroz uključene korake (nema dry/wet preklapanja na fajl), uz blago smanjenje nivoa (`gain 0.85`) radi smanjenja rizika od klipovanja nakon nagomilavanja pojačanja u lancu — to je **inženjerska** odluka vidljiva i u offline rendereru.

### 5.3. Učitavanje i reprodukcija

1. Korisnik bira fajl (`<input type="file" accept="audio/*">` u `TransportBar`).
2. `File` se čita kao `ArrayBuffer`, zatim `AudioContext.decodeAudioData` dekodira u `AudioBuffer`.
3. Na **Play** se kreira novi `AudioBufferSourceNode` (svako pokretanje — novi izvor, standardni obrazac), povezuje se na graf, poziva `start(0)`.
4. Na **Stop** — `stop()` na aktivnom izvoru i čišćenje reference.

`AudioContext` se lazy-inicijalizuje na prvom zahtevu; pri unmount-u komponente kontekst se zatvara radi oslobađanja resursa.

### 5.4. Rekonstrukcija audio grafa pri promenama

Kada korisnik menja **ulančavanje** (`enabled`, redosled filtara) ili **režim slušanja**, potrebno je **ponovo povezati** čvorove jer Web Audio API ne dozvoljava „mešanje“ veza na isti način kao modularni synth bez diskonekcije.

U hook-u:

- `connectChain` prvo pokušava `disconnect()` na relevantnim čvorovima (u `try/catch` zbog idempotentnosti),
- zatim gradi putanju: izvor → (opcioni HP → LP → BP → Notch → Delay) → `post` → wet/dry → merge → master → `destination`.

Poseban `skipReconnectRef` sprečava **dvostruku** rekonstrukciju odmah posle `play()` kada `useEffect` reaguje na iste zavisnosti.

### 5.5. Offline render i eksport WAV

**`renderProcessedBuffer(input, chain)`**:

- kreira `OfflineAudioContext` sa istim brojem kanala, dužinom i `sampleRate` kao ulazni buffer,
- instancira iste tipove čvorova kao u živom sistemu,
- propisuje parametre iz `chain`,
- povezuje samo uključene korake,
- dodaje `GainNode` (0.85) pre `destination`,
- `startRendering()` vraća **novi** `AudioBuffer` sa obrađenim signalom.

**`encodeAudioBufferToWav`**:

- piše **RIFF/WAVE** zaglavlje (PCM format 1, 16 bit, little-endian),
- iterira po frejmovima i kanalima, **klamuje** float uzorke u opseg \([-1, 1]\) pre konverzije u `int16`,
- vraća `ArrayBuffer` koji se pakuje u `Blob` i preuzima kao `<a download>`.

Ime izlaznog fajla: `<originalno_ime-bez-ekstenzije>-obradjeno.wav`.

### 5.6. Vizuelizacija (`AnalyserView`)

- **Canvas 2D**, prilagođen **DPR** (retina) skaliranjem transformacije konteksta.
- Petlja `requestAnimationFrame` osvežava prikaz.
- U režimu reprodukcije čita se `getByteTimeDomainData` / `getByteFrequencyData`.
- Kada reprodukcija stane, **poslednji frejm** se čuva (kloniranje `Uint8Array`) da bi spektar/talas ostao **zamrznut** na ekranu — poboljšava UX za diskusiju rezultata.
- Spektar: crtanje stubića po binovima; **oznake na X osi** biraju se algoritmom „1–2–5“ dekade u Hz sa minimalnim razmakom u pikselima da se izbegne preklapanje labela.

### 5.7. Korisnički interfejs (komponente)

| Komponenta | Uloga |
|------------|--------|
| `AudioStudio` | Koren layout-a: tri kolone (lanac, vizuelizacija, parametri), povezivanje hook-a sa panelima. |
| `TransportBar` | Učitaj, Pusti, Stop, Eksport WAV, greške, trajanje, prekidač Original/Obrađeno. |
| `FilterChainPanel` | Lista efekata, uključivanje, izbor aktivnog za editovanje, strelice za redosled (filtri), prikaz trenutnog reda kao tekst „ulaz → … → izlaz“. |
| `VisualizationStack` | Prekidač Talas / Spektar; dva panela PRE i POSLE. |
| `ParameterRack` | Klizači za `frequency`, `Q` ili `delayTime`; dugme reset na fabričke vrednosti (uz očuvanje `enabled`). |
| `AnalyserView` | Canvas crtanje i animacija. |

Stil: **Tailwind CSS v4**, tamna tema (`zinc`), akcent boje za ulaz/izlaz (emerald/cyan).

### 5.8. Demo uzorci (pomoćni skript)

U `public/samples/` nalaze se generisani WAV fajlovi. Skripta `scripts/generate-demo-audio.mjs` (pokretanje: `npm run samples`) sintetizuje:

- sinus, akord, beli šum, frekvencijski sweep, klik-tren, miks tonova i šuma — radi **testiranja** filtara i spektralnog prikaza.

`src/audio/demo-samples-info.ts` dokumentuje nazive i očekivani spektralni sadržaj (za tekstualni opis u radu, ne mora biti povezan direktno sa UI ako nije ubačen u aplikaciju).

---

## 6. Tehnologije i ograničenja

### 6.1. Tehnologije

- **Next.js** (App Router) — rutiranje, `layout`, fontovi (`Geist`), produkcijski build.
- **React 19** — komponente, hookovi.
- **TypeScript** — tipizacija (`ChainEffect`, props).
- **Tailwind CSS v4** — utility-first stilizovanje.
- **Web Audio API** — jezgro DSP-a.

### 6.2. Poznata ograničenja (za diskusiju u radu)

- **Pregledač** i **AudioContext** policy: korisnik mora da **iniciuje** akciju da bi se zvuk „unlock“-ovao (`resume()` posle interakcije).
- **FFT prikaz** je **kvantizovan** (byte podaci) — nije zamena za profesionalni spektroanalizator.
- **Lanac je fiksne dužine** (5 koraka); proširenje zahteva izmene tipova, UI i offline renderera.
- **Nema snimanja sa mikrofona** u trenutnoj verziji — samo fajl kao izvor.

---

## 7. Struktura repozitorijuma (mapa projekta)

```text
src/
  app/
    layout.tsx          # Koren HTML, metadata, fontovi, lang="sr"
    page.tsx            # Početna stranica → AudioStudio
    globals.css         # Globalni stilovi
  audio/
    types.ts            # Tipovi efekata i defaultChain()
    render-offline.ts   # OfflineAudioContext pipeline
    wav-encode.ts       # PCM WAV enkoder
    demo-samples-info.ts
  hooks/
    use-audio-studio.ts # Glavna logika AudioContext grafa i stanja
  components/audio/
    audio-studio.tsx
    transport-bar.tsx
    filter-chain-panel.tsx
    visualization-stack.tsx
    parameter-rack.tsx
    analyser-view.tsx
scripts/
  generate-demo-audio.mjs
public/samples/         # Generisani demo WAV
```

---

## 8. Pokretanje i build

```bash
npm install
npm run dev      # razvoj na http://localhost:3000
npm run build    # produkcijski build
npm run samples  # regeneracija demo WAV uzoraka (Node skripta)
```

---

## 9. Zaključak (predlog teksta za diplomski)

Projekat demonstrira **end-to-end** putanju od **teorije digitalnih filtara i vremenskih efekata** do **funkcionalne web aplikacije**: parametrizovan biquad i delay lanac, **analiza ulaz/izlaz** pomoću `AnalyserNode`, i **reproducibilan eksport** kroz `OfflineAudioContext` i PCM WAV. Arhitektura razdvaja **domen (tipovi + offline render + enkoder)**, **orkestraciju (hook)** i **prezentaciju (React komponente)**, što olakšava dalje proširenje (npr. dodatni efekti, preset-i, spektrogram sa boljom skalom, ili `MediaRecorder` za snimanje izlaza).

---

## 10. Rečnik pojmova (kratko)

- **Uzorak (sample)** — Jedan broj u nizu koji predstavlja jačinu signala u jednom trenutku.  
- **Frekvencija uzorkovanja** — Koliko uzoraka po sekundi ima snimak (npr. 44100 Hz).  
- **Nyquist** — Približno pola te frekvencije; gornja granica smislenog spektra i dizajna diskretnih sistema.  
- **DSP** — Digital Signal Processing; obrada audio niza brojeva algoritmima.  
- **Filter** — Sistem koji različito utiče na različite frekvencije (slabi / ističe deo spektra).  
- **Biquad** — Mali filter drugog reda; građevinska kockica za LP/HP/BP/notch u Web Audio API-ju.  
- **fc** — Granična ili centralna frekvencija filtera (herci); zavisi od tipa.  
- **Q** — Parametar „užine“ efekta oko fc (širi ili uži pojas / rezonansa).  
- **FFT** — Brza Furijeova transformacija; iz kratkog komada talasa pravi spektar (stubići po frekvencijskim binovima).  
- **Bin** — Jedan „stub“ u diskretnom spektru; odgovara uskom opsegu frekvencija (rezolucija zavisi od fftSize i fs).  
- **LTI** — Linearan i vremenski invariantan sistem; mnogi filtri se tako ponašaju u prvom približenju.  
- **Delay** — Kašnjenje signala; vremenski efekat (odjek u širem smislu).  
- **Dry/Wet** — Neobrađena vs obrađena grana mešanja; ovde za prekidač Original/Obrađeno pri slušanju.  
- **Real-time vs offline** — obrada uz reprodukciju vs. preračunavanje celog snimka za fajl (eksport).  

---

*Dokument generisan kao prateća tehnička dokumentacija projekta „DSP radna stanica“ (Diplomski). Za univerzitetski format rada, preporučuje se prebacivanje sadržaja u propisane poglavlje (Uvod, Teorija, Implementacija, Rezultati, Zaključak) i dodavanje slika ekrana (UI) i spektrograma iz aplikacije.*
