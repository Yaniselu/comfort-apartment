# Comfort Apartment · Craiova

Angular 22 și Spring Boot 4 pe Java 21. Aplicația și API-ul rulează pe aceeași origine. Site-ul prezintă apartamentul, iar rezervarea și plata se fac pe Booking.com. Ghidul privat nu înlocuiește procesul legal de înregistrare a turiștilor.

## Pornire locală

Ai nevoie de Java 21, Node.js 24 cu npm și Maven 3.9. Pe Linux sau macOS ai nevoie și de OpenSSL. Dacă ai arhiva care include deja `backend/target/apartment-1.0.0.jar`, poți porni cu Java 21 fără recompilare.

Din rădăcina proiectului, pe Windows rulează în PowerShell `./scripts/start.ps1`. Pe Linux sau macOS rulează `bash scripts/start.sh`.

- Deschide [pagina principală](http://127.0.0.1:3000/) sau [administrarea](http://127.0.0.1:3000/#/admin).
- Contul unic este `admin`. La prima pornire scriptul creează o parolă aleatorie la `ADMIN_PASSWORD` în `data/secrets.properties`. Accesul la acest fișier trebuie restricționat la utilizatorul local. Nu-l trimite și nu-l salva în Git.
- Completează formularul privat. La adresă scrie numai strada și numărul. Aplicația adaugă Craiova și România la navigare. Blocul, apartamentul și codurile au câmpuri separate. Scrie instrucțiunile în română și engleză dacă ai oaspeți străini.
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

## Turul controlat prin derulare

Sunt incluse cinci randări AI orientative pornind de la capturile gazdei. Înainte de publicare înlocuiește-le cu fotografiile originale verificate și actualizează mențiunile despre randări din galerie, pagina principală, check-in și textul legal. Păstrează numele din `frontend/public/images` și elimină metadatele de localizare. Nu include capturile cu interfața Booking sau bara de adresă.

Pentru turul video, filmează orizontal, cu focalizarea și expunerea stabile, mișcări lente și fără zoom digital. Pentru o reconstrucție 3D separată sunt utile trasee suprapuse, filmate din mai multe unghiuri, inclusiv trecerile dintre camere. Evită persoanele, parolele, codurile, documentele, cheile și numerele apartamentelor. Inspectează reflexiile.

Montează un clip cu cinci secvențe de durate egale, în ordinea dormitor, living, bucătărie, baie, hol. Pentru altă ordine modifică `rooms` din `frontend/src/shared.ts`. Un clip randat dintr-o scenă 3D se poate folosi în același mod. Scriptul FFmpeg pregătește fișierul pentru căutare rapidă în ambele sensuri și elimină sunetul și metadatele. Reconstrucția 3D necesită materialul sursă și procesare separată.

```sh
bash scripts/tour.sh /cale/absoluta/film-montat.mp4
```

Recompilează proiectul. Spring detectează `frontend/public/tour.mp4` inclus în JAR și suportă HTTP Range. Păstrează suportul pentru răspunsuri 206 pe proxy. Pentru vizitatorii care preferă mișcare redusă rămân comenzile manuale. Testează și pe Safari iOS și Android cu filmul final.

## Configurare pentru producție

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
