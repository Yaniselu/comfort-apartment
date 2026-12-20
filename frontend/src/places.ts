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
  photo: string;
  point?: string;
  illustrative?: boolean;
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
    point: "44.31539,23.79927",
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
    point: "44.30156,23.79996",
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
    point: "44.31914,23.79509",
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
    point: "44.31798,23.79493",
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
    point: "44.31667,23.79705",
    note: "Plimbare prin centrul istoric",
    english: "Old town promenade",
  },
  {
    ro: "Grădina Botanică",
    en: "Botanical Garden",
    query: "Grădina Botanică Alexandru Buia, Strada Constantin Lecca",
    cat: 1,
    icon: "park",
    km: 4,
    photo: "btg",
    point: "44.32422,23.78638",
    note: "Grădina Botanică „Alexandru Buia”",
    english: "Alexandru Buia Botanical Garden",
  },
  {
    ro: "Electroputere Mall",
    en: "Electroputere Mall",
    query: "Electroputere Mall, Calea București 80",
    cat: 2,
    icon: "shopping",
    km: 6,
    photo: "malla",
    point: "44.31205,23.83232",
    illustrative: true,
    note: "Magazine și restaurante pe Calea București",
    english: "Shops and dining on Calea București",
  },
  {
    ro: "Promenada Craiova",
    en: "Promenada Craiova",
    query: "Promenada Mall, Calea Severinului 61",
    cat: 2,
    icon: "shopping",
    km: 6,
    photo: "mallb",
    point: "44.33075,23.77054",
    illustrative: true,
    note: "Mall pe Calea Severinului",
    english: "Shopping mall on Calea Severinului",
  },
  {
    ro: "Craft",
    en: "Craft",
    query: "CRAFT, Strada Eugeniu Carada 12",
    cat: 3,
    icon: "food",
    km: 3,
    photo: "craft",
    point: "44.31520,23.80211",
    illustrative: true,
    note: "Pub și restaurant în centru",
    english: "Central pub and restaurant",
  },
  {
    ro: "Restaurant Epoca",
    en: "Epoca Restaurant",
    query: "Epoca Steak House & Wine Bar, Strada Alexandru Macedonski 51",
    cat: 3,
    icon: "food",
    km: 3,
    photo: "grill",
    point: "44.31201,23.79991",
    illustrative: true,
    note: "Steakhouse și vinuri",
    english: "Steakhouse and wine bar",
  },
  {
    ro: "Casa Ghincea",
    en: "Casa Ghincea",
    query: "Restaurant Casa Ghincea, Strada Madona Dudu 31",
    cat: 3,
    icon: "food",
    km: 3,
    photo: "soup",
    point: "44.31680,23.79173",
    illustrative: true,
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
    photo: "medical",
    point: "44.30529,23.79205",
    illustrative: true,
    note: "UPU · Strada Tabaci 1",
    english: "Emergency department · Strada Tabaci 1",
  },
  {
    ro: "Spitalul Filantropia",
    en: "Filantropia Hospital",
    query: "Spitalul Clinic Municipal Filantropia, Strada Filantropiei 1",
    cat: 4,
    icon: "hospital",
    km: 4,
    photo: "clinic",
    point: "44.32211,23.79174",
    illustrative: true,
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
    photo: "meds",
    illustrative: true,
    note: "Caută în hartă și confirmă telefonic programul",
    english: "Search the map and call to confirm opening hours",
  },
  {
    ro: "Farmacia Dr. Max",
    en: "Dr. Max pharmacy",
    query: "Farmacia Dr Max Electroputere Mall, Calea București 80",
    cat: 4,
    icon: "pill",
    km: 6,
    photo: "pharmacy",
    point: "44.31212,23.83198",
    illustrative: true,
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
    photo: "rail",
    point: "44.32883,23.81668",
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
    photo: "air",
    point: "44.31881,23.88910",
    illustrative: true,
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
        @for (p of filtered(); track p.ro) {
          <button class="place panel" (click)="select(p)">
            <img loading="lazy" [src]="'/images/' + p.photo + '.webp'" alt="" />
            <span
              ><strong>{{ t(p.ro, p.en) }}</strong
              ><small>{{ t(p.note, p.english) }}</small>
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
      @let p = picked();
      <div class="trip-cover">
        <img [src]="'/images/' + p.photo + '.webp'" alt="" />
        @if (p.illustrative) {
          <span>{{ t("Imagine ilustrativă", "Illustrative photo") }}</span>
        }
      </div>
      <h2 id="dest-title">{{ t(p.ro, p.en) }}</h2>
      <p class="trip-note">{{ t(p.note, p.english) }}</p>
      <map-links [query]="p.query" [point]="p.point" />
      @if (p.point) {
        <section class="trip">
          <h3>{{ t("Estimare cursă", "Ride estimate") }}</h3>
          <label class="dest-picker">
            {{ t("Destinație", "Destination") }}
            <select [ngModel]="p.photo" (ngModelChange)="choose($event)">
              @for (d of options; track d.photo) {
                <option [value]="d.photo">{{ t(d.ro, d.en) }}</option>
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
            <a
              class="btn brand-uber"
              [href]="links().uber"
              target="_blank"
              rel="noopener noreferrer"
              ><i-co name="car" [s]="21" /> Uber</a
            >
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
      } @else {
        <button class="btn dark wide" (click)="choose('pharmacy')">
          {{ t("Farmacia Dr. Max", "Dr. Max pharmacy") }} ·
          {{ t("Estimare cursă", "Ride estimate") }}
        </button>
      }
    </dialog>`,
})
export class Places {
  featured = input(false);
  ui = inject(Ui);
  t = this.ui.t;
  items = places;
  options = places.filter((p) => p.point);
  cats = categories;
  sheet = viewChild.required<ElementRef<HTMLDialogElement>>("sheet");
  search = signal("");
  category = signal(0);
  people = signal(2);
  picked = signal<Place>(places[0]);
  quote = computed(() => compareTrip(this.picked().km, this.people()));
  fleet = fleet;
  links = computed(() => addresses(this.picked()));
  copyForBolt() {
    void navigator.clipboard?.writeText(this.links().name).catch(() => {});
  }
  choose(value: string) {
    this.picked.set(this.options.find((p) => p.photo === value) ?? places[0]);
  }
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
  select(p: Place) {
    this.picked.set(p);

    this.sheet().nativeElement.showModal();
    this.sheet().nativeElement.scrollTop = 0;
  }
  estimate() {
    this.select(this.picked().point ? this.picked() : this.options[0]);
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
