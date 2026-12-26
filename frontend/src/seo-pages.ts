// Page titles and descriptions, shared by the app and by the build script
// that writes a ready-made HTML file per page (prerender.mjs), so search
// engines and link previews see them without running JavaScript.
// Keep this file free of imports.
export const keywords: [string, string] = [
  "Comfort Apartment Craiova, apartament Craiova, cazare Craiova, apartament în regim hotelier Craiova, regim hotelier Craiova, cazare 1 Mai Craiova, apartament de închiriat Craiova, parcare gratuită Craiova",
  "Comfort Apartment Craiova, apartment Craiova, accommodation Craiova, Craiova apartment rental, where to stay in Craiova, Craiova Romania apartment, free parking Craiova",
];
export const pages: Record<string, { title: [string, string]; text: [string, string]; index: boolean }> = {
  "/": {
    title: [
      "Comfort Apartment Craiova · Apartament în regim hotelier cu parcare gratuită",
      "Comfort Apartment Craiova · Entire apartment with free parking",
    ],
    text: [
      "Apartament întreg de 50 m² în Craiova, cu dormitor separat, bucătărie, balcon închis, Wi-Fi și parcare privată gratuită. Rezervă pe Booking.com.",
      "An entire 50 m² apartment in Craiova with a separate bedroom, kitchen, enclosed balcony, Wi-Fi and free private parking. Book on Booking.com.",
    ],
    index: true,
  },
  "/apartament": {
    title: ["Apartament", "Apartment"],
    text: [
      "Fotografii, facilități și reguli pentru Comfort Apartment din Craiova: living, dormitor, bucătărie, baie și balcon.",
      "Photos, amenities and house rules for Comfort Apartment in Craiova: living room, bedroom, kitchen, bathroom and balcony.",
    ],
    index: true,
  },
  "/check-in": {
    title: ["Check-in", "Check-in"],
    text: [
      "Ghidul de check-in pentru oaspeții Comfort Apartment: introdu codul primit de la gazdă pentru acces, parcare și Wi-Fi.",
      "The check-in guide for Comfort Apartment guests: enter the code from your host for entry, parking and Wi-Fi.",
    ],
    index: true,
  },
  "/locatii": {
    title: ["Locuri utile", "Places"],
    text: [
      "Restaurante, cumpărături, obiective turistice și transport lângă Comfort Apartment din Craiova, cu distanțe și costuri estimate.",
      "Restaurants, shopping, sights and transport near Comfort Apartment in Craiova, with distances and estimated costs.",
    ],
    index: true,
  },
  "/info": {
    title: ["Informații utile", "Good to know"],
    text: [
      "Informații utile pentru sejurul în Craiova: urgențe, farmacii, transport, evenimente și vremea.",
      "Useful information for your stay in Craiova: emergencies, pharmacies, transport, events and weather.",
    ],
    index: true,
  },
  "/termeni": {
    title: ["Termeni și condiții", "Terms and conditions"],
    text: [
      "Termenii de utilizare ai site-ului Comfort Apartment din Craiova.",
      "Terms of use for the Comfort Apartment Craiova website.",
    ],
    index: true,
  },
  "/confidentialitate": {
    title: ["Politica de confidențialitate", "Privacy policy"],
    text: [
      "Cum folosește site-ul Comfort Apartment datele vizitatorilor.",
      "How the Comfort Apartment website uses visitors' data.",
    ],
    index: true,
  },
  "/admin": { title: ["Administrare", "Admin"], text: ["", ""], index: false },
};
