import { Rules } from "./rules";
import { Reviews } from "./reviews";
import {
  Component,
  computed,
  inject,
  signal,
  effect,
  untracked,
  viewChild,
  ElementRef,
} from "@angular/core";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { Ui, Icon } from "./shared";
import { rooms } from "./photos";
import { Site, photoUrl } from "./site";


@Component({
  selector: "ca-apartment",
  imports: [Icon, RouterLink, Rules, Reviews],
  templateUrl: "./apartment.html",
})
export class Apartment {
  t = inject(Ui).t;

  usedRooms = computed(() => rooms.filter((r) => this.photos().some((p) => p.room === r.file)));
  booking = inject(Ui).booking;
  viewer = viewChild.required<ElementRef<HTMLDialogElement>>("viewer");
  private site = inject(Site);
  settings = this.site.settings;
  say = this.site.say;
  photos = computed(() =>
    this.site.settings().gallery.map((g, i) => ({
      ...g,
      key: i + g.photo,
      src: photoUrl(g.photo),
      thumb: photoUrl(g.photo, true),
    })),
  );
  filter = signal<string>(
    inject(ActivatedRoute).snapshot.queryParamMap.get("camera") || "",
  );
  visible = computed(() =>
    this.photos().filter((p) => !this.filter() || p.room === this.filter()),
  );
  current = signal(this.visible()[0] || this.photos()[0]);
  panel = signal(0);
  zoom = signal(false);
  touch = 0;
  touchY = 0;
  position = computed(() => this.visible().indexOf(this.current()) + 1);
  change(value: string) {
    this.filter.set(value);
    this.current.set(this.visible()[0] || this.photos()[0]);
  }
  constructor() {
    // Saved settings arrive after the first paint; start again from them.
    effect(() => {
      this.photos();
      untracked(() => {
        if (!this.visible().length) this.filter.set("");
        this.current.set(this.visible()[0] || this.photos()[0]);
      });
    });
  }
  open(photo: ReturnType<Apartment["photos"]>[number]) {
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
