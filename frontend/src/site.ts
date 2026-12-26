import { Injectable, computed, signal } from "@angular/core";
import { rooms, photos } from "./photos";
import { rating, Review } from "./reviews-data";

// Everything the host can change from the admin page. The site starts with
// these defaults and then shows the saved settings from /api/site.
export type Room = (typeof rooms)[number]["file"];
export type Category = "cleanliness" | "comfort" | "facilities" | "value" | "location" | "staff" | "wifi";
export type Settings = {
  times: { checkin: string; checkout: string };
  rating: { score: number | null; count: number | null; categories: { key: Category; score: number }[] };
  reviews: Review[];
  hero: { room: Room; photo: string; focus: string }[];
  gallery: { photo: string; room: Room; ro: string; en: string }[];
  checkinPhoto: string;
  missingPhoto: string;
};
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
  settings = signal<Settings>(defaults);
  times = computed(() => this.settings().times);
  constructor() {
    this.load();
  }
  load() {
    fetch("/api/site", { credentials: "same-origin", signal: AbortSignal.timeout(8000) })
      .then((r) => (r.ok ? r.json() : null))
      .then((body: { site?: Settings | null } | null) => {
        if (body?.site?.times && Array.isArray(body.site.hero) && body.site.hero.length) this.settings.set(body.site);
      })
      .catch(() => {});
  }
}
