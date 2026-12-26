import { Component, ElementRef, inject, input, signal, viewChild } from "@angular/core";
import { Ui, Icon } from "./shared";
import { rating, Review } from "./reviews-data";

// Guest reviews copied from the Booking.com listing: the overall score with
// its categories, then the guests' own words in a swipeable row.
@Component({
  selector: "ca-reviews",
  imports: [Icon],
  template: `
    @if (rating.score) {
      <section class="reviews" [class.compact]="compact()" [attr.aria-label]="t('Recenzii', 'Reviews')">
        <div class="section-title">
          <h2><i-co name="star" [s]="22" />{{ t("Ce spun oaspeții", "What guests say") }}</h2>
          <small class="rv-source">{{ t("Recenzii verificate pe Booking.com", "Verified reviews on Booking.com") }}</small>
        </div>
        <div class="rv-layout">
          <aside class="panel rv-score">
            <div class="rv-ring" [style.--v]="rating.score / 10">
              <svg viewBox="0 0 120 120" aria-hidden="true">
                <circle class="rv-ring-bg" cx="60" cy="60" r="52" />
                <circle class="rv-ring-fg" cx="60" cy="60" r="52" pathLength="100" />
              </svg>
              <span class="rv-number">{{ score(rating.score) }}</span>
            </div>
            <div class="rv-summary">
              <strong>{{ t(rating.label.ro, rating.label.en) }}</strong>
              <small>{{ rating.count }} {{ t("recenzii", "reviews") }}</small>
            </div>
            @if (rating.categories.length) {
              <ul class="rv-bars">
                @for (c of rating.categories; track c.en; let i = $index) {
                  <li [style.--v]="c.score / 10" [style.--i]="i">
                    <span>{{ t(c.ro, c.en) }}</span>
                    <b>{{ score(c.score) }}</b>
                    <i aria-hidden="true"></i>
                  </li>
                }
              </ul>
            }
            <a class="btn rv-book" [href]="ui.booking()" target="_blank" rel="noopener noreferrer">
              {{ t("Rezervă pe Booking.com", "Book on Booking.com") }}<i-co name="up" [s]="18" />
            </a>
          </aside>
          @if (rating.reviews.length) {
            <div class="rv-row">
              <div class="rv-track" #track (scroll)="onScroll()">
                @for (r of rating.reviews; track $index) {
                  <article class="rv-card" [style.--i]="$index">
                    <span class="rv-quote" aria-hidden="true">“</span>
                    <div class="rv-by">
                      <span class="rv-avatar" [style.--h]="hue(r.name)">{{ r.name[0] }}</span>
                      <span class="rv-who">
                        <strong>{{ r.name }}</strong>
                        <small>{{ r.country }}{{ r.when ? " · " + r.when : "" }}</small>
                      </span>
                      @if (r.score) {
                        <span class="rv-chip">{{ score(r.score) }}</span>
                      }
                    </div>
                    @if (r.title) {
                      <h3>{{ r.title }}</h3>
                    }
                    @if (r.good) {
                      <p class="rv-good" [class.open]="opened() === $index">{{ r.good }}</p>
                    }
                    @if (r.bad) {
                      <p class="rv-bad" [class.open]="opened() === $index">{{ r.bad }}</p>
                    }
                    @if (long(r)) {
                      <button type="button" class="rv-more" (click)="opened.set(opened() === $index ? -1 : $index)">
                        {{ opened() === $index ? t("Mai puțin", "Less") : t("Citește tot", "Read more") }}
                      </button>
                    }
                  </article>
                }
              </div>
              <div class="rv-nav">
                <button type="button" class="round white" [disabled]="atStart()" (click)="move(-1)" [attr.aria-label]="t('Înapoi', 'Previous')">
                  <i-co name="left" />
                </button>
                <span class="rv-hint">{{ t("Glisează pentru mai multe", "Swipe for more") }}</span>
                <button type="button" class="round white" [disabled]="atEnd()" (click)="move(1)" [attr.aria-label]="t('Înainte', 'Next')">
                  <i-co name="right" />
                </button>
              </div>
            </div>
          }
        </div>
      </section>
    }
  `,
})
export class Reviews {
  ui = inject(Ui);
  t = this.ui.t;
  rating = rating;
  compact = input(false);
  opened = signal(-1);
  atStart = signal(true);
  atEnd = signal(false);
  track = viewChild<ElementRef<HTMLElement>>("track");
  score(n: number) {
    return n.toLocaleString(this.ui.lang() === "en" ? "en-GB" : this.ui.lang(), {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    });
  }
  // A stable, friendly colour per guest.
  hue(name: string) {
    let h = 0;
    for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 360;
    return h;
  }
  long(r: Review) {
    return (r.good?.length ?? 0) + (r.bad?.length ?? 0) > 220;
  }
  move(dir: number) {
    const el = this.track()?.nativeElement;
    const card = el?.querySelector<HTMLElement>(".rv-card");
    if (!el || !card) return;
    el.scrollBy({ left: dir * (card.offsetWidth + 18), behavior: "smooth" });
  }
  onScroll() {
    const el = this.track()?.nativeElement;
    if (!el) return;
    this.atStart.set(el.scrollLeft < 8);
    this.atEnd.set(el.scrollLeft + el.clientWidth > el.scrollWidth - 8);
  }
}
