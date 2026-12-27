import { Injectable, computed, inject, signal } from "@angular/core";
import { rooms, photos } from "./photos";
import { Ui, IconName, defaultBooking } from "./shared";
import { rating, Review } from "./reviews-data";

// Everything the host can change from the admin page. The site starts with
// these defaults and then shows the saved settings from /api/site.
export type Room = (typeof rooms)[number]["file"];
export type Category = "cleanliness" | "comfort" | "facilities" | "value" | "location" | "staff" | "wifi";
// A text the host wrote: Romanian and English, other languages optional.
export type Text = Partial<Record<"ro" | "en" | "bg" | "es" | "pt" | "sr" | "el", string>>;
export type Item = { icon: IconName; text: Text };
// A place on the Places page. km is the road distance from the apartment;
// without it the page shows only the map links.
export type Place = {
  name: Text;
  note: Text;
  cat: number;
  icon: IconName;
  photo: string;
  query: string;
  point?: string;
  km: number | null;
  illustrative?: boolean;
};
export const placeCategories: [string, string][] = [
  ["Toate", "All"],
  ["De vizitat", "Sights"],
  ["Shopping", "Shopping"],
  ["Restaurante", "Restaurants"],
  ["Sănătate", "Health"],
  ["Transport", "Transport"],
];
// Pictures shipped for places (public/images/<name>.webp).
export const placeImages = [
  "centre", "park", "museum", "square", "street", "btg", "malla", "mallb", "craft", "grill",
  "soup", "medical", "clinic", "meds", "pharmacy", "rail", "air",
];
export function placePhoto(photo: string, thumb = false) {
  return placeImages.includes(photo) ? `/images/${photo}.webp` : photoUrl(photo, thumb);
}
export type Settings = {
  times: { checkin: string; checkout: string };
  rating: { score: number | null; count: number | null; categories: { key: Category; score: number }[] };
  reviews: Review[];
  hero: { room: Room; photo: string; focus: string }[];
  gallery: { photo: string; room: Room; ro: string; en: string }[];
  checkinPhoto: string;
  missingPhoto: string;
  about: Text;
  rules: Item[];
  facilities: Item[];
  checklist: Text[];
  booking: string;
  places: Place[];
};
// Icons offered in the admin page (the server accepts the same list).
export const iconChoices: IconName[] = [
  "ban", "cigarette", "pet", "moon", "clock", "door", "key", "parking", "wifi", "bed", "tv",
  "fridge", "coffee", "bath", "sofa", "size", "heat", "shirt", "car", "check", "info", "phone",
  "pin", "lock", "star", "calendar", "food", "shopping", "images", "house", "language", "bus",
  "train", "plane", "sun", "map", "bell", "museum", "park", "hospital", "pill",
];
const pair = (ro: string, en: string): Text => ({ ro, en });
export const categoryNames: Record<Category, [string, string]> = {
  cleanliness: ["Curățenie", "Cleanliness"],
  comfort: ["Confort", "Comfort"],
  facilities: ["Facilități", "Facilities"],
  value: ["Raport calitate/preț", "Value for money"],
  location: ["Locație", "Location"],
  staff: ["Personal", "Staff"],
  wifi: ["Wi-Fi gratuit", "Free WiFi"],
};
// Booking.com's words for an overall score.
export function scoreLabel(score: number): [string, string] {
  if (score >= 9.5) return ["Excepțional", "Exceptional"];
  if (score >= 9) return ["Superb", "Superb"];
  if (score >= 8.6) return ["Fabulos", "Fabulous"];
  if (score >= 8) return ["Foarte bine", "Very good"];
  if (score >= 7) return ["Bine", "Good"];
  return ["Plăcut", "Pleasant"];
}
export const defaults: Settings = {
  times: { checkin: "15:00", checkout: "11:00" },
  rating: { score: rating.score, count: rating.count || null, categories: [] },
  reviews: rating.reviews,
  hero: rooms.map((r) => ({ room: r.file, photo: String(r.id), focus: r.focus })),
  gallery: photos.map((p) => ({ photo: String(p.id), room: p.room, ro: p.ro, en: p.en })),
  checkinPhoto: "34",
  missingPhoto: "25",
  about: pair(
    "Ai la dispoziție întregul apartament de 50 m², cu dormitor separat, living, bucătărie și balcon închis. Parcarea privată este gratuită.",
    "Enjoy the entire 50 m² apartment with a separate bedroom, living room, kitchen and enclosed balcony. Private parking is free.",
  ),
  rules: [
    { icon: "ban", text: pair("Fără petreceri.", "No parties.") },
    { icon: "cigarette", text: pair("Fumatul este permis doar pe balcon.", "Smoking is allowed only on the balcony.") },
    { icon: "pet", text: pair("Nu sunt permise animalele de companie.", "No pets allowed.") },
  ],
  facilities: [
    { icon: "parking", text: pair("Parcare privată gratuită la proprietate, fără rezervare", "Free private parking on site, no reservation needed") },
    { icon: "wifi", text: pair("Wi-Fi gratuit în tot apartamentul", "Free Wi-Fi throughout the apartment") },
    { icon: "tv", text: pair("Smart TV cu ecran plat", "Flat-screen Smart TV") },
    { icon: "heat", text: pair("Încălzire prin pardoseală", "Underfloor heating") },
    { icon: "food", text: pair("Bucătărie privată cu chicinetă", "Private kitchen with kitchenette") },
    { icon: "fridge", text: pair("Frigider, plită și cuptor cu microunde", "Fridge, hob and microwave") },
    { icon: "coffee", text: pair("Espressor, veselă și tacâmuri", "Coffee machine, dishes and cutlery") },
    { icon: "bed", text: pair("1 dormitor · 2 paturi", "1 bedroom · 2 beds") },
    { icon: "sofa", text: pair("Canapea de colț", "Corner sofa") },
    { icon: "door", text: pair("Balcon închis cu vedere", "Enclosed balcony with a view") },
    { icon: "bath", text: pair("Baie cu duș", "Bathroom with shower") },
    { icon: "check", text: pair("Prosoape și uscător de păr", "Towels and hairdryer") },
    { icon: "shirt", text: pair("Fier și masă de călcat", "Iron and ironing board") },
    { icon: "language", text: pair("Limbi vorbite de gazdă: română și engleză", "Your host speaks Romanian and English") },
  ],
  checklist: [
    pair("Închide geamurile și ușa de la balcon.", "Close the windows and the balcony door."),
    pair("Stinge luminile și oprește televizorul.", "Turn off the lights and the TV."),
    pair("Lasă termostatul cum scrie în ghid.", "Leave the thermostat as the guide says."),
    pair("Strânge gunoiul în sacul din bucătărie.", "Put the rubbish in the kitchen bin bag."),
    pair("Verifică dulapurile, baia și încărcătoarele să nu uiți nimic.", "Check the wardrobes, bathroom and chargers so you leave nothing behind."),
    pair("Lasă cheile cum ți-a indicat gazda și închide ușa.", "Leave the keys as your host asked and close the door."),
  ],
  booking: defaultBooking,
  places: [
    { name: pair("Centrul Vechi", "Old Town"), note: pair("Străduțe pietonale, cafenele și terase", "Pedestrian streets, cafés and terraces"), cat: 1, icon: "museum", photo: "centre", query: "Strada Frații Buzești", point: "44.31655,23.79390", km: 3 },
    { name: pair("Parcul Romanescu", "Romanescu Park"), note: pair("Parcul Nicolae Romanescu · Lacul și podul suspendat", "Nicolae Romanescu Park · Lake and suspension bridge"), cat: 1, icon: "park", photo: "park", query: "Parcul Nicolae Romanescu, intrarea principală", point: "44.30156,23.79996", km: 2 },
    { name: pair("Muzeul de Artă", "Art Museum"), note: pair("Palatul Jean Mihail și lucrări de Brâncuși", "Jean Mihail Palace and works by Brâncuși"), cat: 1, icon: "museum", photo: "museum", query: "Muzeul de Artă Craiova", point: "44.31914,23.79509", km: 3 },
    { name: pair("Piața Mihai Viteazul", "Mihai Viteazul Square"), note: pair("Centrul orașului și Târgul de Crăciun, iarna", "City centre and the winter Christmas market"), cat: 1, icon: "pin", photo: "square", query: "Piața Mihai Viteazul", point: "44.31798,23.79493", km: 3 },
    { name: pair("Strada Lipscani", "Lipscani Street"), note: pair("Plimbare prin centrul istoric", "Old town promenade"), cat: 1, icon: "pin", photo: "street", query: "Strada Lipscani", point: "44.31667,23.79705", km: 3 },
    { name: pair("Grădina Botanică", "Botanical Garden"), note: pair("Grădina Botanică „Alexandru Buia”", "Alexandru Buia Botanical Garden"), cat: 1, icon: "park", photo: "btg", query: "Grădina Botanică Alexandru Buia, Strada Constantin Lecca", point: "44.32422,23.78638", km: 4 },
    { name: pair("Electroputere Mall", "Electroputere Mall"), note: pair("Magazine și restaurante pe Calea București", "Shops and dining on Calea București"), cat: 2, icon: "shopping", photo: "malla", query: "Electroputere Mall, Calea București 80", point: "44.31205,23.83232", km: 6, illustrative: true },
    { name: pair("Promenada Craiova", "Promenada Craiova"), note: pair("Mall pe Calea Severinului", "Shopping mall on Calea Severinului"), cat: 2, icon: "shopping", photo: "mallb", query: "Promenada Mall, Calea Severinului 61", point: "44.33075,23.77054", km: 6, illustrative: true },
    { name: pair("Craft", "Craft"), note: pair("Pub și restaurant în centru", "Central pub and restaurant"), cat: 3, icon: "food", photo: "craft", query: "CRAFT, Strada Eugeniu Carada 12", point: "44.31520,23.80211", km: 3, illustrative: true },
    { name: pair("Restaurant Epoca", "Epoca Restaurant"), note: pair("Steakhouse și vinuri", "Steakhouse and wine bar"), cat: 3, icon: "food", photo: "grill", query: "Epoca Steak House & Wine Bar, Strada Alexandru Macedonski 51", point: "44.31201,23.79991", km: 3, illustrative: true },
    { name: pair("Casa Ghincea", "Casa Ghincea"), note: pair("Preparate românești", "Romanian cuisine"), cat: 3, icon: "food", photo: "soup", query: "Restaurant Casa Ghincea, Strada Madona Dudu 31", point: "44.31680,23.79173", km: 3, illustrative: true },
    { name: pair("Spitalul Județean de Urgență", "County Emergency Hospital"), note: pair("UPU · Strada Tabaci 1", "Emergency department · Strada Tabaci 1"), cat: 4, icon: "hospital", photo: "medical", query: "UPU Spitalul Clinic Județean de Urgență Craiova, Strada Tabaci 1", point: "44.30529,23.79205", km: 2, illustrative: true },
    { name: pair("Spitalul Filantropia", "Filantropia Hospital"), note: pair("Spital clinic municipal", "Municipal hospital"), cat: 4, icon: "hospital", photo: "clinic", query: "Spitalul Clinic Municipal Filantropia, Strada Filantropiei 1", point: "44.32211,23.79174", km: 4, illustrative: true },
    { name: pair("Farmacii deschise acum", "Open pharmacies"), note: pair("Caută în hartă și confirmă telefonic programul", "Search the map and call to confirm opening hours"), cat: 4, icon: "pill", photo: "meds", query: "Farmacii deschise acum", km: null, illustrative: true },
    { name: pair("Farmacia Dr. Max", "Dr. Max pharmacy"), note: pair("Electroputere Mall · Verifică programul", "Electroputere Mall · Check opening hours"), cat: 4, icon: "pill", photo: "pharmacy", query: "Farmacia Dr Max Electroputere Mall, Calea București 80", point: "44.31212,23.83198", km: 6, illustrative: true },
    { name: pair("Gara Craiova", "Craiova railway station"), note: pair("Trenuri regionale și interurbane", "Regional and intercity trains"), cat: 5, icon: "train", photo: "rail", query: "Gara Craiova", point: "44.32883,23.81668", km: 5 },
    { name: pair("Aeroportul Craiova", "Craiova Airport"), note: pair("Terminal pasageri · CRA", "Passenger terminal · CRA"), cat: 5, icon: "plane", photo: "air", query: "Aeroportul Internațional Craiova", point: "44.31881,23.88910", km: 11, illustrative: true },
  ],
};
// Shipped photos are numbers; photos uploaded from the admin page are u-<uuid>.
export function photoUrl(photo: string, thumb = false) {
  if (/^u-[0-9a-f-]{36}$/.test(photo)) return `/api/photo?k=${photo}${thumb ? "&t=1" : ""}`;
  if (/^\d{1,3}$/.test(photo)) return `/photos/${thumb ? "thumbs" : "w"}/${photo}.webp`;
  return "";
}
export function roomName(room: Room) {
  return rooms.find((r) => r.file === room) ?? rooms[0];
}

@Injectable({ providedIn: "root" })
export class Site {
  private ui = inject(Ui);
  settings = signal<Settings>(defaults);
  // A host text in the visitor's language: the host's own translation, the
  // site dictionary for the standard texts, or English.
  say = (v: Text | undefined) => (v ? v[this.ui.lang()] || this.ui.t(v.ro || v.en || "", v.en || v.ro || "") : "");
  times = computed(() => this.settings().times);
  constructor() {
    this.load();
  }
  load() {
    fetch("/api/site", { credentials: "same-origin", signal: AbortSignal.timeout(8000) })
      .then((r) => (r.ok ? r.json() : null))
      .then((body: { site?: Settings | null } | null) => {
        if (body?.site?.times && Array.isArray(body.site.hero) && body.site.hero.length) this.apply(body.site);
      })
      .catch(() => {});
  }
  // Settings saved before a field existed keep that field's default.
  apply(saved: Partial<Settings>) {
    const next = { ...defaults, ...saved } as Settings;
    this.settings.set(next);
    this.ui.bookingPath.set(next.booking);
  }
}
