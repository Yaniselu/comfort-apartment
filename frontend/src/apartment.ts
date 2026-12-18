import { Rules } from "./rules";
import {
  Component,
  computed,
  inject,
  signal,
  viewChild,
  ElementRef,
} from "@angular/core";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { Ui, Icon, booking, IconName } from "./shared";
import { rooms, photos } from "./photos";
import { Gallery } from "./home";
export const facilities: { icon: IconName; ro: string; en: string }[] = [
  {
    icon: "parking",
    ro: "Parcare privată gratuită",
    en: "Free private parking",
  },
  { icon: "wifi", ro: "Wi-Fi gratuit", en: "Free Wi-Fi" },
  { icon: "food", ro: "Bucătărie privată", en: "Private kitchen" },
  { icon: "bed", ro: "1 dormitor · 2 paturi", en: "1 bedroom · 2 beds" },
  { icon: "bath", ro: "Baie cu duș", en: "Bathroom with shower" },
  { icon: "sofa", ro: "Canapea de colț", en: "Corner sofa" },
  { icon: "door", ro: "Balcon închis", en: "Enclosed balcony" },
  {
    icon: "check",
    ro: "Prosoape și uscător de păr",
    en: "Towels and hairdryer",
  },
];

@Component({
  selector: "ca-apartment",
  imports: [Icon, RouterLink, Rules],
  templateUrl: "./apartment.html",
})
export class Apartment {
  t = inject(Ui).t;
  gallery = inject(Gallery);
  rooms = rooms;
  booking = booking;
  facilities = facilities;
  viewer = viewChild.required<ElementRef<HTMLDialogElement>>("viewer");
  photos = photos;
  filter = signal<string>(
    inject(ActivatedRoute).snapshot.queryParamMap.get("camera") || "",
  );
  visible = computed(() =>
    this.filter() === "saved"
      ? this.photos.filter((p) => this.gallery.saved().includes(p.id))
      : this.photos.filter((p) => !this.filter() || p.room === this.filter()),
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
  toggle() {
    const index = this.position() - 1;
    this.gallery.toggle(this.current().id);
    if (this.filter() === "saved") {
      const list = this.visible();
      if (!list.length) {
        this.viewer().nativeElement.close();
        this.change("");
      } else this.current.set(list[Math.min(index, list.length - 1)]);
    }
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
