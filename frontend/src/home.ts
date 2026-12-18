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
import { RouterLink } from "@angular/router";
import { Ui, Icon, booking } from "./shared";
import { rooms, photos, route } from "./photos";

import { DepthStage } from "./depth";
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
  imports: [Icon, RouterLink, Places, DepthStage],
  templateUrl: "./home.html",
})
export class Home {
  t = inject(Ui).t;
  gallery = inject(Gallery);
  rooms = rooms;
  // Begin the home walk at the hero viewpoint and return to the entrance.
  ids = [...route.slice(1), route[0]];
  walk = this.ids.map((id) =>
    rooms.findIndex((r) => r.file === photos.find((p) => p.id === id)!.room),
  );
  frameIndex = computed(() =>
    Math.min(
      this.ids.length - 1,
      Math.floor(this.progress() * this.ids.length),
    ),
  );
  currentPhoto = computed(() =>
    this.inTour() && !this.video()
      ? this.ids[this.frameIndex()]
      : this.rooms[this.current()].id,
  );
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
  saved = computed(() => this.gallery.saved().includes(this.currentPhoto()));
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
            : el.offsetTop -
              this.stickyTop() +
              this.distance() *
                (this.video()
                  ? (idx + 0.13) / this.rooms.length
                  : (this.walk.indexOf(idx) + 0.16) / this.ids.length),
        behavior: "instant",
      });
    }
  }
  stickyTop() {
    return (
      parseFloat(
        getComputedStyle(this.stage().nativeElement.firstElementChild!).top,
      ) || 0
    );
  }
  distance() {
    const el = this.stage().nativeElement;
    return el.offsetHeight - (el.firstElementChild as HTMLElement).offsetHeight;
  }
  startTour() {
    window.scrollTo({
      top:
        this.stage().nativeElement.offsetTop -
        this.stickyTop() +
        this.distance() * (this.video() ? 0.065 : 0.028),
      behavior: "smooth",
    });
  }
  skip() {
    window.scrollTo({
      top:
        this.stage().nativeElement.offsetTop +
        this.distance() +
        (this.stage().nativeElement.querySelector(".hero")?.clientHeight ?? 0) -
        this.stickyTop(),
      behavior: "instant",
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
          (window.scrollY - el.offsetTop + this.stickyTop()) /
            Math.max(1, this.distance()),
        ),
      );
      this.progress.set(p);
      if (p > 0 || this.last > 0)
        this.current.set(
          this.video()
            ? Math.min(this.rooms.length - 1, Math.floor(p * this.rooms.length))
            : this.walk[this.frameIndex()],
        );
      this.last = p;
      this.inTour.set(p > 0.004);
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
