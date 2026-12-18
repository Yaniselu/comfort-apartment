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
  LucideHeart,
  LucideMapPin,
  LucideChevronDown,
  LucideChevronLeft,
  LucideChevronRight,
  LucideArrowRight,
  LucideArrowUpRight,
  LucideArrowDown,
  LucideX,
  LucideWifi,
  LucideCarFront,
  LucideMoon,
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
  heart: LucideHeart,
  pin: LucideMapPin,
  down: LucideChevronDown,
  left: LucideChevronLeft,
  right: LucideChevronRight,
  next: LucideArrowRight,
  up: LucideArrowUpRight,
  below: LucideArrowDown,
  x: LucideX,
  wifi: LucideWifi,
  car: LucideCarFront,
  moon: LucideMoon,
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
function readPolicy(): { until: number; save: boolean; locale: Locale } | null {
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
  lang = signal<Locale>(this.policy?.locale || "ro");
  current = computed(() => languages.find((l) => l.code === this.lang())!);
  notice = signal(!this.policy);
  private messages = signal<typeof dictionary | undefined>(undefined);
  requested = signal(false);
  preferences() {
    this.requested.set(true);
    this.notice.set(true);
  }
  constructor() {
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
          ...(save ? { locale: this.lang() } : {}),
        }),
      );
    } catch {
      /* A blocked browser still supports the current view. */
    }
  }
  toast = signal("");
  timer = 0;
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
  imports: [Icon],
  template: ` <a
      class="btn dark"
      [href]="'https://www.google.com/maps/search/?api=1&query=' + encoded()"
      target="_blank"
      rel="noopener noreferrer"
      ><i-co name="pin" [s]="18" />Google Maps</a
    >
    <a
      class="btn white"
      [href]="'https://www.waze.com/ul?q=' + encoded() + '&navigate=yes'"
      target="_blank"
      rel="noopener noreferrer"
      ><i-co name="nav" [s]="18" />Waze</a
    >`,
})
export class MapLinks {
  query = input.required<string>();
  encoded() {
    return encodeURIComponent(this.query() + ", Craiova, România");
  }
}

export const booking =
  "https://www.booking.com/hotel/ro/comfort-apartment-craiova1.ro.html";
export const fair =
  "https://www.primariacraiova.ro/ro/a/4101/colinde-%C8%99i-atmosfer%C4%83-de-poveste,-la-t%C3%A2rgul-de-cr%C4%83ciun-din-craiova";
export const tabs = [
  { path: "/", ro: "Acasă", en: "Home", icon: "house" },
  { path: "/apartament", ro: "Apartament", en: "Apartment", icon: "bed" },
  { path: "/check-in", ro: "Check-in", en: "Check-in", icon: "key" },
  { path: "/locatii", ro: "Locuri utile", en: "Places", icon: "map" },
  { path: "/info", ro: "Informații", en: "Information", icon: "info" },
] as const;
