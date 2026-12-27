import type { dictionary } from "./translations";
import {
  Component,
  Injectable,
  input,
  signal,
  computed,
  effect,
} from "@angular/core";
import {
  LucideDynamicIcon,
  LucideHouse,
  LucideBan,
  LucideCigarette,
  LucidePawPrint,
  LucideZoomIn,
  LucideZoomOut,
  LucidePause,
  LucideBell,
  LucideKeyRound,
  LucideMap,
  LucideInfo,
  LucideBedDouble,
  LucideTv,
  LucideRefrigerator,
  LucideCoffee,
  LucideLanguages,
  LucideShirt,
  LucideBusFront,
  LucideMapPin,
  LucideChevronDown,
  LucideChevronUp,
  LucideChevronLeft,
  LucideChevronRight,
  LucideArrowRight,
  LucideArrowUpRight,
  LucideArrowDown,
  LucideX,
  LucideMessageCircle,
  LucideSendHorizontal,
  LucideStar,
  LucideCalendarDays,
  LucideWifi,
  LucideCarFront,
  LucideMoon,
  LucideSun,
  LucideLockKeyhole,
  LucideUtensils,
  LucideBath,
  LucideSofa,
  LucideSquareDashed,
  LucideImages,
  LucideSearch,
  LucideThermometer,
  LucideDoorOpen,
  LucideCheck,
  LucidePhone,
  LucideCopy,
  LucideClock,
  LucideTrees,
  LucideHospital,
  LucidePill,
  LucideShoppingBag,
  LucideLandmark,
  LucideNavigation,
  LucideMinus,
  LucidePlus,
  LucideTrainFront,
  LucidePlane,
  LucideEye,
  LucideEyeOff,
  LucideParkingCircle,
  LucideMouse,
  LucideMapPinned,
  LucideShieldCheck,
  LucideTrash,
  LucideLogOut,
  LucideSnowflake,
  LucideRoute,
  LucideExpand,
  LucideCirclePlay,
} from "@lucide/angular";

export const icons = {
  house: LucideHouse,
  ban: LucideBan,
  cigarette: LucideCigarette,
  pet: LucidePawPrint,
  zoom: LucideZoomIn,
  unzoom: LucideZoomOut,
  pause: LucidePause,
  bell: LucideBell,
  key: LucideKeyRound,
  map: LucideMap,
  info: LucideInfo,
  bed: LucideBedDouble,
  tv: LucideTv,
  fridge: LucideRefrigerator,
  coffee: LucideCoffee,
  language: LucideLanguages,
  shirt: LucideShirt,
  bus: LucideBusFront,
  pin: LucideMapPin,
  down: LucideChevronDown,
  raise: LucideChevronUp,
  left: LucideChevronLeft,
  right: LucideChevronRight,
  next: LucideArrowRight,
  up: LucideArrowUpRight,
  below: LucideArrowDown,
  x: LucideX,
  chat: LucideMessageCircle,
  send: LucideSendHorizontal,
  star: LucideStar,
  calendar: LucideCalendarDays,
  wifi: LucideWifi,
  car: LucideCarFront,
  moon: LucideMoon,
  sun: LucideSun,
  lock: LucideLockKeyhole,
  food: LucideUtensils,
  bath: LucideBath,
  sofa: LucideSofa,
  size: LucideSquareDashed,
  images: LucideImages,
  search: LucideSearch,
  heat: LucideThermometer,
  door: LucideDoorOpen,
  check: LucideCheck,
  phone: LucidePhone,
  copy: LucideCopy,
  clock: LucideClock,
  park: LucideTrees,
  hospital: LucideHospital,
  pill: LucidePill,
  shopping: LucideShoppingBag,
  museum: LucideLandmark,
  nav: LucideNavigation,
  minus: LucideMinus,
  plus: LucidePlus,
  train: LucideTrainFront,
  plane: LucidePlane,
  eye: LucideEye,
  closed: LucideEyeOff,
  parking: LucideParkingCircle,
  mouse: LucideMouse,
  location: LucideMapPinned,
  shield: LucideShieldCheck,
  trash: LucideTrash,
  logout: LucideLogOut,
  snow: LucideSnowflake,
  route: LucideRoute,
  expand: LucideExpand,
  play: LucideCirclePlay,
};
export type IconName = keyof typeof icons;
@Component({
  selector: "i-co",
  imports: [LucideDynamicIcon],
  template:
    '<svg [lucideIcon]="icons[name()]" [size]="s()" [strokeWidth]="1.75" aria-hidden="true"></svg>',
})
export class Icon {
  icons = icons;
  name = input.required<IconName>();
  s = input(21);
}

export const languages = [
  { code: "ro", name: "Română", flag: "ro" },
  { code: "bg", name: "Български", flag: "bg" },
  { code: "es", name: "Español", flag: "es" },
  { code: "pt", name: "Português", flag: "pt" },
  { code: "sr", name: "Srpski", flag: "rs" },
  { code: "el", name: "Ελληνικά", flag: "gr" },
  { code: "en", name: "English", flag: "gb" },
] as const;
type Locale = (typeof languages)[number]["code"];
const prefKey = "comfort.preferences.v1";
function linkLocale(): Locale | null {
  const code = new URLSearchParams(location.search).get("lang");
  return languages.some((l) => l.code === code) ? (code as Locale) : null;
}
type Theme = "light" | "dark";
function readPolicy(): {
  until: number;
  save: boolean;
  locale: Locale;
  theme?: Theme;
} | null {
  try {
    const data = JSON.parse(localStorage.getItem(prefKey) || "null");
    if (
      data &&
      typeof data.save === "boolean" &&
      typeof data.until === "number" &&
      data.until > Date.now()
    )
      return {
        until: data.until,
        save: data.save,
        locale:
          data.save && languages.some((l) => l.code === data.locale)
            ? data.locale
            : "ro",
        theme:
          data.save && (data.theme === "light" || data.theme === "dark")
            ? data.theme
            : undefined,
      };
    localStorage.removeItem(prefKey);
  } catch {
    /* Storage is optional, even in a restricted browser. */
  }
  return null;
}
@Injectable({ providedIn: "root" })
export class Ui {
  private policy = readPolicy();
  // A ?lang= link (from search results or a shared link) opens the site in
  // that language for this visit, without storing anything.
  lang = signal<Locale>(linkLocale() || this.policy?.locale || "ro");
  current = computed(() => languages.find((l) => l.code === this.lang())!);
  // The host can change the listing from the admin page.
  bookingPath = signal(defaultBooking);
  booking = computed(() => bookingFor(this.lang(), this.bookingPath()));
  notice = signal(!this.policy);
  private messages = signal<typeof dictionary | undefined>(undefined);
  requested = signal(false);
  // Follows the device until the visitor picks a theme.
  theme = signal<Theme>(
    this.policy?.theme ??
      (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"),
  );
  private picked = !!this.policy?.theme;
  toggleTheme() {
    this.picked = true;
    this.theme.update((t) => (t === "dark" ? "light" : "dark"));
    if (this.policy?.save) this.persist();
  }
  preferences() {
    this.requested.set(true);
    this.notice.set(true);
  }
  constructor() {
    effect(() => {
      const theme = this.theme();
      document.documentElement.dataset["theme"] = theme;
      document
        .querySelector('meta[name="theme-color"]')
        ?.setAttribute("content", theme === "dark" ? "#111214" : "#ffffff");
    });
    matchMedia("(prefers-color-scheme: dark)").addEventListener(
      "change",
      (e) => {
        if (!this.picked) this.theme.set(e.matches ? "dark" : "light");
      },
    );
    effect(() => {
      const locale = this.lang();
      document.documentElement.lang = locale === "sr" ? "sr-Latn" : locale;
      if (locale !== "ro" && locale !== "en" && !this.messages())
        import("./translations")
          .then((m) => this.messages.set(m.dictionary))
          .catch(() => this.switchLocale("ro"));
    });
  }
  choose(save: boolean) {
    this.policy = {
      until: Date.now() + 180 * 86400000,
      save,
      locale: this.lang(),
    };
    this.requested.set(false);
    this.persist();
    this.notice.set(false);
  }
  switchLocale(code: Locale) {
    this.lang.set(code);
    if (this.policy?.save) this.persist();
  }
  private persist() {
    if (!this.policy) return;
    const { until, save } = this.policy;
    try {
      localStorage.setItem(
        prefKey,
        JSON.stringify({
          until,
          save,
          ...(save
            ? {
                locale: this.lang(),
                ...(this.picked ? { theme: this.theme() } : {}),
              }
            : {}),
        }),
      );
    } catch {
      /* A blocked browser still supports the current view. */
    }
  }
  toast = signal("");
  timer = 0;
  // An English site text in another language, from the dictionary.
  translate = (en: string, code: string): string => {
    const key = en.replace(/\s+/g, " ").trim();
    return (this.messages()?.get(key) as Record<string, string> | undefined)?.[code] ?? en;
  };
  t = (ro: string, en: string): string => {
    const code = this.lang();
    if (code === "ro") return ro;
    if (code === "en") return en;
    const key = en.replace(/\s+/g, " ").trim();
    return this.messages()?.get(key)?.[code] ?? en;
  };
  notify(msg: string) {
    clearTimeout(this.timer);
    this.toast.set(msg);
    this.timer = window.setTimeout(() => this.toast.set(""), 3000);
  }
  async copy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      this.notify(this.t("Copiat în clipboard", "Copied to clipboard"));
    } catch {
      this.notify(
        this.t("Selectează textul pentru copiere.", "Select the text to copy."),
      );
    }
  }
}
@Component({
  selector: "map-links",
  template: ` <a
      class="btn brand-map"
      [href]="google()"
      target="_blank"
      rel="noopener noreferrer"
    >
      <svg viewBox="0 0 24 28" width="21" height="23" aria-hidden="true">
        <path
          fill="#34a853"
          d="M12 27c-2-7-10-10-10-17a10 10 0 0 1 20 0c0 7-8 10-10 17Z"
        />
        <path fill="#fbbc04" d="M3.3 5.1A10 10 0 0 0 5 17.4L12 10Z" />
        <path fill="#4285f4" d="M3.3 5.1A10 10 0 0 1 12 0l6.3 2.2-6.3 8Z" />
        <path fill="#ea4335" d="M10 0.2a10 10 0 0 1 9.3 3L12 11 6.5 5.2Z" />
        <circle cx="12" cy="10" r="3.7" fill="white" /></svg
      >Google Maps
    </a>
    <a
      class="btn brand-waze"
      [href]="waze()"
      target="_blank"
      rel="noopener noreferrer"
    >
      <svg
        width="24"
        height="24"
        viewBox="0 0 28 28"
        aria-hidden="true"
        fill="#15242c"
      >
        <path
          d="M2 17c3 0 4-2 4-5a10 10 0 1 1 10 10H9q-5 0-7-5Z"
          fill="white"
          stroke="#15242c"
          stroke-width="2"
          stroke-linejoin="round"
        />
        <circle cx="12.5" cy="10.5" r="1.3" />
        <circle cx="19.5" cy="10.5" r="1.3" />
        <circle cx="9" cy="22" r="3.1" />
        <circle cx="20" cy="22" r="3.1" />
        <path
          d="M12 15q4 4 8 0"
          fill="none"
          stroke="#15242c"
          stroke-width="1.7"
          stroke-linecap="round"
        />
      </svg>
      Waze
    </a>`,
})
export class MapLinks {
  query = input.required<string>();
  point = input<string | undefined>();
  private address = computed(() =>
    encodeURIComponent(this.query() + ", Craiova, România"),
  );
  // With a pin, Google Maps opens the exact spot the host chose.
  google = computed(
    () => "https://www.google.com/maps/search/?api=1&query=" + (this.point() || this.address()),
  );
  waze = computed(
    () =>
      "https://www.waze.com/ul?" +
      (this.point()
        ? "ll=" + this.point() + "&navigate=yes"
        : "q=" + this.address()),
  );
}

// The Booking.com listing, opened in the visitor's language.
const bookingLocale: Record<Locale, string> = {
  ro: "ro",
  en: "en-gb",
  bg: "bg",
  es: "es",
  pt: "pt-pt",
  sr: "sr",
  el: "el",
};
export const defaultBooking = "ro/comfort-apartment-craiova1";
export const bookingFor = (lang: Locale, path = defaultBooking) =>
  `https://www.booking.com/hotel/${path}.${bookingLocale[lang]}.html`;
export const fair =
  "https://www.primariacraiova.ro/ro/a/4101/colinde-%C8%99i-atmosfer%C4%83-de-poveste,-la-t%C3%A2rgul-de-cr%C4%83ciun-din-craiova";
export const tabs = [
  { path: "/", ro: "Acasă", en: "Home", icon: "house" },
  { path: "/apartament", ro: "Apartament", en: "Apartment", icon: "bed" },
  { path: "/check-in", ro: "Check-in", en: "Check-in", icon: "key" },
  { path: "/locatii", ro: "Locuri utile", en: "Places", icon: "map" },
  { path: "/info", ro: "Informații", en: "Information", icon: "info" },
] as const;
