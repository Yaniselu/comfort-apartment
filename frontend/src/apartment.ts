import { Rules } from "./rules";
import { Reviews } from "./reviews";
import {
  Component,
  computed,
  inject,
  signal,
  viewChild,
  ElementRef,
} from "@angular/core";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { Ui, Icon, IconName } from "./shared";
import { rooms, photos } from "./photos";

export const facilities: { icon: IconName; ro: string; en: string }[] = [
  {
    icon: "parking",
    ro: "Parcare privată gratuită la proprietate, fără rezervare",
    en: "Free private parking on site, no reservation needed",
  },
  {
    icon: "wifi",
    ro: "Wi-Fi gratuit în tot apartamentul",
    en: "Free Wi-Fi throughout the apartment",
  },
  { icon: "tv", ro: "Smart TV cu ecran plat", en: "Flat-screen Smart TV" },
  { icon: "heat", ro: "Încălzire prin pardoseală", en: "Underfloor heating" },
  {
    icon: "food",
    ro: "Bucătărie privată cu chicinetă",
    en: "Private kitchen with kitchenette",
  },
  {
    icon: "fridge",
    ro: "Frigider, plită și cuptor cu microunde",
    en: "Fridge, hob and microwave",
  },
  {
    icon: "coffee",
    ro: "Espressor, veselă și tacâmuri",
    en: "Coffee machine, dishes and cutlery",
  },
  { icon: "bed", ro: "1 dormitor · 2 paturi", en: "1 bedroom · 2 beds" },
  { icon: "sofa", ro: "Canapea de colț", en: "Corner sofa" },
  {
    icon: "door",
    ro: "Balcon închis cu vedere",
    en: "Enclosed balcony with a view",
  },
  { icon: "bath", ro: "Baie cu duș", en: "Bathroom with shower" },
  {
    icon: "check",
    ro: "Prosoape și uscător de păr",
    en: "Towels and hairdryer",
  },
  { icon: "shirt", ro: "Fier și masă de călcat", en: "Iron and ironing board" },
  {
    icon: "language",
    ro: "Limbi vorbite de gazdă: română și engleză",
    en: "Your host speaks Romanian and English",
  },
];

@Component({
  selector: "ca-apartment",
  imports: [Icon, RouterLink, Rules, Reviews],
  templateUrl: "./apartment.html",
})
export class Apartment {
  t = inject(Ui).t;

  rooms = rooms;
  booking = inject(Ui).booking;
  facilities = facilities;
  viewer = viewChild.required<ElementRef<HTMLDialogElement>>("viewer");
  photos = photos;
  filter = signal<string>(
    inject(ActivatedRoute).snapshot.queryParamMap.get("camera") || "",
  );
  visible = computed(() =>
    this.photos.filter((p) => !this.filter() || p.room === this.filter()),
  );
  current = signal(this.visible()[0] || this.photos[0]);
  panel = signal(0);
  zoom = signal(false);
  touch = 0;
  touchY = 0;
  position = computed(() => this.visible().indexOf(this.current()) + 1);
  change(value: string) {
    this.filter.set(value);
    this.current.set(this.visible()[0] || this.photos[0]);
  }
  constructor() {
    if (!this.visible().length) this.change("");
  }
  open(photo: (typeof photos)[number]) {
    this.current.set(photo);
    this.zoom.set(false);
    this.viewer().nativeElement.showModal();
  }
  step(delta: number) {
    const list = this.visible();
    if (!list.length) return;
    this.zoom.set(false);
    this.current.set(
      list[(this.position() - 1 + delta + list.length) % list.length],
    );
  }
  swipe(end: Touch) {
    const dx = end.clientX - this.touch;
    if (
      !this.zoom() &&
      Math.abs(dx) > Math.max(50, Math.abs(end.clientY - this.touchY))
    )
      this.step(dx > 0 ? -1 : 1);
  }
}
