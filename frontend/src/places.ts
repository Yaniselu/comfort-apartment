import {
  Component,
  input,
  computed,
  inject,
  signal,
  viewChild,
  ElementRef,
} from "@angular/core";
import { addresses, compareTrip, fleet } from "./transport";
import { RouterLink } from "@angular/router";
import { FormsModule } from "@angular/forms";
import { Ui, Icon, MapLinks } from "./shared";
import { Site, Place, placeCategories, placePhoto } from "./site";

const fold = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
@Component({
  selector: "ca-places",
  imports: [Icon, FormsModule, RouterLink, MapLinks],
  template: ` @if (featured()) {
      <div class="section-title">
        <h2>{{ t("Descoperă Craiova", "Explore Craiova") }}</h2>
        <a routerLink="/locatii" class="link"
          >{{ t("Vezi toate", "View all") }} <i-co name="next" [s]="17"
        /></a>
      </div>
      <div class="discover">
        @for (p of items().slice(0, 4); track $index) {
          <button class="city-card" (click)="select(p)">
            <img [src]="photo(p.photo)" [alt]="say(p.name)" />
            <i-co name="up" class="round glass" [s]="19" />
            <strong>{{ say(p.name) }}</strong>
          </button>
        }
      </div>
    } @else {
      <div class="section-title">
        <h1>{{ t("Locuri utile", "Useful places") }}</h1>
        <button class="btn dark" (click)="estimate()">
          <i-co name="route" [s]="18" />{{ t("Transport", "Transport") }}
        </button>
      </div>
      <label class="search white"
        ><i-co name="search" /><input
          type="search"
          [placeholder]="t('Caută în Craiova', 'Search Craiova')"
          [ngModel]="search()"
          (ngModelChange)="search.set($event)"
      /></label>
      <div class="pills">
        @for (c of cats; track c; let i = $index) {
          <button
            class="btn"
            [class.dark]="category() === i"
            [attr.aria-pressed]="category() === i"
            (click)="category.set(i)"
          >
            {{ t(c[0], c[1]) }}
          </button>
        }
      </div>
      <div class="places">
        @for (p of filtered(); track $index) {
          <button class="place panel" (click)="select(p)">
            <img loading="lazy" [src]="photo(p.photo, true)" alt="" />
            <span
              ><strong>{{ say(p.name) }}</strong
              ><small>{{ say(p.note) }}</small>
              @if (p.illustrative) {
                <small class="illustrative">{{
                  t("Imagine ilustrativă", "Illustrative photo")
                }}</small>
              }</span
            ><i-co name="right" [s]="18" />
          </button>
        } @empty {
          <p>
            {{
              t(
                "Niciun rezultat. Încearcă altă categorie sau denumire.",
                "No results. Try a different name or category."
              )
            }}
          </p>
        }
      </div>
    }
    <dialog
      class="trip-sheet"
      #sheet
      (click)="backdrop($event)"
      aria-labelledby="dest-title"
    >
      <button
        class="round white close"
        [attr.aria-label]="t('Închide', 'Close')"
        (click)="sheet.close()"
      >
        <i-co name="x" />
      </button>
      @if (picked(); as p) {
      <div class="trip-cover">
        <img [src]="photo(p.photo)" alt="" />
        @if (p.illustrative) {
          <span>{{ t("Imagine ilustrativă", "Illustrative photo") }}</span>
        }
      </div>
      <h2 id="dest-title">{{ say(p.name) }}</h2>
      @if (say(p.note)) {
        <p class="trip-note">{{ say(p.note) }}</p>
      }
      <map-links [query]="p.query" [point]="p.point" />
      @if (p.km) {
        <section class="trip">
          <h3>{{ t("Estimare cursă", "Ride estimate") }}</h3>
          <label class="dest-picker">
            {{ t("Destinație", "Destination") }}
            <select [ngModel]="index()" (ngModelChange)="index.set(+$event)">
              @for (d of items(); track $index; let i = $index) {
                @if (d.km) {
                  <option [value]="i">{{ say(d.name) }}</option>
                }
              }
            </select>
            <i-co name="down" [s]="17" />
          </label>
          <div class="line">
            <span>{{ t("Pasageri", "Passengers") }}</span>
            <div class="counter">
              <button
                class="round white"
                aria-label="−"
                (click)="people.set(people() - 1)"
                [disabled]="people() <= 1"
              >
                <i-co name="minus" [s]="16" />
              </button>
              <strong>{{ people() }}</strong>
              <button
                class="round white"
                aria-label="+"
                (click)="people.set(people() + 1)"
                [disabled]="people() >= 20"
              >
                <i-co name="plus" [s]="16" />
              </button>
            </div>
          </div>
          @let q = quote();
          <div class="prices" aria-live="polite">
            <div [class.best]="!q.byCar">
              <span><i-co name="bus" [s]="17" />{{ t("Autobuz", "Bus") }}</span>
              <strong>{{ q.bus }} lei</strong>
              <small>{{ people() }} × 4 lei</small>
            </div>
            <div [class.best]="q.byCar">
              <span><i-co name="car" [s]="17" />Uber / Bolt</span>
              <strong>≈ {{ q.ride }} lei</strong>
              <small
                >{{ q.cars }}
                {{ q.cars === 1 ? t("mașină", "car") : t("mașini", "cars") }}
                Uber · ~{{ p.km }} km</small
              >
            </div>
          </div>
          @let f = fleet(people());
          <div class="fleet">
            <span class="fleet-title"
              ><i-co name="car" [s]="17" />{{
                t("Câte mașini vă trebuie", "How many cars you need")
              }}</span
            >
            <div class="fleet-row">
              <span class="fleet-item"
                ><strong>Uber</strong>{{ f.uber }} ×
                <i-co name="car" [s]="15" /><small>{{ t("max. 4 pasageri", "max 4 passengers") }}</small></span
              >
              <span class="fleet-item"
                ><strong>Bolt</strong>{{ f.bolt }} ×
                <i-co name="car" [s]="15" /><small>{{ t("max. 3 pasageri", "max 3 passengers") }}</small></span
              >
              <span class="fleet-item"
                ><strong>Bolt XL</strong>{{ f.xl }} ×
                <i-co name="car" [s]="15" /><small>{{ t("max. 6 pasageri", "max 6 passengers") }}</small></span
              >
            </div>
            @if (people() >= 4) {
              <small class="fleet-tip">{{
                t(
                  "În România, Bolt standard ia doar 3 pasageri. Pentru grupuri, alege Bolt XL sau Uber.",
                  "In Romania, standard Bolt takes only 3 passengers. For groups, choose Bolt XL or Uber."
                )
              }}</small>
            }
          </div>
          <p class="recommend" role="status">
            <i-co name="check" [s]="19" />
            @if (q.byCar) {
              {{
                t(
                  "Recomandăm Uber sau Bolt pentru a reduce timpul de așteptare.",
                  "We suggest Uber or Bolt for a shorter wait."
                )
              }}
            } @else {
              {{
                t(
                  "Recomandăm autobuzul. Economisiți aproximativ",
                  "We suggest the bus. Your group could save about"
                )
              }}
              {{ q.ride - q.bus }} lei.
            }
          </p>
          <div class="transport-links" [class.car-first]="q.byCar">
            <a
              class="btn transit-btn"
              [href]="links().bus"
              target="_blank"
              rel="noopener noreferrer"
            >
              <i-co name="bus" [s]="19" />{{
                t("Traseu cu transportul public", "Public transport directions")
              }}
            </a>
            <a
              class="btn brand-uber"
              [href]="links().uber"
              target="_blank"
              rel="noopener noreferrer"
              ><i-co name="car" [s]="21" /> Uber</a
            >
            <a
              class="btn brand-bolt"
              [href]="links().bolt"
              (click)="copyForBolt()"
              target="_blank"
              rel="noopener noreferrer"
            >
              <svg
                width="21"
                height="23"
                viewBox="0 0 24 24"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M14 1 4 14h7l-1 9L21 9h-8Z" /></svg
              >Bolt
            </a>
          </div>
          <button class="copy-place" (click)="ui.copy(links().name)">
            <i-co name="copy" [s]="16" />{{ links().name }}
          </button>
          <small class="trip-tip">{{
            t(
              "Bolt copiază adresa la apăsare. Dacă destinația lipsește, lipește-o în aplicație.",
              "Tapping Bolt copies the address. If the destination is missing, paste it in the app."
            )
          }}</small>
          <details>
            <summary>
              {{ t("Cum calculăm costul", "How we estimate fares") }}
            </summary>
            <p>
              {{
                t(
                  "Estimare pentru tot grupul, de la apartament. Un bilet urban de persoană, fără schimbări. Pentru o mașină Uber (maximum 4 pasageri) calculăm 6 lei + 2,7 lei/km, minimum 12 lei. Bolt standard ia maximum 3 pasageri, iar Bolt XL maximum 6. Recomandăm mașina dacă diferența este de cel mult 3 lei în plus. Verifică traseul și tariful actual în aplicație.",
                  "Group estimate from the apartment. One urban ticket per person, no transfers. An Uber (up to 4 passengers) costs an estimated 6 lei + 2.7 lei/km, minimum 12 lei. Standard Bolt takes up to 3 passengers and Bolt XL up to 6. We suggest a car if it costs at most 3 lei extra. Check current routes and fares in the app."
                )
              }}
            </p>
            <a
              href="https://rat-craiova.ro/tarife"
              target="_blank"
              rel="noopener noreferrer"
              class="link"
              >RAT Craiova</a
            >
          </details>
        </section>
      } @else if (hasTrips()) {
        <button class="btn dark wide" (click)="estimate()">
          <i-co name="route" [s]="18" />{{ t("Estimare cursă", "Ride estimate") }}
        </button>
      }
      }
    </dialog>`,
})
export class Places {
  featured = input(false);
  ui = inject(Ui);
  t = this.ui.t;
  private site = inject(Site);
  say = this.site.say;
  photo = placePhoto;
  items = computed(() => this.site.settings().places);
  cats = placeCategories;
  sheet = viewChild.required<ElementRef<HTMLDialogElement>>("sheet");
  search = signal("");
  category = signal(0);
  people = signal(2);
  index = signal(0);
  picked = computed<Place | undefined>(() => this.items()[this.index()] ?? this.items()[0]);
  hasTrips = computed(() => this.items().some((p) => p.km));
  quote = computed(() => compareTrip(this.picked()?.km ?? 0, this.people()));
  fleet = fleet;
  links = computed(() => {
    const p = this.picked();
    return addresses({ query: p?.query ?? "", name: p ? this.say(p.name) : "", point: p?.point });
  });
  copyForBolt() {
    void navigator.clipboard?.writeText(this.links().name).catch(() => {});
  }
  filtered = computed(() => {
    const q = fold(this.search().trim());
    return this.items().filter(
      (p) =>
        (!this.category() || p.cat === this.category()) &&
        fold([this.say(p.name), this.say(p.note), p.name.ro, p.name.en, p.note.ro, p.note.en, p.query].join(" ")).includes(q),
    );
  });
  select(p: Place) {
    this.index.set(Math.max(0, this.items().indexOf(p)));
    this.sheet().nativeElement.showModal();
    this.sheet().nativeElement.scrollTop = 0;
  }
  estimate() {
    const list = this.items();
    const p = this.picked();
    this.select(p?.km ? p : (list.find((x) => x.km) ?? list[0]));
  }
  backdrop(e: Event) {
    if (e.target === this.sheet().nativeElement) {
      const b = this.sheet().nativeElement.getBoundingClientRect();
      const m = e as MouseEvent;
      if (
        m.clientX < b.left ||
        m.clientX > b.right ||
        m.clientY < b.top ||
        m.clientY > b.bottom
      )
        this.sheet().nativeElement.close();
    }
  }
}
