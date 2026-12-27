# Comfort Apartment · Craiova

Site-ul apartamentului: interfață Angular 22 și un API Node.js care rulează ca funcție Vercel. Rezervarea și plata se fac pe Booking.com. Ghidul privat pentru oaspeți nu înlocuiește procesul legal de înregistrare a turiștilor.

## Structură

| Cale | Rol |
|---|---|
| `frontend/` | Aplicația Angular (pagini, admin, asistentul Velosyntech AI, traduceri în 7 limbi). |
| `api/guide.js` | Funcția Vercel: rutele `/api/*`, limitarea cererilor, stocarea în Vercel Blob. |
| `server/stays.js` | Codurile de acces, ghidul privat, contul de admin, copiile de siguranță. Totul e criptat cu AES-256-GCM. |
| `server/site.js` | Setările publice editabile din admin (ore, recenzii, poze, texte), validate câmp cu câmp. |
| `test/` | Testele serverului (`npm test`). |
| `vercel.json` | Build, rescrieri de adrese și antetele de securitate (CSP strict, HSTS etc.). |

## Dezvoltare

```sh
npm ci
npm test
npm run build
```

Rezultatul compilării se află în `frontend/dist/browser`. Pentru interfață poți rula `npm start` în `frontend`.

## Vercel

Proiectul rulează pe Vercel cu un spațiu Vercel Blob **privat** conectat la proiect. Variabile de mediu, toate marcate ca secrete:

| Variabilă | Rol |
|---|---|
| `APP_KEY` | 32 de octeți aleatorii (`openssl rand -base64 32`). Criptează datele private. Dacă o schimbi, datele vechi nu mai pot fi citite. |
| `ADMIN_PASSWORD` | Parola inițială de admin (utilizator `admin`). Din admin poți alege alt utilizator și altă parolă. Dacă le uiți, schimbă această variabilă și fă Redeploy: contul `admin` cu noua parolă funcționează din nou. |
| `GUIDE_JSON` | Opțional: datele inițiale ale apartamentului pentru oaspeți. Din admin le poți modifica sau readuce la aceste valori. |
| `PUBLIC_OPERATOR` | Opțional: identitatea operatorului afișată pe pagina de confidențialitate. |

Nu pune niciodată în Git, în imagini sau în loguri date private: codul de acces, Wi-Fi, adresa exactă, telefonul gazdei. Depozitul este public.

## Administrare

La `/admin` gazda poate gestiona:

- **Coduri:** coduri de check-in pe perioade, pe care le poate bloca sau șterge. Mesajul pentru oaspete se generează în limba aleasă.
- **Apartament:** datele private pentru oaspeți, în fiecare limbă.
- **Conținut:** descrierea, facilitățile, regulile, checklist-ul de plecare și linkul Booking.com.
- **Locuri:** locurile utile (adaugă, editează, șterge, ordonează). Pentru fiecare loc lipești un link Google Maps; distanța și costul cu Bolt, Uber și autobuzul se calculează automat din locația apartamentului. Locația apartamentului rămâne criptată pe server; pe site apar doar distanțele, rotunjite la kilometru.
- **Recenzii:** nota totală, notele pe categorii și recenziile, cu traduceri.
- **Poze:** încărcare, slideshow, galerie, poza de check-in.
- **Setări:** orele de check-in și check-out, utilizatorul și parola, copia de siguranță (descărcare și restaurare).

## SEO

Paginile au adrese reale (`/apartament`, `/check-in`…). Linkurile vechi cu `/#/` sunt redirecționate automat. Fiecare pagină are titlu, descriere, adresă canonică și variante de limbă (`?lang=en` etc.). Sitemap-ul e în `frontend/public/sitemap.xml`, iar datele structurate schema.org se generează din setări.
