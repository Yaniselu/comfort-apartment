import { Component, ElementRef, computed, inject, input, signal, viewChild } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Ui, Icon, languages } from "./shared";
import { rooms, photos } from "./photos";
import { Lang, Review, Translated } from "./reviews-data";
import { Site, Settings, Category, Item, Text, categoryNames, defaults, photoUrl, roomName, iconChoices } from "./site";

export type Upload = { key: string; added: string };
export type Host = {
  perform(action: () => Promise<void>): Promise<void>;
  api<T>(path: string, data?: unknown): Promise<T>;
  signOut(): void;
  stored(site: Settings, uploads: Upload[]): void;
};
type Section = "content" | "reviews" | "photos" | "settings";
type Where = { kind: "hero" | "gallery" | "checkin" | "missing"; index?: number };

// Countries offered for a guest, shown by name in the admin's language.
const countries = [
  "RO", "BG", "MD", "RS", "GR", "HU", "UA", "PL", "CZ", "SK", "SI", "HR", "BA", "ME", "MK", "AL",
  "TR", "AT", "DE", "CH", "IT", "FR", "ES", "PT", "BE", "NL", "LU", "GB", "IE", "DK", "SE", "NO",
  "FI", "EE", "LV", "LT", "CY", "MT", "IL", "US", "CA", "AU", "IN", "CN", "JP", "KR", "BR", "AR", "MX",
];
const builtin = photos.map((p) => String(p.id));
const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v));

// Resizes a picture in the browser before it is sent, so uploads stay small.
async function encode(file: File, max: number, quality: number): Promise<string> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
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
  private site = inject(Site);
  host = input.required<Host>();
  section = input.required<Section>();
  saved = input<Settings | null>(null);
  uploads = input<Upload[]>([]);
  user = input("admin");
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
  };
  countryList = computed(() => {
    const names = this.names("region");
    return countries.map((c) => ({ code: c, name: names(c) })).sort((a, b) => a.name.localeCompare(b.name));
  });
  photosAll = computed(() => [...builtin, ...this.files().map((f) => f.key)]);

  ngOnInit() {
    this.draft = clone({ ...defaults, ...(this.saved() ?? {}) });
    this.scores = Object.fromEntries(this.draft.rating.categories.map((c) => [c.key, c.score]));
    this.files.set(this.uploads());
    this.account.username = this.user();
    this.bookingInput = `https://www.booking.com/hotel/${this.draft.booking}.html`;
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
    return d.hero.some((h) => h.photo === photo) || d.gallery.some((g) => g.photo === photo) || d.checkinPhoto === photo || d.missingPhoto === photo;
  }
  async upload(e: Event) {
    const input = e.target as HTMLInputElement;
    const list = Array.from(input.files ?? []).slice(0, 10);
    input.value = "";
    if (!list.length) return;
    this.uploading.set(true);
    await this.host().perform(async () => {
      for (const file of list) {
        if (!file.type.startsWith("image/") || file.size > 40_000_000) throw 415;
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
