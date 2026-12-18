import {
  Component,
  computed,
  inject,
  signal,
  viewChild,
  ElementRef,
  HostListener,
  Injectable,
  afterNextRender,
} from "@angular/core";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { Ui, Icon, booking, IconName } from "./shared";
import { rooms, photos } from "./photos";

import { Places } from "./places";

@Injectable({ providedIn: "root" })
export class Gallery {
  saved = signal<number[]>([]);
  toggle(idx: number) {
    this.saved.update((set) =>
      set.includes(idx) ? set.filter((i) => i !== idx) : [...set, idx],
    );
  }
}
@Component({
  selector: "ca-home",
  imports: [Icon, RouterLink, Places],
  templateUrl: "./home.html",
})
export class Home {
  t = inject(Ui).t;
  gallery = inject(Gallery);
  rooms = rooms;
  booking = booking;
  stage = viewChild.required<ElementRef<HTMLElement>>("stage");
  movie = viewChild<ElementRef<HTMLVideoElement>>("movie");
  current = signal(0);
  inTour = signal(false);
  progress = signal(0);
  video = signal(false);
  reduced = matchMedia("(prefers-reduced-motion: reduce)");
  touch = 0;
  touchY = 0;
  frame = 0;
  last = 0;
  saved = computed(() =>
    this.gallery.saved().includes(this.rooms[this.current()].id),
  );
  constructor() {
    afterNextRender(() => {
      fetch("/api/public")
        .then((r) => r.json())
        .then((data) =>
          this.video.set(data.tour === true && !this.reduced.matches),
        )
        .catch(() => {});
    });
  }
  swipe(end: number, y: number) {
    const dx = end - this.touch;
    if (Math.abs(dx) > Math.max(50, Math.abs(y - this.touchY)))
      this.slide(dx > 0 ? -1 : 1);
  }
  slide(delta: number) {
    this.jump((this.current() + delta + this.rooms.length) % this.rooms.length);
  }
  jump(idx: number) {
    this.current.set(idx);
    if (this.inTour()) {
      const el = this.stage().nativeElement;
      window.scrollTo({
        top:
          idx === 0
            ? 0
            : el.offsetTop +
              this.distance() * (idx / this.rooms.length + 0.065),
        behavior: "instant",
      });
    }
  }
  distance() {
    const el = this.stage().nativeElement;
    return el.offsetHeight - (el.firstElementChild as HTMLElement).offsetHeight;
  }
  startTour() {
    window.scrollTo({
      top: this.stage().nativeElement.offsetTop + this.distance() * 0.205,
      behavior: "smooth",
    });
  }
  skip() {
    window.scrollTo({
      top:
        this.stage().nativeElement.offsetTop +
        this.distance() +
        this.stage().nativeElement.clientWidth * 0.1,
      behavior: this.reduced.matches ? "instant" : "smooth",
    });
  }
  @HostListener("window:scroll")
  onScroll() {
    if (this.frame || this.reduced.matches) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      const el = this.stage().nativeElement;
      const p = Math.max(
        0,
        Math.min(
          1,
          (window.scrollY - el.offsetTop + 12) / Math.max(1, this.distance()),
        ),
      );
      this.progress.set(p);
      if (p > 0 || this.last > 0)
        this.current.set(
          Math.min(this.rooms.length - 1, Math.floor(p * this.rooms.length)),
        );
      this.last = p;
      this.inTour.set(p > 0.015);
      this.seek();
    });
  }
  ngOnDestroy() {
    cancelAnimationFrame(this.frame);
  }
  seek() {
    const v = this.movie()?.nativeElement;
    if (
      v &&
      isFinite(v.duration) &&
      !v.seeking &&
      Math.abs(v.currentTime - v.duration * this.progress()) > 0.025
    )
      v.currentTime = Math.min(v.duration - 0.01, v.duration * this.progress());
  }
}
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
  imports: [Icon, RouterLink],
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
