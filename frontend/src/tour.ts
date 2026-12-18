import {
  Component,
  ElementRef,
  HostListener,
  computed,
  inject,
  signal,
  viewChild,
} from "@angular/core";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { Ui, Icon } from "./shared";
import { rooms, photos, route as sequence } from "./photos";

// Image numbers refer to the unmodified files supplied by the host.
import { DepthStage } from "./depth";
const frames = sequence.map((id) => {
  const shot = photos.find((p) => p.id === id)!;
  const room = rooms.find((r) => r.file === shot.room)!;
  return {
    ...shot,
    area: room,
    focus: room.id === id ? room.focus : "50% 56%",
  };
});
const clamp = (x: number) => Math.max(0, Math.min(x, 1));
@Component({
  imports: [RouterLink, Icon, DepthStage],
  templateUrl: "./tour.html",
})
export class Tour {
  t = inject(Ui).t;
  private start =
    inject(ActivatedRoute).snapshot.queryParamMap.get("camera") || "hall";
  private first = Math.max(
    0,
    frames.findIndex((f) => f.room === this.start),
  );
  shots = frames.slice(this.first).concat(frames.slice(0, this.first));
  ids = this.shots.map((s) => s.id);
  rooms = [...new Set(this.shots.map((s) => s.area))];
  position = signal(0);
  playing = signal(false);
  immersive = signal(false);
  index = computed(() =>
    Math.min(
      Math.floor(this.position() * this.shots.length),
      this.shots.length - 1,
    ),
  );
  room = computed(() => this.shots[this.index()].area);
  stage = viewChild.required<ElementRef<HTMLElement>>("walk");
  private motion = matchMedia("(prefers-reduced-motion: reduce)");
  private timer = 0;
  private touch?: Touch;
  private fraction(i: number) {
    return clamp(this.position() * this.shots.length - i);
  }
  // The incoming photo dissolves over the opaque outgoing photo.
  opacity(i: number) {
    const current = this.index();
    if (current === i) return 1;
    if (this.motion.matches || i !== current + 1) return 0;
    const mix = clamp((this.fraction(current) - 0.77) / 0.23);
    return mix * mix * (3 - 2 * mix);
  }
  private stickyTop() {
    return (
      parseFloat(
        getComputedStyle(this.stage().nativeElement.firstElementChild!).top,
      ) || 0
    );
  }
  private scrollRange() {
    const section = this.stage().nativeElement;
    return (
      section.offsetHeight -
      (section.firstElementChild as HTMLElement).offsetHeight
    );
  }
  @HostListener("window:scroll")
  @HostListener("window:resize")
  sync() {
    if (!this.stage() || this.immersive() || this.playing()) return;
    const frac = clamp(
      (window.scrollY -
        this.stage().nativeElement.offsetTop +
        this.stickyTop()) /
        Math.max(1, this.scrollRange()),
    );
    this.position.set(frac);
  }
  private seek(value: number) {
    this.position.set(clamp(value));
    if (!this.immersive())
      window.scrollTo({
        top:
          this.stage().nativeElement.offsetTop -
          this.stickyTop() +
          this.scrollRange() * this.position(),
        behavior: "instant",
      });
  }
  select(i: number) {
    this.pause();
    this.seek(
      (this.shots.findIndex((s) => s.area === this.rooms[i]) + 0.01) /
        this.shots.length,
    );
  }
  step(d: number) {
    this.pause();
    this.seek(
      (((this.index() + d + this.shots.length) % this.shots.length) + 0.01) /
        this.shots.length,
    );
  }
  @HostListener("window:wheel", ["$event"])
  wheel(e: WheelEvent) {
    this.pause();
    if (this.immersive())
      this.seek(this.position() + e.deltaY / this.scrollRange());
  }
  @HostListener("window:touchmove", ["$event"])
  move(e: TouchEvent) {
    this.pause();
    if (!this.immersive() || !this.touch || e.touches.length !== 1) return;
    const point = e.touches[0];
    if (
      Math.abs(this.touch.clientY - point.clientY) >
      Math.abs(this.touch.clientX - point.clientX)
    ) {
      this.seek(
        this.position() +
          ((this.touch.clientY - point.clientY) * 1.8) / this.scrollRange(),
      );
      this.touch = point;
    }
  }
  pause() {
    cancelAnimationFrame(this.timer);
    this.playing.set(false);
  }
  play() {
    if (this.playing()) {
      this.pause();
      return;
    }
    if (this.position() >= 0.999) this.seek(0);
    this.playing.set(true);
    let last = performance.now();
    const tick = (now: number) => {
      if (!this.playing()) return;
      this.seek(
        this.position() + Math.min(now - last, 80) / (4200 * this.shots.length),
      );
      last = now;
      if (this.position() >= 1) {
        this.pause();
        return;
      }
      this.timer = requestAnimationFrame(tick);
    };
    this.timer = requestAnimationFrame(tick);
  }
  toggle() {
    this.immersive.update((v) => !v);
    if (!this.immersive())
      requestAnimationFrame(() => this.seek(this.position()));
  }
  @HostListener("document:visibilitychange")
  hide() {
    if (document.hidden) this.pause();
  }
  @HostListener("window:keydown", ["$event"])
  keys(e: KeyboardEvent) {
    if (document.querySelector("dialog[open]")) return;
    if (e.key === "Escape" && this.immersive()) this.toggle();
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      this.step(e.key === "ArrowRight" ? 1 : -1);
    }
  }
  touchStart(event: TouchEvent) {
    this.touch = event.touches.length === 1 ? event.touches[0] : undefined;
  }
  swipe(event: TouchEvent) {
    if (!this.touch || event.touches.length) return;
    const point = event.changedTouches[0],
      dx = point.clientX - this.touch.clientX;
    if (
      Math.abs(dx) > Math.max(50, Math.abs(point.clientY - this.touch.clientY))
    )
      this.step(dx < 0 ? 1 : -1);
    this.touch = undefined;
  }
  ngOnDestroy() {
    this.pause();
  }
}
