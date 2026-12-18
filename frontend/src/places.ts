import {
  Component,
  input,
  computed,
  inject,
  signal,
  viewChild,
  ElementRef,
} from "@angular/core";
import { RouterLink } from "@angular/router";
import { FormsModule } from "@angular/forms";
import { Ui, Icon, IconName, MapLinks } from "./shared";

const categories = [
  ["Toate", "All"],
  ["De vizitat", "Sights"],
  ["Shopping", "Shopping"],
  ["Restaurante", "Restaurants"],
  ["Sănătate", "Health"],
  ["Transport", "Transport"],
];
type Place = {
  ro: string;
  en: string;
  query: string;
  cat: number;
  icon: IconName;
  km: number;
  photo?: string;
  note: string;
  english: string;
};
export const places: Place[] = [
  {
    ro: "Centrul Vechi",
    en: "Old Town",
    query: "Strada Frații Buzești",
    cat: 1,
    icon: "museum",
    km: 3,
    photo: "centre",
    note: "Străduțe pietonale, cafenele și terase",
    english: "Pedestrian streets, cafés and terraces",
  },
  {
    ro: "Parcul Romanescu",
    en: "Romanescu Park",
    query: "Parcul Nicolae Romanescu, intrarea principală",
    cat: 1,
    icon: "park",
    km: 2,
    photo: "park",
    note: "Parcul Nicolae Romanescu · Lacul și podul suspendat",
    english: "Nicolae Romanescu Park · Lake and suspension bridge",
  },
  {
    ro: "Muzeul de Artă",
    en: "Art Museum",
    query: "Muzeul de Artă Craiova",
    cat: 1,
    icon: "museum",
    km: 3,
    photo: "museum",
    note: "Palatul Jean Mihail și lucrări de Brâncuși",
    english: "Jean Mihail Palace and works by Brâncuși",
  },
  {
    ro: "Piața Mihai Viteazul",
    en: "Mihai Viteazul Square",
    query: "Piața Mihai Viteazul",
    cat: 1,
    icon: "pin",
    km: 3,
    photo: "square",
    note: "Centrul orașului și Târgul de Crăciun, iarna",
    english: "City centre and the winter Christmas market",
  },
  {
    ro: "Strada Lipscani",
    en: "Lipscani Street",
    query: "Strada Lipscani",
    cat: 1,
    icon: "pin",
    km: 3,
    photo: "street",
    note: "Plimbare prin centrul istoric",
    english: "Old town promenade",
  },
  {
    ro: "Grădina Botanică",
    en: "Botanical Garden",
    query: "Grădina Botanică Alexandru Buia",
    cat: 1,
    icon: "park",
    km: 4,
    note: "Grădina Botanică „Alexandru Buia”",
    english: "Alexandru Buia Botanical Garden",
  },
  {
    ro: "Electroputere Mall",
    en: "Electroputere Mall",
    query: "Electroputere Mall, Calea București",
    cat: 2,
    icon: "shopping",
    km: 6,
    note: "Magazine și restaurante pe Calea București",
    english: "Shops and dining on Calea București",
  },
  {
    ro: "Promenada Craiova",
    en: "Promenada Craiova",
    query: "Promenada Mall Craiova, Calea Severinului",
    cat: 2,
    icon: "shopping",
    km: 6,
    note: "Mall pe Calea Severinului",
    english: "Shopping mall on Calea Severinului",
  },
  {
    ro: "Craft",
    en: "Craft",
    query: "Craft Pub Craiova",
    cat: 3,
    icon: "food",
    km: 3,
    note: "Pub și restaurant în centru",
    english: "Central pub and restaurant",
  },
  {
    ro: "Restaurant Epoca",
    en: "Epoca Restaurant",
    query: "Epoca Steak House & Wine Bar",
    cat: 3,
    icon: "food",
    km: 3,
    note: "Steakhouse și vinuri",
    english: "Steakhouse and wine bar",
  },
  {
    ro: "Casa Ghincea",
    en: "Casa Ghincea",
    query: "Restaurant Casa Ghincea",
    cat: 3,
    icon: "food",
    km: 3,
    note: "Preparate românești",
    english: "Romanian cuisine",
  },
  {
    ro: "Spitalul Județean de Urgență",
    en: "County Emergency Hospital",
    query: "UPU Spitalul Clinic Județean de Urgență Craiova, Strada Tabaci 1",
    cat: 4,
    icon: "hospital",
    km: 2,
    note: "UPU · Strada Tabaci 1",
    english: "Emergency department · Strada Tabaci 1",
  },
  {
    ro: "Spitalul Filantropia",
    en: "Filantropia Hospital",
    query: "Spitalul Clinic Municipal Filantropia Craiova",
    cat: 4,
    icon: "hospital",
    km: 4,
    note: "Spital clinic municipal",
    english: "Municipal hospital",
  },
  {
    ro: "Farmacii deschise acum",
    en: "Open pharmacies",
    query: "Farmacii deschise acum",
    cat: 4,
    icon: "pill",
    km: 2,
    note: "Caută în hartă și confirmă telefonic programul",
    english: "Search the map and call to confirm opening hours",
  },
  {
    ro: "Farmacia Dr. Max",
    en: "Dr. Max pharmacy",
    query: "Farmacia Dr Max Electroputere Mall",
    cat: 4,
    icon: "pill",
    km: 6,
    note: "Electroputere Mall · Verifică programul",
    english: "Electroputere Mall · Check opening hours",
  },
  {
    ro: "Gara Craiova",
    en: "Craiova railway station",
    query: "Gara Craiova",
    cat: 5,
    icon: "train",
    km: 5,
    note: "Trenuri regionale și interurbane",
    english: "Regional and intercity trains",
  },
  {
    ro: "Aeroportul Craiova",
    en: "Craiova Airport",
    query: "Aeroportul Internațional Craiova",
    cat: 5,
    icon: "plane",
    km: 11,
    note: "Terminal pasageri · CRA",
    english: "Passenger terminal · CRA",
  },
];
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
        @for (p of items.slice(0, 4); track p.ro) {
          <button class="city-card" (click)="select(p)">
            <img [src]="'/images/' + p.photo + '.webp'" [alt]="t(p.ro, p.en)" />
            <i-co name="up" class="round glass" [s]="19" />
            <strong>{{ t(p.ro, p.en) }}</strong>
          </button>
        }
      </div>
    } @else {
      <div class="section-title">
        <h1>{{ t("Locuri utile", "Useful places") }}</h1>
        <button class="btn dark" (click)="estimate()">
          <i-co name="car" [s]="18" />Bolt & Uber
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
        @for (p of filtered(); track p.ro) {
          <button class="place panel" (click)="select(p)">
            @if (p.photo) {
              <img [src]="'/images/' + p.photo + '.webp'" alt="" />
            } @else {
              <i-co [name]="p.icon" class="tile" [s]="25" />
            }
            <span
              ><strong>{{ t(p.ro, p.en) }}</strong
              ><small>{{ t(p.note, p.english) }}</small></span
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
    <dialog #sheet (click)="backdrop($event)" aria-labelledby="dest-title">
      <button
        class="round white close"
        [attr.aria-label]="t('Închide', 'Close')"
        (click)="sheet.close()"
      >
        <i-co name="x" />
      </button>
      @if (picked(); as p) {
        @if (p.photo) {
          <img
            class="cover"
            [src]="'/images/' + p.photo + '.webp'"
            [alt]="t(p.ro, p.en)"
          />
        }
        <h2 id="dest-title">{{ t(p.ro, p.en) }}</h2>
        <p>{{ t(p.note, p.english) }}</p>
        <map-links [query]="p.query" />
        <hr />
      } @else {
        <h2 id="dest-title">Bolt & Uber</h2>
      }
      <h3>{{ t("Estimare cursă", "Ride estimate") }}</h3>
      <div class="line">
        <span>{{ t("Pasageri", "Passengers") }}</span>
        <div class="counter">
          <button
            class="round white"
            aria-label="−"
            (click)="people.set(people() - 1)"
            [disabled]="people() <= 1"
          >
            <i-co name="minus" [s]="16" /></button
          >{{ people()
          }}<button
            class="round white"
            aria-label="+"
            (click)="people.set(people() + 1)"
            [disabled]="people() >= 20"
          >
            <i-co name="plus" [s]="16" />
          </button>
        </div>
      </div>
      <label class="line"
        >{{ t("Traseu estimat", "Estimated route")
        }}<span
          ><input
            type="number"
            min="1"
            max="60"
            [ngModel]="km()"
            (ngModelChange)="km.set($event)"
            class="short"
          />
          km</span
        ></label
      >
      @if (km() >= 1 && km() <= 60) {
        <div class="quote" aria-live="polite">
          <strong
            >{{ cars() }}
            {{ cars() === 1 ? t("mașină", "car") : t("mașini", "cars") }} ·
            {{ cost(false) }}–{{ cost(true) }} lei</strong
          >
          <small>{{
            t(
              "Total estimat pentru tot grupul",
              "Estimate for the entire group"
            )
          }}</small>
        </div>
        <p>
          {{
            t(
              "Bolt standard și UberX au în general până la 4 pasageri pe mașină. Verifică locurile și spațiul pentru bagaje în aplicație.",
              "Standard Bolt and UberX typically seat up to 4 passengers. Check seats and luggage space in the app."
            )
          }}
        </p>
        <small>{{
          t(
            "Buget orientativ pe mașină pentru ambele servicii, 6–10 lei + 2–4 lei/km, minim 12–18 lei. Distanța este aproximativă. Tarifele reale depind de trafic și cerere.",
            "Budget per car for either service, 6–10 lei + 2–4 lei/km, minimum 12–18 lei. Estimated distance. Actual fares vary with traffic and demand."
          )
        }}</small>
      } @else {
        <p role="alert">
          {{ t("Introdu între 1 și 60 km.", "Enter 1 to 60 km.") }}
        </p>
      }
      <div class="pair">
        <a
          class="btn white"
          href="https://bolt.eu/ro-ro/cities/craiova/"
          target="_blank"
          rel="noopener noreferrer"
          >Bolt <i-co name="up" [s]="17" /></a
        ><a
          class="btn white"
          href="https://m.uber.com/"
          target="_blank"
          rel="noopener noreferrer"
          >Uber <i-co name="up" [s]="17"
        /></a>
      </div>
    </dialog>`,
})
export class Places {
  featured = input(false);
  t = inject(Ui).t;
  items = places;
  cats = categories;
  sheet = viewChild.required<ElementRef<HTMLDialogElement>>("sheet");
  search = signal("");
  category = signal(0);
  people = signal(2);
  km = signal(3);
  picked = signal<Place | null>(null);
  cars = computed(() => Math.ceil(this.people() / 4));
  filtered = computed(() =>
    places.filter(
      (p) =>
        (!this.category() || p.cat === this.category()) &&
        fold(
          this.t(p.ro, p.en) +
            " " +
            this.t(p.note, p.english) +
            " " +
            p.ro +
            " " +
            p.en +
            " " +
            p.query +
            " " +
            p.note +
            " " +
            p.english,
        ).includes(fold(this.search().trim())),
    ),
  );
  select(p: Place | null) {
    this.picked.set(p);
    this.km.set(p?.km ?? 3);
    this.sheet().nativeElement.showModal();
    this.sheet().nativeElement.scrollTop = 0;
  }
  estimate() {
    this.select(null);
  }
  cost(high: boolean) {
    return (
      this.cars() *
      Math.ceil(
        high
          ? Math.max(18, 10 + 4 * this.km())
          : Math.max(12, 6 + 2 * this.km()),
      )
    );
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
