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
};
// Icons offered in the admin page (the server accepts the same list).
export const iconChoices: IconName[] = [
  "ban", "cigarette", "pet", "moon", "clock", "door", "key", "parking", "wifi", "bed", "tv",
  "fridge", "coffee", "bath", "sofa", "size", "heat", "shirt", "car", "check", "info", "phone",
  "pin", "lock", "star", "calendar", "food", "shopping", "images", "house", "language", "bus",
  "train", "plane", "sun", "map", "bell",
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
