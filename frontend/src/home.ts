import { Component, computed, inject, signal } from "@angular/core";
import { Router, RouterLink } from "@angular/router";
import { Ui, Icon } from "./shared";
import { Site, photoUrl, roomName } from "./site";
import { Places } from "./places";
import { Rules } from "./rules";
import { Reviews } from "./reviews";

@Component({
  selector: "ca-home",
  imports: [Icon, RouterLink, Places, Rules, Reviews],
  templateUrl: "./home.html",
})
export class Home {
  ui = inject(Ui);
  t = this.ui.t;
  router = inject(Router);
  private site = inject(Site);
  rooms = computed(() =>
    this.site.settings().hero.map((h, i) => ({
      ...roomName(h.room),
      key: i + h.photo,
      src: photoUrl(h.photo),
      focus: h.focus,
    })),
  );
  private index = signal(0);
  // Stays valid when the host changes the number of slides.
  current = computed(() => this.index() % Math.max(1, this.rooms().length));
  touch: Touch | null = null;
  shift = signal(0);
  held = signal(false);
  private from = 0;
  private max = 0;
  private suppress = false;
  private pointer?: number;
  private loaded = new Set<number>();
  // Only the shown photo and its neighbours are downloaded; the rest wait
  // until the slideshow gets near them, which keeps phones light.
  near(i: number) {
    const n = this.rooms().length;
    const d = Math.abs(i - this.current());
    if (d <= 1 || d === n - 1) this.loaded.add(i);
    return this.loaded.has(i);
  }
  go(i: number) {
    this.index.set(i);
  }
  slide(delta: number) {
    const n = this.rooms().length;
    this.index.set((this.current() + delta + n) % n);
  }
  swipe(end: Touch) {
    const start = this.touch;
    this.touch = null;
    if (!start) return;
    const dx = end.clientX - start.clientX;
    if (
      Math.abs(dx) > Math.max(46, Math.abs(end.clientY - start.clientY) * 1.3)
    )
      this.slide(dx < 0 ? 1 : -1);
  }
  grab(e: PointerEvent) {
    if (!e.isPrimary || e.button !== 0) return;
    const el = e.currentTarget as HTMLElement;
    this.suppress = false;
    this.from = e.clientX;
    this.max =
      el.clientWidth - (el.firstElementChild as HTMLElement).offsetWidth - 12;
    this.pointer = e.pointerId;
    el.setPointerCapture(e.pointerId);
    this.held.set(true);
  }
  move(e: PointerEvent) {
    if (this.pointer !== e.pointerId) return;
    const dx = e.clientX - this.from;
    if (Math.abs(dx) > 6) this.suppress = true;
    this.shift.set(Math.max(0, Math.min(this.max, dx)));
  }
  release(e: PointerEvent, ok = true) {
    if (this.pointer !== e.pointerId) return;
    this.pointer = undefined;
    this.held.set(false);
    if (ok && this.shift() > this.max * 0.68) {
      this.shift.set(this.max);
      this.router.navigateByUrl("/apartament");
    } else this.shift.set(0);
  }
  down(e: MouseEvent) {
    const hero = (e.currentTarget as HTMLElement).closest("section");
    if (hero)
      window.scrollTo({
        top: hero.getBoundingClientRect().bottom + window.scrollY - 70,
        behavior: "smooth",
      });
  }
  activate(e: MouseEvent) {
    if (e.detail === 0 || !this.suppress)
      this.router.navigateByUrl("/apartament");
    this.suppress = false;
  }
}
