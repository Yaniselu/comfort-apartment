import { Component, ElementRef, computed, inject, input, signal, viewChild } from "@angular/core";
import { Ui, Icon } from "./shared";
import { Lang, Review, Translated } from "./reviews-data";
import { Site, categoryNames, scoreLabel } from "./site";

// Flags we already ship, by country code.
const flags: Record<string, string> = { BG: "bg", RO: "ro", ES: "es", GB: "gb", GR: "gr", PT: "pt", RS: "rs" };

// Guest reviews copied from the Booking.com listing. Each review shows in the
// visitor's language, with the guest's original words one tap away. All text
// is static and rendered through Angular's escaping, never as HTML.
@Component({
  selector: "ca-reviews",
  imports: [Icon],
  template: `
    @if (rating().score || rating().reviews.length) {
      <section class="reviews" [attr.aria-label]="t('Recenzii', 'Reviews')">
        <div class="section-title">
          <h2><i-co name="star" [s]="22" />{{ t("Ce spun oaspeții", "What guests say") }}</h2>
          <small class="rv-source">{{ t("Recenzii verificate pe Booking.com", "Verified reviews on Booking.com") }}</small>
        </div>
        <div class="rv-layout">
          <aside class="panel rv-score" [class.rv-plain]="!rating().score">
            @if (rating().score; as total) {
              <div class="rv-ring" [style.--v]="total / 10">
                <svg viewBox="0 0 120 120" aria-hidden="true">
                  <circle class="rv-ring-bg" cx="60" cy="60" r="52" />
                  <circle class="rv-ring-fg" cx="60" cy="60" r="52" pathLength="100" />
                </svg>
                <span class="rv-number">{{ score(total) }}</span>
              </div>
              <div class="rv-summary">
                <strong>{{ t(rating().label[0], rating().label[1]) }}</strong>
                @if (rating().count) {
                  <small>{{ rating().count }} {{ rating().count === 1 ? t("recenzie", "review") : t("recenzii", "reviews") }}</small>
                }
              </div>
              @if (rating().categories.length) {
                <ul class="rv-bars">
                  @for (c of rating().categories; track c.en; let i = $index) {
                    <li [style.--v]="c.score / 10" [style.--i]="i">
                      <span>{{ t(c.ro, c.en) }}</span>
                      <b>{{ score(c.score) }}</b>
                      <i aria-hidden="true"></i>
                    </li>
                  }
                </ul>
              }
            } @else {
              <span class="rv-badge" aria-hidden="true"><i-co name="star" [s]="30" /></span>
              <div class="rv-summary">
                <strong>{{ t("Oaspeți mulțumiți", "Happy guests") }}</strong>
                <small>{{
                  t(
                    "Recenziile sunt lăsate doar de oaspeți care au stat la noi, după o rezervare pe Booking.com.",
                    "Reviews come only from guests who stayed with us after booking on Booking.com."
                  )
                }}</small>
              </div>
            }
            <a class="btn rv-book" [href]="ui.booking()" target="_blank" rel="noopener noreferrer">
              <i-co name="calendar" [s]="18" />{{ t("Rezervă pe Booking.com", "Book on Booking.com") }}
            </a>
            <a class="rv-all" [href]="ui.booking() + '#tab-reviews'" target="_blank" rel="noopener noreferrer">
              {{ t("Toate recenziile pe Booking.com", "All reviews on Booking.com") }}
            </a>
          </aside>
          @if (rating().reviews.length) {
            <div class="rv-row">
              <div class="rv-track" [class.single]="rating().reviews.length === 1" #track (scroll)="onScroll()">
                @for (r of rating().reviews; track r.name + r.reviewed; let i = $index) {
                  <article class="rv-card" [style.--i]="i" [attr.lang]="shown(r, i) === 'sr' ? 'sr-Latn' : shown(r, i)">
                    <span class="rv-quote" aria-hidden="true">“</span>
                    <div class="rv-by">
                      <span class="rv-avatar" [style.--h]="hue(r.name)" aria-hidden="true">{{ r.name[0] }}</span>
                      <span class="rv-who">
                        <strong>{{ r.name }}</strong>
                        <small>
                          @if (flag(r)) {
                            <img class="flag" [src]="'/flags/' + flag(r) + '.svg'" alt="" width="16" height="12" />
                          }
                          {{ country(r) }}
                        </small>
                      </span>
                      <span class="rv-chip" [attr.aria-label]="t('Nota', 'Score') + ' ' + score(r.score)">{{ score(r.score, 0) }}</span>
                    </div>
                    @if (r.title) {
                      <h3>{{ text(r.title, r, i) }}</h3>
                    }
                    @if (r.good) {
                      <p class="rv-good" [class.open]="opened() === i">
                        <span class="sr-only">{{ t("A plăcut:", "Liked:") }}</span>{{ text(r.good, r, i) }}
                      </p>
                    }
                    @if (r.bad) {
                      <p class="rv-bad" [class.open]="opened() === i">
                        <span class="sr-only">{{ t("Nu a plăcut:", "Disliked:") }}</span>{{ text(r.bad, r, i) }}
                      </p>
                    }
                    @if (long(r, i)) {
                      <button type="button" class="rv-more" (click)="opened.set(opened() === i ? -1 : i)">
                        {{ opened() === i ? t("Mai puțin", "Less") : t("Citește tot", "Read more") }}
                      </button>
                    }
                    <div class="rv-meta">
                      <span>{{ r.nights }} {{ r.nights === 1 ? t("noapte", "night") : t("nopți", "nights") }} · {{ month(r.stay) }}</span>
                      @if (lang() !== r.original) {
                        <button type="button" class="rv-translate" (click)="toggle(i)">
                          {{
                            original().has(i)
                              ? t("Arată traducerea", "Show translation")
                              : t("Vezi originalul", "See original") + " (" + language(r.original) + ")"
                          }}
                        </button>
                      }
                    </div>
                  </article>
                }
              </div>
              @if (rating().reviews.length > 1) {
                <div class="rv-nav">
                  <button type="button" class="round white" [disabled]="atStart()" (click)="move(-1)" [attr.aria-label]="t('Înapoi', 'Previous')">
                    <i-co name="left" />
                  </button>
                  <span class="rv-hint">{{ t("Glisează pentru mai multe", "Swipe for more") }}</span>
                  <button type="button" class="round white" [disabled]="atEnd()" (click)="move(1)" [attr.aria-label]="t('Înainte', 'Next')">
                    <i-co name="right" />
                  </button>
                </div>
              }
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
  private site = inject(Site);
  rating = computed(() => {
    const s = this.site.settings();
    const score = s.rating.score;
    return {
      score,
      count: s.rating.count,
      label: score ? scoreLabel(score) : ["", ""],
      categories: s.rating.categories.map((c) => ({
        ro: categoryNames[c.key][0],
        en: categoryNames[c.key][1],
        score: c.score,
      })),
      reviews: s.reviews,
    };
  });
  compact = input(false);
  lang = computed(() => this.ui.lang() as Lang);
  private locale = computed(() => ({ en: "en-GB", sr: "sr-Latn" })[this.lang() as "en" | "sr"] ?? this.lang());
  opened = signal(-1);
  // Reviews the visitor switched back to the guest's own words.
  original = signal(new Set<number>());
  atStart = signal(true);
  atEnd = signal(false);
  track = viewChild<ElementRef<HTMLElement>>("track");
  shown(r: Review, i: number): Lang {
    return this.original().has(i) ? r.original : this.lang();
  }
  text(value: Translated, r: Review, i: number) {
    return value[this.shown(r, i)] || value[r.original] || "";
  }
  toggle(i: number) {
    const next = new Set(this.original());
    if (!next.delete(i)) next.add(i);
    this.original.set(next);
  }
  score(n: number, digits = 1) {
    return n.toLocaleString(this.locale(), { minimumFractionDigits: digits, maximumFractionDigits: 1 });
  }
  flag(r: Review) {
    return flags[r.country];
  }
  country(r: Review) {
    try {
      return new Intl.DisplayNames([this.locale()], { type: "region" }).of(r.country) ?? r.country;
    } catch {
      return r.country;
    }
  }
  language(code: Lang) {
    try {
      return new Intl.DisplayNames([this.locale()], { type: "language" }).of(code) ?? code;
    } catch {
      return code;
    }
  }
  month(ym: string) {
    const [y, m] = ym.split("-").map(Number);
    return new Intl.DateTimeFormat(this.locale(), { month: "long", year: "numeric", timeZone: "UTC" }).format(
      Date.UTC(y, m - 1, 15),
    );
  }
  // A stable, friendly colour per guest.
  hue(name: string) {
    let h = 0;
    for (const c of name) h = (h * 31 + c.charCodeAt(0)) % 360;
    return h;
  }
  long(r: Review, i: number) {
    const good = r.good ? this.text(r.good, r, i).length : 0;
    const bad = r.bad ? this.text(r.bad, r, i).length : 0;
    return this.rating().reviews.length > 1 && good + bad > 260;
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
