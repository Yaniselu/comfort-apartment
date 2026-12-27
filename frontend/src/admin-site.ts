import { Component, ElementRef, computed, inject, input, signal, viewChild } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Ui, Icon, languages } from "./shared";
import { rooms, photos } from "./photos";
import { Lang, Review, Translated } from "./reviews-data";
import { Site, Settings, Category, Item, Text, Place, categoryNames, defaults, photoUrl, roomName, iconChoices, placeCategories, placeImages, placePhoto } from "./site";
import { compareTrip, parseMapLink, roadKm } from "./transport";

export type Upload = { key: string; added: string };
export type Host = {
  perform(action: () => Promise<void>): Promise<void>;
  api<T>(path: string, data?: unknown): Promise<T>;
  signOut(): void;
  stored(site: Settings, uploads: Upload[], home?: string | null): void;
};
type Section = "content" | "reviews" | "photos" | "places" | "settings";
type Where = { kind: "hero" | "gallery" | "checkin" | "missing" | "place"; index?: number };

// Countries offered for a guest, shown by name in the admin's language.
const countries = [
  "RO", "BG", "MD", "RS", "GR", "HU", "UA", "PL", "CZ", "SK", "SI", "HR", "BA", "ME", "MK", "AL",
  "TR", "AT", "DE", "CH", "IT", "FR", "ES", "PT", "BE", "NL", "LU", "GB", "IE", "DK", "SE", "NO",
  "FI", "EE", "LV", "LT", "CY", "MT", "IL", "US", "CA", "AU", "IN", "CN", "JP", "KR", "BR", "AR", "MX",
];
const builtin = photos.map((p) => String(p.id));
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

// Resizes a picture in the browser before it is sent, so uploads stay small.
// Opens a picture in any browser: createImageBitmap where it works, else an
// <img> (older Safari, and HEIC photos, which only Safari can open).
async function open(file: File): Promise<{ image: CanvasImageSource; width: number; height: number; done(): void }> {
  try {
    const b = await createImageBitmap(file, { imageOrientation: "from-image" });
    return { image: b, width: b.width, height: b.height, done: () => b.close() };
  } catch {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.decoding = "async";
    img.src = url;
    try {
      await img.decode();
    } catch {
      URL.revokeObjectURL(url);
      throw "encode";
    }
    return { image: img, width: img.naturalWidth, height: img.naturalHeight, done: () => URL.revokeObjectURL(url) };
  }
}
async function encode(file: File, max: number, quality: number): Promise<string> {
  const pic = await open(file);
  if (!pic.width || !pic.height) throw "encode";
  const scale = Math.min(1, max / Math.max(pic.width, pic.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(pic.width * scale));
  canvas.height = Math.max(1, Math.round(pic.height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw "encode";
  ctx.drawImage(pic.image, 0, 0, canvas.width, canvas.height);
  pic.done();
  const blob = async (type: string) => new Promise<Blob | null>((r) => canvas.toBlob(r, type, quality));
  let out = await blob("image/webp");
  // Older Safari cannot write WebP; JPEG works everywhere.
  if (!out || out.type !== "image/webp") out = await blob("image/jpeg");
  if (!out) throw "encode";
  const url = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject("encode");
    reader.readAsDataURL(out);
  });
  // Free the canvas memory at once: phones have little to spare.
  canvas.width = canvas.height = 0;
  return url.slice(url.indexOf(",") + 1);
}

@Component({
  selector: "ca-admin-site",
  imports: [FormsModule, Icon],
  templateUrl: "./admin-site.html",
})
export class AdminSite {
  ui = inject(Ui);
  t = this.ui.t;
  site = inject(Site);
  host = input.required<Host>();
  section = input.required<Section>();
  saved = input<Settings | null>(null);
  uploads = input<Upload[]>([]);
  user = input("admin");
  home = input<string | null>(null);
  langs = languages;
  rooms = rooms;
  categories = Object.keys(categoryNames) as Category[];
  categoryNames = categoryNames;
  photoUrl = photoUrl;
  roomName = roomName;
  draft: Settings = clone(defaults);
  scores: Partial<Record<Category, number | null>> = {};
  files = signal<Upload[]>([]);
  // Review being edited: its index in the list, or -1 for a new one.
  editing = signal<{ index: number; review: Review } | null>(null);
  textLang = signal<Lang>("ro");
  picking = signal<Where | null>(null);
  uploading = signal(false);
  confirm = signal("");
  picker = viewChild<ElementRef<HTMLDialogElement>>("picker");
  account = { username: "", current: "", next: "", again: "" };
  // Language being edited in the Content section.
  clang = signal<Lang>("ro");
  iconChoices = iconChoices;
  bookingInput = "";
  iconNames: Record<string, [string, string]> = {
    ban: ["Interzis", "Not allowed"], cigarette: ["Fumat", "Smoking"], pet: ["Animale", "Pets"],
    moon: ["Liniște / noapte", "Quiet / night"], clock: ["Ceas", "Clock"], door: ["Ușă / balcon", "Door / balcony"],
    key: ["Cheie", "Key"], parking: ["Parcare", "Parking"], wifi: ["Wi-Fi", "Wi-Fi"], bed: ["Pat", "Bed"],
    tv: ["Televizor", "TV"], fridge: ["Frigider", "Fridge"], coffee: ["Cafea", "Coffee"], bath: ["Baie", "Bathroom"],
    sofa: ["Canapea", "Sofa"], size: ["Suprafață", "Size"], heat: ["Încălzire", "Heating"], shirt: ["Haine / călcat", "Clothes / iron"],
    car: ["Mașină", "Car"], check: ["Bifă", "Tick"], info: ["Informație", "Info"], phone: ["Telefon", "Phone"],
    pin: ["Locație", "Location"], lock: ["Lacăt", "Lock"], star: ["Stea", "Star"], calendar: ["Calendar", "Calendar"],
    food: ["Bucătărie", "Kitchen"], shopping: ["Cumpărături", "Shopping"], images: ["Poze", "Photos"], house: ["Casă", "House"],
    language: ["Limbi", "Languages"], bus: ["Autobuz", "Bus"], train: ["Tren", "Train"], plane: ["Avion", "Plane"],
    sun: ["Soare", "Sun"], map: ["Hartă", "Map"], bell: ["Clopoțel", "Bell"],
    museum: ["Muzeu / clădire", "Museum / building"], park: ["Parc", "Park"], hospital: ["Spital", "Hospital"], pill: ["Farmacie", "Pharmacy"],
  };
  countryList = computed(() => {
    const names = this.names("region");
    return countries.map((c) => ({ code: c, name: names(c) })).sort((a, b) => a.name.localeCompare(b.name));
  });
  photosAll = computed(() => [...builtin, ...this.files().map((f) => f.key)]);
  placePhotosAll = computed(() => [...placeImages, ...this.files().map((f) => f.key), ...builtin]);

  ngOnInit() {
    this.draft = clone({ ...defaults, ...(this.saved() ?? {}) });
    this.scores = Object.fromEntries(this.draft.rating.categories.map((c) => [c.key, c.score]));
    this.files.set(this.uploads());
    this.account.username = this.user();
    this.bookingInput = `https://www.booking.com/hotel/${this.draft.booking}.html`;
    this.homePoint.set(this.home());
  }
  // ── Content ────────────────────────────────────────────
  addItem(list: Item[]) {
    list.push({ icon: "check", text: {} });
  }
  addText(list: Text[]) {
    list.push({});
  }
  // A text needs Romanian or English before it can be saved.
  missing(t: Text) {
    return !(t.ro?.trim() || t.en?.trim());
  }
  contentProblem() {
    const d = this.draft;
    if (this.missing(d.about)) return this.t("Descrierea apartamentului trebuie să aibă text în română sau engleză.", "The apartment description needs Romanian or English text.");
    for (const list of [d.rules.map((r) => r.text), d.facilities.map((f) => f.text), d.checklist])
      if (list.some((t) => this.missing(t))) return this.t("Fiecare rând trebuie să aibă text în română sau engleză (sau șterge rândul gol).", "Every row needs Romanian or English text (or remove the empty row).");
    if (!this.bookingPath()) return this.t("Linkul Booking.com nu e valid. Copiază adresa paginii apartamentului de pe Booking.com.", "The Booking.com link is not valid. Copy your listing's address from Booking.com.");
    return "";
  }
  // Accepts any address of the listing and keeps only the hotel part.
  bookingPath() {
    const m = this.bookingInput.trim().match(/^https:\/\/(?:www\.)?booking\.com\/hotel\/([a-z]{2})\/([a-z0-9][a-z0-9-]{2,99}?)(?:\.[a-z]{2}(?:-[a-z]{2})?)?\.html(?:[?#].*)?$/i);
    return m ? `${m[1].toLowerCase()}/${m[2].toLowerCase()}` : "";
  }
  saveContent() {
    if (this.contentProblem()) return;
    const clean = (t: Text) => {
      for (const k of Object.keys(t) as Lang[]) if (!t[k]?.trim()) delete t[k];
      return t;
    };
    const d = this.draft;
    clean(d.about);
    d.rules.forEach((r) => clean(r.text));
    d.facilities.forEach((f) => clean(f.text));
    d.checklist.forEach(clean);
    d.booking = this.bookingPath();
    this.save(this.t("Conținutul a fost salvat", "Content saved"));
  }
  names(type: "region" | "language") {
    try {
      const d = new Intl.DisplayNames([this.ui.lang() === "sr" ? "sr-Latn" : this.ui.lang()], { type });
      return (c: string) => d.of(c) ?? c;
    } catch {
      return (c: string) => c;
    }
  }
  language(code: string) {
    return this.names("language")(code);
  }
  country(code: string) {
    return this.names("region")(code);
  }

  // ── Saving ─────────────────────────────────────────────
  payload(): Settings {
    const d = clone(this.draft);
    d.rating.categories = this.categories
      .filter((k) => typeof this.scores[k] === "number" && this.scores[k]! >= 1)
      .map((k) => ({ key: k, score: this.scores[k] as number }));
    if (!(typeof d.rating.score === "number" && d.rating.score >= 1)) d.rating.score = null;
    if (!(typeof d.rating.count === "number" && d.rating.count >= 0)) d.rating.count = null;
    return d;
  }
  save(done: string) {
    this.host().perform(async () => {
      const r = await this.host().api<{ site: Settings; uploads: Upload[] }>("site", this.payload());
      this.draft = clone(r.site);
      this.files.set(r.uploads);
      // The public pages update straight away in this browser.
      this.site.apply(r.site);
      this.host().stored(r.site, r.uploads);
      this.ui.notify(done);
    });
  }

  // ── Reviews ────────────────────────────────────────────
  newReview() {
    const today = new Date().toISOString().slice(0, 10);
    this.textLang.set("ro");
    this.editing.set({
      index: -1,
      review: { name: "", country: "RO", original: "ro", reviewed: today, stay: today.slice(0, 7), nights: 1, score: 10, title: {}, good: {}, bad: {} },
    });
  }
  editReview(i: number) {
    const review = clone(this.draft.reviews[i]);
    review.title ??= {};
    review.good ??= {};
    review.bad ??= {};
    this.textLang.set(review.original);
    this.editing.set({ index: i, review });
  }
  filled(r: Review, code: Lang) {
    return !!(r.title?.[code] || r.good?.[code] || r.bad?.[code]);
  }
  reviewProblem(r: Review) {
    if (!r.name.trim()) return this.t("Scrie numele oaspetelui.", "Enter the guest's name.");
    if (!this.filled(r, r.original))
      return this.t("Scrie textul recenziei în limba originală.", "Enter the review text in its original language.");
    if (!(r.score >= 1 && r.score <= 10)) return this.t("Nota trebuie să fie între 1 și 10.", "The score must be between 1 and 10.");
    if (!(Number.isInteger(r.nights) && r.nights >= 1)) return this.t("Verifică numărul de nopți.", "Check the number of nights.");
    if (!/^\d{4}-\d\d$/.test(r.stay) || !/^\d{4}-\d\d-\d\d$/.test(r.reviewed)) return this.t("Verifică datele.", "Check the dates.");
    return "";
  }
  keepReview() {
    const e = this.editing();
    if (!e || this.reviewProblem(e.review)) return;
    const r = e.review;
    for (const k of ["title", "good", "bad"] as const) {
      const v = r[k] as Translated;
      for (const code of Object.keys(v) as Lang[]) if (!v[code]?.trim()) delete v[code];
      if (!Object.keys(v).length) delete r[k];
    }
    if (e.index < 0) this.draft.reviews.unshift(r);
    else this.draft.reviews[e.index] = r;
    this.editing.set(null);
    this.save(this.t("Recenzie salvată", "Review saved"));
  }
  removeReview(i: number) {
    this.draft.reviews.splice(i, 1);
    this.confirm.set("");
    this.save(this.t("Recenzie ștearsă", "Review deleted"));
  }
  move<T>(list: T[], i: number, d: number) {
    const j = i + d;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
  }

  // ── Photos ─────────────────────────────────────────────
  pick(where: Where) {
    this.picking.set(where);
    this.picker()?.nativeElement.showModal();
  }
  chosen(photo: string) {
    const w = this.picking();
    if (!w) return;
    if (w.kind === "hero") {
      if (w.index === undefined) this.draft.hero.push({ room: "living", photo, focus: "50% 50%" });
      else this.draft.hero[w.index].photo = photo;
    } else if (w.kind === "gallery") {
      if (w.index === undefined) this.draft.gallery.push({ photo, room: "living", ro: "", en: "" });
      else this.draft.gallery[w.index].photo = photo;
    } else if (w.kind === "place") {
      const e = this.place();
      if (e) e.place.photo = photo;
    } else if (w.kind === "checkin") this.draft.checkinPhoto = photo;
    else this.draft.missingPhoto = photo;
    this.picker()?.nativeElement.close();
  }
  // Clicking the picture sets the part that stays visible when it is cropped.
  focus(e: MouseEvent, i: number) {
    const el = e.currentTarget as HTMLElement;
    const r = el.getBoundingClientRect();
    const x = Math.round(Math.min(100, Math.max(0, ((e.clientX - r.left) / r.width) * 100)));
    const y = Math.round(Math.min(100, Math.max(0, ((e.clientY - r.top) / r.height) * 100)));
    this.draft.hero[i].focus = `${x}% ${y}%`;
  }
  used(photo: string) {
    const d = this.draft;
    return d.hero.some((h) => h.photo === photo) || d.gallery.some((g) => g.photo === photo) || d.places.some((p) => p.photo === photo) || d.checkinPhoto === photo || d.missingPhoto === photo;
  }
  async upload(e: Event) {
    const input = e.target as HTMLInputElement;
    const list = Array.from(input.files ?? []).slice(0, 10);
    input.value = "";
    if (!list.length) return;
    this.uploading.set(true);
    await this.host().perform(async () => {
      for (const file of list) {
        // Some phones send photos with no type; the browser decides if it can open them.
        if ((file.type && !file.type.startsWith("image/")) || file.size > 40_000_000) throw 415;
        const photo = await encode(file, 1920, 0.82);
        const thumb = await encode(file, 480, 0.72);
        const r = await this.host().api<{ key: string; uploads: Upload[] }>("upload", { photo, thumb });
        this.files.set(r.uploads);
        this.host().stored(this.saved() ?? this.payload(), r.uploads);
      }
      this.ui.notify(this.t("Poze încărcate", "Photos uploaded"));
    });
    this.uploading.set(false);
  }
  removeUpload(key: string) {
    this.host().perform(async () => {
      const r = await this.host().api<{ uploads: Upload[] }>("photo-remove", { key });
      this.files.set(r.uploads);
      this.host().stored(this.saved() ?? this.payload(), r.uploads);
      this.confirm.set("");
      this.ui.notify(this.t("Poză ștearsă", "Photo deleted"));
    });
  }

  // ── Places ─────────────────────────────────────────────
  placeCats = placeCategories.slice(1);
  placePhoto = placePhoto;
  homePoint = signal<string | null>(null);
  homeInput = "";
  plang = signal<Lang>("ro");
  place = signal<{ index: number; place: Place } | null>(null);
  where = "";
  finding = signal(false);
  mapUrl(point: string) {
    return `https://www.google.com/maps/search/?api=1&query=${point}`;
  }
  trip(km: number) {
    return compareTrip(km, 2);
  }
  // With the apartment's pin and the place's pin, the distance is automatic.
  placeKm(p: Place) {
    const home = this.homePoint();
    return home && p.point ? roadKm(home, p.point) : typeof p.km === "number" && p.km > 0 ? p.km : null;
  }
  newPlace() {
    this.plang.set("ro");
    this.where = "";
    this.place.set({ index: -1, place: { name: {}, note: {}, cat: 1, icon: "pin", photo: "centre", query: "", km: null } });
  }
  editPlace(i: number) {
    const place = clone(this.draft.places[i]);
    place.note ??= {};
    this.plang.set("ro");
    this.where = place.point ?? "";
    this.place.set({ index: i, place });
  }
  // A link or coordinates → the pin; short links are opened by the server.
  private async findPoint(value: string) {
    let found = parseMapLink(value);
    if (!found.point && /^https:\/\/(maps\.app\.goo\.gl|goo\.gl|g\.co)\//i.test(value.trim())) {
      const r = await this.host().api<{ url: string }>("resolve", { url: value.trim() });
      found = parseMapLink(r.url);
    }
    return found;
  }
  private findError(e: unknown) {
    this.ui.notify(
      e === 401
        ? this.t("Sesiunea a expirat. Intră din nou.", "Your session expired. Sign in again.")
        : this.t("Nu am găsit locul din link. Deschide locul în Google Maps, apasă Distribuie → Copiază linkul și lipește-l aici, sau scrie coordonatele (ex. 44.31539, 23.79927).", "Could not find the place in this link. Open the place in Google Maps, tap Share → Copy link and paste it here, or enter coordinates (e.g. 44.31539, 23.79927)."),
    );
  }
  async locate(p: Place) {
    if (!this.where.trim() || this.finding()) return;
    this.finding.set(true);
    try {
      const found = await this.findPoint(this.where);
      if (!found.point) throw 0;
      p.point = found.point;
      if (found.name && !p.name.ro && !p.name.en) p.name.ro = found.name;
      if (!p.query.trim()) p.query = found.name || p.name.ro || p.name.en || "";
      this.ui.notify(this.t("Locul a fost găsit pe hartă", "Place found on the map"));
    } catch (e) {
      this.findError(e);
    }
    this.finding.set(false);
  }
  placeProblem(p: Place) {
    if (this.missing(p.name)) return this.t("Scrie numele locului în română sau engleză.", "Enter the place name in Romanian or English.");
    if (!p.query.trim()) return this.t("Scrie adresa pentru navigare.", "Enter the address for navigation.");
    if (p.km !== null && p.km !== undefined && (p.km as unknown) !== "" && !(this.homePoint() && p.point) && !(p.km >= 1 && p.km <= 500))
      return this.t("Distanța trebuie să fie între 1 și 500 km (sau lasă câmpul gol).", "The distance must be 1–500 km (or leave it empty).");
    return "";
  }
  keepPlace() {
    const e = this.place();
    if (!e || this.placeProblem(e.place)) return;
    const p = e.place;
    for (const t of [p.name, p.note]) for (const k of Object.keys(t) as Lang[]) if (!t[k]?.trim()) delete t[k];
    p.query = p.query.trim();
    p.km = this.placeKm(p);
    if (!p.point) delete p.point;
    if (!p.illustrative) delete p.illustrative;
    if (e.index < 0) this.draft.places.push(p);
    else this.draft.places[e.index] = p;
    this.place.set(null);
    this.save(this.t("Loc salvat", "Place saved"));
  }
  removePlace(i: number) {
    this.draft.places.splice(i, 1);
    this.confirm.set("");
    this.save(this.t("Loc șters", "Place deleted"));
  }
  setHome() {
    if (this.finding()) return;
    this.finding.set(true);
    this.findPoint(this.homeInput)
      .then((found) => {
        if (!found.point) throw 0;
        return this.storeHome(found.point);
      })
      .catch((e) => this.findError(e))
      .finally(() => this.finding.set(false));
  }
  clearHome() {
    void this.storeHome(null);
  }
  private storeHome(point: string | null) {
    return this.host().perform(async () => {
      const r = await this.host().api<{ home: string | null; site: Settings | null; uploads: Upload[] }>("home", { point });
      this.homePoint.set(r.home);
      this.homeInput = "";
      if (r.site?.places) {
        this.draft.places = clone(r.site.places);
        this.site.apply(r.site);
      }
      this.host().stored(r.site ?? this.payload(), r.uploads, r.home);
      this.ui.notify(
        point
          ? this.t("Locația apartamentului a fost salvată. Distanțele s-au recalculat.", "Apartment location saved. Distances were worked out again.")
          : this.t("Locația apartamentului a fost ștearsă.", "Apartment location removed."),
      );
    });
  }

  // ── Backup ─────────────────────────────────────────────
  restoreFile = signal<{ name: string; backup: unknown; stays: number; created: string } | null>(null);
  exportBackup() {
    this.host().perform(async () => {
      const backup = await this.host().api<unknown>("export");
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `comfort-apartment-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.append(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10000);
      this.ui.notify(this.t("Copia a fost descărcată", "Backup downloaded"));
    });
  }
  async chooseBackup(e: Event) {
    const input = e.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = "";
    this.restoreFile.set(null);
    if (!file) return;
    try {
      if (file.size > 1_400_000) throw 0;
      const backup = JSON.parse(await file.text());
      if (backup?.format !== "comfort-apartment-backup" || !Array.isArray(backup.stays)) throw 0;
      this.restoreFile.set({ name: file.name, backup, stays: backup.stays.length, created: String(backup.created || "") });
    } catch {
      this.ui.notify(this.t("Fișierul nu este o copie de siguranță a site-ului.", "This file is not a backup of the site."));
    }
  }
  restore() {
    const chosen = this.restoreFile();
    if (!chosen) return;
    this.host().perform(async () => {
      await this.host().api("import", { backup: chosen.backup });
      this.restoreFile.set(null);
      this.ui.notify(this.t("Copia a fost restaurată. Se reîncarcă…", "Backup restored. Reloading…"));
      setTimeout(() => location.reload(), 900);
    });
  }
  // ── Account ────────────────────────────────────────────
  accountProblem() {
    const a = this.account;
    if (!/^[a-z0-9._-]{3,32}$/i.test(a.username.trim()))
      return this.t("Utilizatorul are 3–32 caractere: litere, cifre, . _ -", "Username: 3–32 letters, digits, . _ -");
    if (a.next.length < 10) return this.t("Parola nouă trebuie să aibă cel puțin 10 caractere.", "The new password needs at least 10 characters.");
    if (a.next !== a.next.trim()) return this.t("Parola nu poate începe sau termina cu spațiu.", "The password cannot start or end with a space.");
    if (a.next !== a.again) return this.t("Parolele noi nu coincid.", "The new passwords do not match.");
    if (!a.current) return this.t("Scrie parola actuală.", "Enter your current password.");
    return "";
  }
  changeAccount() {
    if (this.accountProblem()) return;
    const a = this.account;
    this.host().perform(async () => {
      await this.host().api("account", { username: a.username.trim(), current: a.current, next: a.next });
      this.account = { username: "", current: "", next: "", again: "" };
      this.ui.notify(this.t("Datele de autentificare au fost schimbate. Intră din nou.", "Login details changed. Sign in again."));
      this.host().signOut();
    });
  }
}
