import { Component, Injectable, input, signal } from "@angular/core";
import {
  LucideDynamicIcon,
  LucideHouse,
  LucideBell,
  LucideKeyRound,
  LucideMap,
  LucideInfo,
  LucideBedDouble,
  LucideHeart,
  LucideMapPin,
  LucideGlobe,
  LucideChevronDown,
  LucideChevronLeft,
  LucideChevronRight,
  LucideArrowRight,
  LucideArrowUpRight,
  LucideArrowLeft,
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
  LucideSparkles,
  LucideTicket,
  LucideEye,
  LucideEyeOff,
  LucideScan,
  LucideCalendarDays,
  LucideParkingCircle,
  LucideMouse,
  LucideMapPinned,
  LucideShieldCheck,
  LucideTrash,
  LucideLogOut,
  LucideSnowflake,
  LucideUsers,
  LucideRoute,
  LucideExpand,
  LucideCirclePlay,
  LucideStar,
} from "@lucide/angular";

export const icons = {
  house: LucideHouse,
  bell: LucideBell,
  key: LucideKeyRound,
  map: LucideMap,
  info: LucideInfo,
  bed: LucideBedDouble,
  heart: LucideHeart,
  pin: LucideMapPin,
  globe: LucideGlobe,
  down: LucideChevronDown,
  left: LucideChevronLeft,
  right: LucideChevronRight,
  next: LucideArrowRight,
  up: LucideArrowUpRight,
  back: LucideArrowLeft,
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
  spark: LucideSparkles,
  ticket: LucideTicket,
  eye: LucideEye,
  closed: LucideEyeOff,
  scan: LucideScan,
  calendar: LucideCalendarDays,
  parking: LucideParkingCircle,
  mouse: LucideMouse,
  location: LucideMapPinned,
  shield: LucideShieldCheck,
  trash: LucideTrash,
  logout: LucideLogOut,
  snow: LucideSnowflake,
  people: LucideUsers,
  route: LucideRoute,
  expand: LucideExpand,
  play: LucideCirclePlay,
  star: LucideStar,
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

@Injectable({ providedIn: "root" })
export class Ui {
  en = signal(false);
  toast = signal("");
  timer = 0;
  t = (ro: string, en: string) => (this.en() ? en : ro);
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
export const rooms = [
  { file: "bedroom", ro: "Dormitor", en: "Bedroom", icon: "bed" },
  { file: "living", ro: "Living", en: "Living room", icon: "sofa" },
  { file: "kitchen", ro: "Bucătărie", en: "Kitchen", icon: "food" },
  { file: "bathroom", ro: "Baie", en: "Bathroom", icon: "bath" },
  { file: "hall", ro: "Hol", en: "Entrance", icon: "door" },
] as const;
export const tabs = [
  { path: "/", ro: "Acasă", en: "Home", icon: "house" },
  { path: "/apartament", ro: "Apartament", en: "Apartment", icon: "bed" },
  { path: "/check-in", ro: "Check-in", en: "Check-in", icon: "key" },
  { path: "/locatii", ro: "Locuri utile", en: "Places", icon: "map" },
  { path: "/info", ro: "Informații", en: "Information", icon: "info" },
] as const;
