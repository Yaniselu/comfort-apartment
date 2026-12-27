import { Rules } from "./rules";
import {
  Component,
  inject,
  signal,
  computed,
  OnDestroy,
  HostListener,
  ViewChild,
  ElementRef,
  ViewEncapsulation,
} from "@angular/core";
import { guestMessage, MessageLang } from "./guest-message";
import { FormsModule } from "@angular/forms";
import { Ui, Icon, MapLinks, languages, IconName } from "./shared";
import { Site, Settings, photoUrl } from "./site";
import { AdminSite, Host, Upload } from "./admin-site";

const fields = [
  ["address", "Adresa pentru navigație", "Address for navigation", "pin"],
  [
    "apartment",
    "Bloc, scară, etaj și apartament",
    "Building, entrance, floor and flat",
    "house",
  ],
  ["door", "Cod de acces în bloc", "Building entry code", "key"],
  ["entry", "Acces și preluarea cheilor", "Entry and key collection", "door"],
  ["parking", "Unde parchezi", "Parking", "parking"],
  ["ssid", "Rețeaua Wi-Fi", "Wi-Fi network", "wifi"],
  ["wifi", "Parola Wi-Fi", "Wi-Fi password", "lock"],
  ["quiet", "Ore de liniște", "Quiet hours", "moon"],
  ["heat", "Cum folosești termostatul", "How to use the thermostat", "heat"],
  ["checkout", "Instrucțiuni de plecare", "Check-out instructions", "clock"],
  ["contact", "Contact gazdă", "Host contact", "phone"],
  ["notes", "Alte informații", "Other information", "info"],
] as const;
type Guide = Record<(typeof fields)[number][0], string>;
// Fixed details may hold one text per site language.
type Text = string | Partial<Record<string, string>>;
type Shown = Record<(typeof fields)[number][0], Text>;
type Stay = {
  id: string;
  start: string;
  end: string;
  label?: string;
  blocked?: boolean;
  code?: string;
};
type Guest = { guide: Shown; expires: string; remainingSeconds: number };
type Dashboard = {
  guide: Shown | null;
  stays: Stay[];
  fixed?: boolean;
  custom?: boolean;
  user?: string;
  site?: Settings | null;
  uploads?: Upload[];
  home?: string | null;
};
type Tab = "codes" | "guide" | "content" | "places" | "reviews" | "photos" | "settings";
// Each apartment field holds one text per site language while editing.
type Editing = Record<(typeof fields)[number][0], Partial<Record<string, string>>>;
// datetime-local value in the browser's time zone (the host is in Romania).
function local(d: Date) {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
function at(day: Date, time: number | string) {
  const d = new Date(day);
  const [h, m] = typeof time === "number" ? [time, 0] : time.split(":").map(Number);
  d.setHours(h, m || 0, 0, 0);
  return d;
}
type Issued = { stay: Stay; code: string };

function fmt(time: string, lang = "ro") {
  return new Date(time).toLocaleString(
    lang === "en" ? "en-GB" : lang === "sr" ? "sr-Latn" : lang,
    {
      timeZone: "Europe/Bucharest",
      dateStyle: "medium",
      timeStyle: "short",
    },
  );
}
async function post<T>(
  path: string,
  body: unknown,
  token?: string,
): Promise<T> {
  const res = await fetch("/api/" + path, {
    method: "POST",
    credentials: "same-origin",
    cache: "no-store",
    redirect: "error",
    headers: {
      "Content-Type": "application/json",
      "X-Comfort": "1",
      ...(token ? { Authorization: "Bearer " + token } : {}),
    },
    body: JSON.stringify(body),
    // Photos can take a while on a slow phone connection.
    signal: AbortSignal.timeout(path === "admin/upload" || path === "admin/import" ? 90000 : 15000),
  }).catch((e: unknown) => {
    throw e instanceof DOMException && e.name === "TimeoutError" ? "timeout" : e;
  });
  if (!res.ok) {
    // A 503 may name a server configuration problem the admin can fix.
    const reason = await res
      .json()
      .then((b: { reason?: string }) => b?.reason)
      .catch(() => undefined);
    throw reason || res.status;
  }
  return path === "admin/logout" ? (undefined as T) : ((await res.json()) as T);
}

@Component({
  imports: [Icon, FormsModule, MapLinks, Rules],
  templateUrl: "./check-in.html",
  styleUrl: "./check-in.css",
  encapsulation: ViewEncapsulation.None,
})
export class CheckIn implements OnDestroy {
  ui = inject(Ui);
  t = this.ui.t;
  fields = fields;
  booking = inject(Ui).booking;
  private site = inject(Site);
  photo = computed(() => photoUrl(this.site.settings().checkinPhoto));
  say = this.site.say;
  checklist = computed(() => this.site.settings().checklist);
  // Ticked items of the check-out list, kept only while the guide is open.
  done = signal(new Set<number>());
  allDone = computed(() => this.checklist().length > 0 && this.done().size >= this.checklist().length);
  tick(i: number) {
    const next = new Set(this.done());
    if (!next.delete(i)) next.add(i);
    this.done.set(next);
  }
  encode = encodeURIComponent;
  leaveMessage() {
    return this.t(
      "Bună! Am plecat din Comfort Apartment și am bifat lista de plecare. Mulțumesc pentru sejur!",
      "Hi! I have left Comfort Apartment and ticked off the check-out list. Thank you for the stay!",
    );
  }
  fmt = fmt;
  input = "";
  show = signal(false);
  guest = signal<Guest | null>(null);
  busy = signal(false);
  error = signal("");
  // A Romanian phone number in the text becomes Call and WhatsApp buttons.
  phone(text: string) {
    const m = text?.match(/(\+?40|0)[\s.-]?7\d{2}[\s.-]?\d{3}[\s.-]?\d{3}/);
    if (!m) return "";
    const digits = m[0].replace(/\D/g, "");
    return "+40" + digits.replace(/^(40|0)/, "");
  }
  now = signal(Date.now());
  private clock = 0;
  pick(v: Text | undefined): string {
    if (!v) return "";
    if (typeof v === "string") return v;
    return v[this.ui.lang()] || v["en"] || v["ro"] || "";
  }
  left(g: Guest) {
    const ms = Math.max(0, Date.parse(g.expires) - this.now());
    const d = Math.floor(ms / 86400000),
      h = Math.floor((ms % 86400000) / 3600000),
      m = Math.floor((ms % 3600000) / 60000);
    return d ? `${d}d ${h}h` : h ? `${h}h ${m}m` : `${m}m`;
  }
  share(g: Guest) {
    const total = Date.parse(g.expires) - this.started;
    const ms = Date.parse(g.expires) - this.now();
    return Math.max(0.04, Math.min(1, total > 0 ? ms / total : 0));
  }
  pharmacies(g: Guest) {
    return this.pick(g.guide.address);
  }
  goTo(id: string) {
    document
      .getElementById(id)
      ?.scrollIntoView({ behavior: "smooth", block: "center" });
  }
  private started = Date.now();
  private secret = "";
  private expires = 0;
  private timer = 0;
  private generation = 0;
  private timeout = 0;
  async unlock(refresh = false) {
    if (this.busy()) return;
    const id = this.generation;
    this.busy.set(true);
    this.error.set("");
    const code = refresh ? this.secret : this.input.trim();
    const started = Date.now();
    try {
      const guest = await post<Guest>("unlock", { code });
      if (id !== this.generation) return;
      this.input = "";
      this.secret = code;
      if (!refresh) this.expires = started + 900000;
      const until = Math.min(
        this.expires,
        started + guest.remainingSeconds * 1000,
      );
      if (Date.now() >= until) {
        this.lock();
        return;
      }
      if (!refresh) {
        this.started = Date.now();
        clearInterval(this.clock);
        this.clock = window.setInterval(() => this.now.set(Date.now()), 30000);
      }
      this.now.set(Date.now());
      this.guest.set(guest);
      clearTimeout(this.timeout);
      clearTimeout(this.timer);
      this.timeout = window.setTimeout(() => this.lock(), until - Date.now());
      this.timer = window.setTimeout(() => this.unlock(true), 60000);
    } catch (e) {
      if (id !== this.generation) return;
      this.lock();
      this.error.set(
        e === 429
          ? this.t(
              "Prea multe încercări. Încearcă din nou peste un minut.",
              "Too many attempts. Try again in a minute.",
            )
          : e === 401 || e === 400
            ? this.t(
                "Cod invalid sau în afara perioadei de acces. Verifică mesajul gazdei.",
                "Invalid code or outside your access period. Check your host’s message.",
              )
            : this.t(
                "Nu am putut verifica accesul. Încearcă din nou.",
                "Could not verify access. Try again.",
              ),
      );
    } finally {
      if (id === this.generation) this.busy.set(false);
    }
  }
  @HostListener("window:pagehide")
  lock() {
    this.generation++;
    this.guest.set(null);
    this.done.set(new Set());
    this.secret = "";
    this.input = "";
    this.show.set(false);
    this.busy.set(false);
    clearInterval(this.clock);
    clearTimeout(this.timeout);
    clearTimeout(this.timer);
  }
  @HostListener("document:visibilitychange")
  visible() {
    if (!document.hidden && Date.now() >= this.expires && this.guest())
      this.lock();
  }
  ngOnDestroy() {
    this.lock();
  }
}

@Component({
  imports: [Icon, FormsModule, AdminSite],
  templateUrl: "./admin.html",
  // Admin-only styles load with this page, not with the public site.
  styleUrl: "./admin.css",
  encapsulation: ViewEncapsulation.None,
})
export class Admin implements OnDestroy {
  ui = inject(Ui);
  t = this.ui.t;
  fmt = fmt;
  fields = fields;
  user = "admin";
  password = "";
  private token = "";
  private timer = 0;
  private generation = 0;
  busy = signal(false);
  message = signal("");
  state = signal<Dashboard | null>(null);
  edit = signal(false);
  guide = {} as Editing;
  glang = signal("ro");
  tab = signal<Tab>("codes");
  sections: { id: Tab; icon: IconName; ro: string; en: string }[] = [
    { id: "codes", icon: "key", ro: "Coduri", en: "Codes" },
    { id: "guide", icon: "house", ro: "Apartament", en: "Apartment" },
    { id: "content", icon: "info", ro: "Conținut", en: "Content" },
    { id: "places", icon: "map", ro: "Locuri", en: "Places" },
    { id: "reviews", icon: "star", ro: "Recenzii", en: "Reviews" },
    { id: "photos", icon: "images", ro: "Poze", en: "Photos" },
    { id: "settings", icon: "clock", ro: "Setări", en: "Settings" },
  ];
  host: Host = {
    perform: (action) => this.perform(action),
    api: (path, data) => this.api(path, data),
    signOut: () => this.clear(),
    stored: (site, uploads, home) =>
      this.state.update((s) => s && { ...s, site, uploads, ...(home === undefined ? {} : { home }) }),
  };
  go(tab: Tab) {
    this.tab.set(tab);
    this.message.set("");
    this.confirm.set("");
    if (tab !== "guide") this.edit.set(false);
  }
  resetGuide() {
    const id = this.generation;
    this.perform(async () => {
      const dashboard = await this.api<Dashboard>("guide-reset");
      if (id !== this.generation) return;
      this.state.set(dashboard);
      this.confirm.set("");
      this.ui.notify(this.t("Datele din server au fost restaurate", "Server details restored"));
    });
  }
  issued = signal<Issued | null>(null);
  site = inject(Site);
  start = local(at(new Date(), this.site.times().checkin));
  end = local(at(new Date(Date.now() + 86400000), this.site.times().checkout));
  label = "";
  confirm = signal("");
  nightsOptions = [1, 2, 3, 5, 7];
  nights() {
    const a = new Date(this.start),
      b = new Date(this.end);
    return Math.round(
      (at(b, 0).getTime() - at(a, 0).getTime()) / 86400000,
    );
  }
  setNights(n: number) {
    const a = new Date(this.start || local(at(new Date(), this.site.times().checkin)));
    this.end = local(at(new Date(a.getTime() + n * 86400000), this.site.times().checkout));
  }
  status(s: Stay) {
    if (s.blocked) return "blocked";
    // Same rule as the server: a code opens at 00:00 on the arrival day.
    return at(new Date(s.start), 0).getTime() > Date.now() ? "scheduled" : "active";
  }
  // Guest message: the host picks the guest's language, adjusts the name and
  // optionally the guest's phone, then sends it on WhatsApp or copies it.
  @ViewChild("sheet") sheet?: ElementRef<HTMLDialogElement>;
  langs = languages;
  share = signal<Stay | null>(null);
  shareLang = signal<MessageLang | "">("");
  shareText = signal("");
  shareName = "";
  sharePhone = "";
  openShare(s: Stay) {
    this.share.set(s);
    this.shareLang.set("");
    this.shareText.set("");
    this.shareName = (s.label ?? "").split(/[·|,(]| - /)[0].trim();
    this.sharePhone = "";
    this.sheet?.nativeElement.showModal();
  }
  closeShare() {
    this.sheet?.nativeElement.close();
  }
  pickLang(code: MessageLang) {
    this.shareLang.set(code);
    this.compose();
  }
  compose() {
    const s = this.share();
    const lang = this.shareLang();
    if (!s?.code || !lang) return;
    this.shareText.set(
      guestMessage(
        lang,
        { code: s.code, start: s.start, end: s.end },
        this.shareName.trim(),
        this.hostPhone(),
        location.origin + "/check-in",
      ),
    );
  }
  hostPhone() {
    const c = this.state()?.guide?.contact;
    const text = typeof c === "string" ? c : (c?.["ro"] ?? c?.["en"] ?? "");
    return text.match(/\+?\d[\d\s().-]{7,}\d/)?.[0].trim() ?? "";
  }
  whatsapp() {
    let digits = this.sharePhone.replace(/\D/g, "");
    if (digits.startsWith("00")) digits = digits.slice(2);
    else if (/^0\d{9}$/.test(digits)) digits = "40" + digits.slice(1);
    return (
      "https://wa.me/" +
      digits +
      "?text=" +
      encodeURIComponent(this.shareText())
    );
  }
  block(stay: Stay, blocked: boolean) {
    const id = this.generation;
    this.perform(async () => {
      const dashboard = await this.api<Dashboard>("block", {
        id: stay.id,
        blocked,
      });
      if (id !== this.generation) return;
      this.state.set(dashboard);
      this.ui.notify(
        blocked
          ? this.t("Cod blocat", "Code blocked")
          : this.t("Cod activat", "Code activated"),
      );
    });
  }
  async perform(action: () => Promise<void>) {
    if (this.busy()) return;
    this.busy.set(true);
    this.message.set("");
    try {
      await action();
    } catch (e) {
      if (e === 401) this.clear();
      this.message.set(
        e === 429
          ? this.t(
              "Prea multe încercări. Așteaptă un minut.",
              "Too many attempts. Try again in a minute.",
            )
          : e === 401
            ? this.t(
                "Autentificare invalidă sau sesiune expirată.",
                "Invalid login or expired session.",
              )
            : e === 400
              ? this.t(
                  "Verifică datele și intervalul ales. Ora de final trebuie să fie în viitor.",
                  "Check your dates. The end time must be in the future.",
                )
              : e === 409
                ? this.t(
                    "Completează ghidul și verifică numărul de coduri active.",
                    "Complete the guide and check the number of active codes.",
                  )
                : e === "admin-password"
                  ? this.t(
                      "Serverul nu are ADMIN_PASSWORD valid. În Vercel parola trebuie să aibă 7–128 caractere; după modificare fă Redeploy.",
                      "The server has no valid ADMIN_PASSWORD. In Vercel it must be 7–128 characters; redeploy after changing it.",
                    )
                  : e === "app-key"
                    ? this.t(
                        "APP_KEY lipsește sau nu are 32 de octeți. Generează-l cu „openssl rand -base64 32”, salvează-l în Vercel și fă Redeploy.",
                        "APP_KEY is missing or not 32 bytes. Generate it with “openssl rand -base64 32”, save it in Vercel and redeploy.",
                      )
                    : e === "app-key-mismatch"
                      ? this.t(
                          "Datele salvate au fost criptate cu alt APP_KEY. Pune înapoi cheia veche sau șterge fișierul comfort/guide-v1.enc din Vercel Blob.",
                          "Stored data was encrypted with another APP_KEY. Restore the old key or delete comfort/guide-v1.enc from Vercel Blob.",
                        )
                      : e === "photo-used"
                        ? this.t(
                            "Poza apare încă pe site. Înlocuiește-o mai întâi acolo unde e folosită, apoi o poți șterge.",
                            "This photo is still shown on the site. Replace it where it is used first, then delete it.",
                          )
                      : e === "photo-limit"
                        ? this.t(
                            "Ai atins limita de 80 de poze încărcate. Șterge câteva pe care nu le mai folosești.",
                            "You reached the limit of 80 uploaded photos. Delete some you no longer use.",
                          )
                      : e === "busy"
                        ? this.t(
                            "Altă salvare era în curs. Așteaptă o clipă și încearcă din nou.",
                            "Another save was in progress. Wait a moment and try again.",
                          )
                      : e === 413 || e === 415 || e === "encode"
                        ? this.t(
                            "Poza nu a putut fi citită. Folosește o poză JPG, PNG sau WebP (pe iPhone: Setări → Cameră → Formate → Cel mai compatibil).",
                            "The photo could not be read. Use a JPG, PNG or WebP photo (on iPhone: Settings → Camera → Formats → Most Compatible).",
                          )
                      : e === "timeout"
                        ? this.t(
                            "Conexiunea e prea lentă. Încearcă din nou sau încarcă mai puține poze odată.",
                            "The connection is too slow. Try again or upload fewer photos at once.",
                          )
                      : e === "backup-site"
                        ? this.t(
                            "Copia folosește poze care nu mai există pe server. Încarcă-le din nou sau alege altă copie.",
                            "The backup uses photos that are no longer on the server. Upload them again or choose another backup.",
                          )
                      : e === "storage"
                        ? this.t(
                            "Nu pot accesa Vercel Blob. Verifică dacă spațiul Blob privat este conectat la proiect pentru Production.",
                            "Cannot reach Vercel Blob. Check that a private Blob store is connected to the project for Production.",
                          )
                        : this.t(
                    "Nu am putut finaliza operațiunea. Verifică serverul și încearcă din nou.",
                    "Operation failed. Check the server and try again.",
                  ),
      );
    } finally {
      this.busy.set(false);
    }
  }
  async login() {
    const id = this.generation;
    const data = { username: this.user, password: this.password };
    this.password = "";
    await this.perform(async () => {
      const r = await post<{ token: string }>("login", data);
      if (id !== this.generation) return;
      this.token = r.token;
      this.timer = window.setTimeout(() => this.clear(), 900000);
      const state = await this.api<Dashboard>("dashboard");
      if (id !== this.generation) return;
      this.state.set(state);
      this.tab.set(state.guide ? "codes" : "guide");
      this.beginEdit();
      this.edit.set(!state.guide);
    });
  }
  api<T>(path: string, data: unknown = {}) {
    return post<T>("admin/" + path, data, this.token);
  }
  beginEdit() {
    const g = this.state()?.guide;
    // A single text (from GUIDE_JSON) becomes the Romanian and English text.
    this.guide = Object.fromEntries(
      fields.map((f) => {
        const v = g?.[f[0]];
        return [f[0], typeof v === "string" ? (v ? { ro: v, en: v } : {}) : { ...(v || {}) }];
      }),
    ) as Editing;
    this.glang.set("ro");
    this.edit.set(true);
    this.issued.set(null);
    this.message.set("");
  }
  save() {
    const id = this.generation;
    this.perform(async () => {
      const dashboard = await this.api<Dashboard>("guide", this.guide);
      if (id !== this.generation) return;
      this.state.set(dashboard);
      this.edit.set(false);
      this.ui.notify(this.t("Ghid salvat", "Guide saved"));
    });
  }
  issue() {
    const id = this.generation;
    this.perform(async () => {
      const result = await this.api<Issued>("issue", {
        start: this.start,
        end: this.end,
        label: this.label.trim(),
      });
      if (id !== this.generation) return;
      this.issued.set(result);
      this.label = "";
      this.state.update(
        (s) =>
          s && {
            ...s,
            stays: [...s.stays, result.stay].sort((a, b) =>
              a.start.localeCompare(b.start),
            ),
          },
      );
    });
  }
  revoke(stay: Stay) {
    const id = this.generation;
    this.perform(async () => {
      const dashboard = await this.api<Dashboard>("revoke", { id: stay.id });
      if (id !== this.generation) return;
      this.state.set(dashboard);
      if (this.issued()?.stay.id === stay.id) this.issued.set(null);
      this.confirm.set("");
      this.ui.notify(this.t("Cod revocat", "Code revoked"));
    });
  }
  clear() {
    this.generation++;
    this.token = "";
    this.state.set(null);
    this.edit.set(false);
    this.guide = {} as Editing;
    this.tab.set("codes");
    this.issued.set(null);
    this.password = "";
    clearTimeout(this.timer);
  }
  @HostListener("window:pagehide")
  logout() {
    if (this.token) void this.api("logout").catch(() => {});
    this.clear();
  }
  ngOnDestroy() {
    this.logout();
  }
}
