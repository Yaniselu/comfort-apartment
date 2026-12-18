# Comfort Apartment · Craiova

Interfață Angular 22 cu API Spring Boot 4 pe Java 21 pentru serverul propriu și adaptor Node.js pentru Vercel Functions. Aplicația și API-ul rulează pe aceeași origine. Site-ul prezintă apartamentul, iar rezervarea și plata se fac pe Booking.com. Ghidul privat nu înlocuiește procesul legal de înregistrare a turiștilor.

## Pornire locală

Ai nevoie de Java 21, Node.js 24 cu npm și Maven 3.9. Pe Linux sau macOS ai nevoie și de OpenSSL. Dacă ai arhiva care include deja `backend/target/apartment-1.0.0.jar`, poți porni cu Java 21 fără recompilare.

Din rădăcina proiectului, pe Windows rulează în PowerShell `./scripts/start.ps1`. Pe Linux sau macOS rulează `bash scripts/start.sh`.

- Deschide [pagina principală](http://127.0.0.1:3000/) sau [administrarea](http://127.0.0.1:3000/#/admin).
- Contul unic este `admin`. La prima pornire scriptul creează o parolă aleatorie la `ADMIN_PASSWORD` în `data/secrets.properties`. Accesul la acest fișier trebuie restricționat la utilizatorul local. Nu-l trimite și nu-l salva în Git.
- Completează formularul privat. La adresă scrie numai strada și numărul. Aplicația adaugă Craiova și România la navigare. Blocul, apartamentul și codurile au câmpuri separate. Scrie instrucțiunile în limbile oaspeților. Conținutul privat rămâne în forma introdusă de gazdă.
- Alege începutul și sfârșitul perioadei în ora României. Salvează codul afișat o singură dată. Trimite-l doar oaspetelui potrivit pe canalul de rezervare. Îl poți revoca folosind perioada și referința. Pentru identificare, păstrează referința în rezervarea potrivită.
- Verifică dintr-o fereastră separată [pagina de check-in](http://127.0.0.1:3000/#/check-in). După plecare schimbă și codurile fizice care trebuie rotite. Revocarea afectează ghidul web. Nu poate șterge capturi sau schimba yale.

## Compilare și teste

Din rădăcină, pentru fiecare versiune nouă rulează comenzile de mai jos. Scripturile de pornire refolosesc arhiva JAR dacă există.

```sh
cd frontend
npm ci
npm run build
cd ../backend
mvn clean verify
cd ..
```

JAR-ul include fișierele din `frontend/dist/browser`. În dezvoltare poți rula suplimentar `npm start` în `frontend`. Proxy-ul pentru `/api` folosește portul 3000. Verifică `npm audit` și dependențele Maven înainte de publicare. Testele Java acoperă inclusiv limitele în timp, orarul de vară, revocarea, reluarea după restart, modificarea fișierului criptat, autentificarea, refuzul cererilor cross-site și limitarea cererilor.

## Fotografii și tur cinematic

Galeria folosește toate cele 20 de fotografii originale de 1600 × 1200 px, păstrate în `frontend/public/photos`. Miniaturile WebP separate se încarcă la cerere. Verifică întotdeauna metadatele și reflexiile înainte de a adăuga fotografii. Fișierele din `public` și din depozitul Git sunt accesibile altor persoane.

Turul de pe pagina principală și cel de la `/#/tur` parcurg 16 cadre din șase zone. Poți derula în ambele sensuri. Pagina dedicată include și redare, pauză, ecran complet, selecția camerei, săgeți și gesturi.

În `frontend/src/depth.ts`, WebGL 2 proiectează fiecare fotografie pe o suprafață 3D separată. Grilele de adâncime relativă din `frontend/public/depth` au 240 × 180 de eșantioane de câte un octet și au fost estimate local cu [Depth Anything V2 Small](https://huggingface.co/onnx-community/depth-anything-v2-small). Geometria nu are scară metrică. Tranzițiile între perspective acoperă zonele fără fotografii suprapuse. Pentru a înlocui o fotografie din tur trebuie refăcută și grila asociată. Ordinea cadrelor se află în `frontend/src/photos.ts`. Fără WebGL sau dacă utilizatorul preferă mișcare redusă sunt afișate fotografiile.

Opțional, pentru un viitor clip real pe serverul Spring, folosește `bash scripts/tour.sh /cale/absoluta/film-montat.mp4` și recompilează. Pe pagina principală respectă ordinea din `rooms` la montaj. Turul fotografic separat rămâne disponibil.

## Limbi, reguli și confidențialitate

Interfața oferă română, bulgară, spaniolă, portugheză europeană, sârbă cu alfabet latin, greacă și engleză. Dicționarul din `frontend/src/translations.ts` este încărcat la nevoie. Steagurile, fonturile și pictogramele sunt locale. Opțiunea de stocare se păstrează în localStorage timp de 180 de zile, iar limba numai cu acordul vizitatorului. Revocarea din footer șterge preferința de limbă. Nu se folosesc instrumente de analiză sau publicitate.

Regulile afișate la apartament, check-in și `/#/termeni` sunt în `frontend/src/rules.ts`. Intervalul codurilor de acces se stabilește separat pentru fiecare rezervare. Politica de confidențialitate este la `/#/confidentialitate`, cu redirecționare de la `/#/legal`. Scriptul `frontend/make-errors.mjs` generează pagina 404 pentru Vercel și pentru Spring la compilare.

## Vercel

Din rădăcina proiectului, `npm ci`, `npm test` și `npm run build` verifică adaptorul și compilează interfața. Configurația din `vercel.json` publică numai directorul rezultat și trimite cererile API la `api/guide.js`. Serverul folosește biblioteca oficială Vercel Blob, cu citiri fără cache, scrieri condiționate prin ETag și criptare AES-256-GCM. O actualizare concurentă poate întoarce HTTP 409. Reîncarcă starea înainte de a încerca din nou.

- Folosește un spațiu Vercel Blob **privat** separat pentru fiecare mediu. Conectează-l prin OIDC la proiect. Configurează `ADMIN_PASSWORD` și `APP_KEY` ca secrete în Vercel, cu valori diferite pentru fiecare mediu, înainte de deploy. Lipsa secretelor închide accesul privat. Datele criptate de serverul Java și de adaptorul Vercel au formate diferite.
- Nu utiliza date reale în Preview. Păstrează activă autentificarea Vercel și permite acces la secrete doar codului verificat. Nu distribui linkuri care ocolesc autentificarea. Înlocuiește parola din Project Settings → Environment Variables, apoi publică din nou și dezactivează versiunile vechi cu acces la date. Păstrează cheia de criptare neschimbată pentru același spațiu de stocare.
- Verifică după publicare accesul la ghid, expirarea și revocarea. Sesiunea administratorului expiră după 15 minute. În Vercel, înregistrările expirate se curăță la autentificare sau actualizare. Limitarea cererilor în memorie se aplică fiecărei instanțe. Înainte de deschiderea către public configurează și limite centralizate în firewall pentru rutele private, protejând inclusiv accesul direct la funcție.
- Folosește un plan care permite activitatea comercială pentru lansarea serviciului de cazare. Completează informațiile despre operator și verifică obligațiile de mai jos. Nu include secrete în Git, ZIP, HTML, imagini sau loguri.

## Configurare pentru serverul Spring Boot

Folosește o singură instanță. Rulează JAR-ul cu un utilizator dedicat, în spatele unui proxy HTTPS. Configurează secretele printr-un serviciu de gestiune a secretelor. Nu folosi fișierele de test și nu încărca niciodată directorul `data` în zona publică.

| Variabilă | Rol |
|---|---|
| `APP_KEY` | 32 de octeți aleatorii în Base64, de exemplu din `openssl rand -base64 32`. Păstrează cheia separat de backup. |
| `ADMIN_PASSWORD` | Parolă aleatorie unică, 24–128 de caractere, de exemplu din `openssl rand -hex 24`. Schimbarea necesită repornire. |
| `DATA_DIR` | Volum persistent privat pentru `guide.enc`, implicit `data`. Sistemul de fișiere trebuie să accepte redenumire atomică. |
| `PUBLIC_OPERATOR` | Identitatea legală publică, sediul și datele de contact profesionale, identificatorii aplicabili și informațiile suplimentare de confidențialitate. Se afișează public la `/#/legal`. Nu introduce informații de acces. |
| `BIND_ADDRESS`, `PORT` | Implicit `127.0.0.1` și `3000`. Expune doar proxy-ul către internet. |

Pornește prin `java -jar backend/target/apartment-1.0.0.jar`. Serverul refuză pornirea fără secrete sau dacă autentificarea criptografică a fișierului eșuează. Cheia pierdută face datele nerecuperabile. Pentru rotație, salvează securizat ghidul, revocă accesul, arhivează datele vechi, apoi configurează cheia și un volum nou. Reintrodu ghidul și emite coduri noi. Testează restaurarea backupurilor într-un mediu izolat.

- Folosește HTTPS pe domeniul real, redirecționare de la HTTP, limite de trafic la proxy și, preferabil, autentificare multifactor suplimentară la proxy pentru `/api/login` și `/api/admin/**`. Dezactivează cache-ul pentru API și logarea corpurilor de cerere, răspunsurilor, tokenurilor și codurilor. Protejează endpointurile chiar dacă pagina folosește navigare cu `#`.
- Parola este comparată pe server. Există o singură sesiune de administrare de 15 minute, în memorie. Codul pentru sejur are 60 de biți aleatorii. Este păstrată doar amprenta SHA-256 în starea criptată cu AES-256-GCM. Accesul începe inclusiv la ora selectată și se încheie exclusiv la ora de final. Interfața oaspetelui se închide după cel mult 15 minute sau la expirare și reverifică accesul la fiecare minut. Codul poate fi introdus din nou în timpul sejurului. Datele deja văzute nu pot fi retrase.
- Nu accepta de la internet antete de identificare a IP-ului fără un proxy de încredere. Aplicația folosește IP-ul conexiunii directe. Dacă toate cererile vin de la un proxy, limitele de 5 autentificări și 20 de verificări pe minut se împart între vizitatori. Configurează protecția împotriva abuzului și la marginea rețelei.
- Confirmă distanțele și intervalele estimate pentru transport, programul târgului și locurile utile. Verifică tarifele de transport la operatori. Actualizează `places.ts`, `info.ts` și data sursei în `shared.ts`. Distanța de circa 2 km este o aproximare geografică a zonei, nu un traseu măsurat la intrare.
- Verifică împreună cu un specialist obligațiile de clasificare și autorizare turistică, informarea consumatorilor, termenii și conformitatea GDPR în funcție de operator și găzduire. Completează identitatea operatorului, destinatarii, transferurile, temeiurile, duratele pentru jurnale și backupuri și modalitatea de exercitare a drepturilor. Testează accesibilitatea și solicită o verificare de securitate înainte de lansare. Textele incluse nu certifică conformitatea.
- Licențele fotografiilor de oraș și atribuirea autorilor apar la `/#/legal`. Imaginile de oraș sunt derivate din Wikimedia Commons și păstrează licențele indicate. Fonturile și iconițele se încarcă local. Nu sunt incluse servicii de analiză sau publicitate.
