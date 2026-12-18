# OmniTool

OmniTool raccoglie **41 strumenti** per sviluppo, sicurezza, grafica, testo e calcolo. L’app elabora testi, file e immagini nel browser e funziona senza account o backend. L’interfaccia è disponibile in italiano e inglese, con tema scuro predefinito e tema chiaro opzionale.

## Avvio locale

Per lo sviluppo puoi usare Node.js 24 e npm. Dalla radice del progetto esegui

```sh
npm ci
npm run dev
```

Apri l’indirizzo indicato da Vite nel terminale. Premi **Ctrl+K** o **⌘K** per cercare uno strumento da qualsiasi pagina e **Invio** per aprire il primo risultato. La stella aggiunge uno strumento ai preferiti.

## Catalogo

| Categoria | Strumenti |
| --- | --- |
| Sviluppo (11) | JSON, regex, UUID, timestamp Unix e ISO 8601, URL, confronto di testi e file, cron, conversione JSON/YAML/XML/CSV, SQL, anteprima Markdown, Base64 e altre codifiche |
| Sicurezza (6) | JWT, password e passphrase, hash, checksum di file, AES-GCM, lettura di certificati X.509 |
| Grafica (9) | Conversione colori, palette, contrasto WCAG, conversione immagini, compressione e ridimensionamento, favicon, generazione e lettura di QR, codici a barre |
| Testo (6) | Conteggio parole e caratteri, conversione tra convenzioni di scrittura, Lorem Ipsum, ordinamento e deduplicazione delle righe, escape e unescape, slug |
| Calcolo (9) | Unità di misura, basi numeriche, calcolatrice scientifica, percentuali e IVA, differenza tra date, fusi orari, subnet IPv4/CIDR, proporzioni e DPI, numeri casuali |

Ogni strumento ha un indirizzo dedicato. Ad esempio, `/qr` genera un QR e `/reader` lo legge da un’immagine o dalla fotocamera. Per usare la fotocamera occorre concedere il permesso al browser.

## Dati e modalità offline

OmniTool salva in `localStorage` la lingua, i preferiti e gli identificativi degli ultimi quattro strumenti aperti. I contenuti inseriti e i file elaborati restano nel browser.

Nella pagina `/jwt` puoi leggere header e payload senza fornire una chiave. La verifica della firma è un’operazione separata. Gli avvisi di scadenza e di validità temporale compaiono anche per token non verificati. Usa chiavi di prova.

La build di produzione include una PWA. Dopo il primo caricamento online e il completamento della cache, puoi riaprire gli strumenti offline. Per provarla in locale esegui `npm run build` seguito da `npm run preview`.

## Comandi

| Comando | Funzione |
| --- | --- |
| `npm run dev` | Avvia Vite in sviluppo. |
| `npm run lint` | Analizza il codice con Oxlint. |
| `npm run build` | Controlla i tipi con TypeScript e genera la versione di produzione in `dist/`. |
| `npm run preview` | Serve localmente l’ultima build. |
| `npm test` | Rigenera la build ed esegue i test in Chrome tramite Playwright. |

I [test nel browser](smoke.mjs) richiedono Google Chrome installato e la porta locale `4188` libera. Controllano tutte le pagine a larghezza mobile, alcuni risultati di riferimento, la ricerca, i preferiti, i link alle licenze e l’apertura offline. La scansione QR usa un flusso video simulato.

Per pubblicare l’app, servi il contenuto di `dist/` alla radice di un sito HTTPS. Configura il server per restituire `index.html` quando un percorso dell’app, come `/json`, viene aperto direttamente.

## Struttura del progetto

- [Catalogo](src/catalog.ts) e [App](src/App.tsx) definiscono categorie, nomi, ricerca e percorsi.
- [Workshop](src/Workshop.tsx) costruisce i moduli a partire dai [campi](src/fields.ts). Il componente [Box](src/components/box.tsx) raggruppa contenuti, opzioni e risultati.
- [Compute](src/compute.ts) esegue le elaborazioni in un Web Worker. Le funzioni per [crittografia](src/secure.ts), [colori](src/colors.ts) e [immagini](src/media.ts) hanno moduli dedicati.
- La cartella [src/pages/](src/pages/) contiene i componenti per QR, JWT, unità di misura e codifiche.

## Licenze di terze parti

Dal footer puoi aprire i [crediti di Uiverse e la licenza MIT](public/uiverse.txt) e la [pagina delle librerie dirette](public/licenses.html). Espandi una voce per leggere la licenza della versione distribuita. Gli [avvisi completi](public/third-party.txt) includono anche le dipendenze indirette presenti nella build.

Durante `npm run build`, il [plugin degli avvisi](notices.ts) esamina i moduli inclusi da Vite nell’app e nel Web Worker, rileva il CSS di Tailwind e verifica i componenti del service worker Workbox. I testi provengono dai pacchetti installati e dalla cartella [licenses/](licenses/). In sviluppo viene mostrata l’ultima versione generata in `public/`.
