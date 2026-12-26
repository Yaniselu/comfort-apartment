import { Component, inject, signal, effect, computed } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import {
  provideRouter,
  RouterLink,
  RouterOutlet,
  withInMemoryScrolling,
  NavigationEnd,
  Router,
} from "@angular/router";
import { Home } from "./home";
import { Places } from "./places";
import { Ui, Icon, tabs, languages } from "./shared";
import { Site, photoUrl } from "./site";
import { updateHead } from "./seo";
import { Assistant } from "./assistant";
import { startMotion } from "./motion";

@Component({
  selector: "ca-root",
  imports: [RouterOutlet, RouterLink, Icon, Assistant],
  template: `
    <div class="wrap">
      <header>
        <a class="wordmark" routerLink="/" (click)="top('/')">
          <img src="/logo.svg?v=1" width="44" height="44" alt="" />
          <span
            >Comfort Apartment<small
              >Craiova, {{ t("România", "Romania") }}</small
            ></span
          >
        </a>
        <nav
          class="desktop-nav"
          [attr.aria-label]="t('Navigare principală', 'Main navigation')"
        >
          @for (link of desktop; track link.path) {
            <a
              [routerLink]="link.path"
              (click)="top(link.path)"
              [class.active]="page() === link.path"
              [attr.aria-current]="page() === link.path ? 'page' : null"
              >{{ t(link.ro, link.en) }}</a
            >
          }
        </nav>
        <div class="tools">
          <a
            class="btn book-top"
            [href]="ui.booking()"
            target="_blank"
            rel="noopener noreferrer"
            ><i-co name="calendar" [s]="16" />{{ t("Rezervă", "Book") }}</a
          >
          <button
            class="btn white language"
            (click)="locale.showModal()"
            [attr.aria-label]="t('Limbă', 'Language')"
          >
            <img
              class="flag"
              [src]="'/flags/' + ui.current().flag + '.svg'"
              alt=""
            />
            {{ ui.lang().toUpperCase() }}<i-co name="down" [s]="15" />
          </button>
          <button
            class="round white theme-toggle"
            [attr.aria-label]="
              ui.theme() === 'dark'
                ? t('Mod luminos', 'Light mode')
                : t('Mod întunecat', 'Dark mode')
            "
            (click)="ui.toggleTheme()"
          >
            @for (k of [ui.theme()]; track k) {
              <i-co [name]="k === 'dark' ? 'sun' : 'moon'" [s]="20" />
            }
          </button>
          <button
            class="round white"
            [class.unread]="unread()"
            [attr.aria-label]="t('Notificări', 'Notifications')"
            (click)="alerts.showModal(); unread.set(false)"
          >
            <i-co name="bell" [s]="22" />
          </button>
        </div>
      </header>
      @if (ui.notice()) {
        <aside
          class="consent"
          [class.embedded]="page() !== '/' && !ui.requested()"
          [class.automatic]="!ui.requested()"
          [attr.aria-label]="t('Setări cookie-uri', 'Cookie settings')"
        >
          <i-co name="shield" [s]="25" />
          <div>
            <strong>{{
              t("Cookie-uri și preferințe", "Cookies & preferences")
            }}</strong>
            <p>
              {{
                t(
                  "Fără reclame sau analiză de trafic. Cu acordul tău, memorăm limba pe acest dispozitiv timp de 180 de zile.",
                  "No ads or analytics. With your permission, we remember your language on this device for 180 days."
                )
              }}
              <a
                routerLink="/confidentialitate"
                (click)="ui.notice.set(false)"
                >{{ t("Detalii", "Details") }}</a
              >
            </p>
          </div>
          <div class="choices">
            <button class="btn" (click)="ui.choose(false)">
              {{ t("Doar necesare", "Essential only") }}
            </button>
            <button class="btn" (click)="ui.choose(true)">
              {{ t("Memorează limba", "Remember language") }}
            </button>
          </div>
        </aside>
      }
      @if (stale()) {
        <button class="update-bar" (click)="reload()">
          {{
            t("Versiune nouă · Reîncarcă", "New version · Reload")
          }}
        </button>
      }
      <main><router-outlet /></main>
      @if (page() !== "/admin" && !ui.notice()) {
        <ca-assistant />
      }
      <footer>
        <div class="foot-top">
          <small>© {{ year }} Comfort Apartment · Craiova</small>
          <div class="foot-links">
            <a routerLink="/termeni">{{
              t("Termeni și condiții", "Terms and conditions")
            }}</a>
            <a routerLink="/confidentialitate">{{
              t("Politica de confidențialitate", "Privacy policy")
            }}</a>
            <button type="button" (click)="ui.preferences()">
              {{ t("Setări cookie-uri", "Cookie settings") }}
            </button>
          </div>
        </div>
      </footer>
    </div>
    <nav
      class="phone-nav"
      [attr.aria-label]="t('Navigare principală', 'Main navigation')"
    >
      @for (tab of tabs; track tab.path) {
        <a
          [routerLink]="tab.path"
          [class.active]="page() === tab.path"
          [attr.aria-current]="page() === tab.path ? 'page' : null"
          [class.key]="tab.icon === 'key'"
          [attr.aria-label]="t(tab.ro, tab.en)"
          (click)="top(tab.path)"
        >
          <i-co [name]="tab.icon" [s]="tab.icon === 'key' ? 28 : 24" />
          <span>{{ t(tab.ro, tab.en) }}</span>
        </a>
      }
    </nav>
    <dialog #locale class="compact">
      <button
        class="round white close"
        [attr.aria-label]="t('Închide', 'Close')"
        (click)="locale.close()"
      >
        <i-co name="x" />
      </button>
      <h2>{{ t("Limbă", "Language") }}</h2>
      @for (l of languages; track l.code) {
        <button
          class="line lang-option"
          (click)="ui.switchLocale(l.code); locale.close()"
          [attr.aria-pressed]="l.code === ui.lang()"
        >
          <img class="flag" [src]="'/flags/' + l.flag + '.svg'" alt="" />
          <span [attr.lang]="l.code === 'sr' ? 'sr-Latn' : l.code">{{
            l.name
          }}</span>
          @if (ui.lang() === l.code) {
            <i-co name="check" />
          }
        </button>
      }
    </dialog>
    <dialog #alerts>
      <button
        class="round white close"
        [attr.aria-label]="t('Închide', 'Close')"
        (click)="alerts.close()"
      >
        <i-co name="x" />
      </button>
      <h2>{{ t("Notificări", "Notifications") }}</h2>
      <a routerLink="/check-in" class="notice" (click)="alerts.close()"
        ><i-co name="key" class="tile" /><span
          ><strong>{{ t("Regulile apartamentului", "House rules") }}</strong
          ><small
            >{{ t("Check-in de la", "Check-in from") }} {{ site.times().checkin }} ·
            {{ t("Check-out până la", "Check-out by") }} {{ site.times().checkout }}</small
          ></span
        ></a
      >
      <a routerLink="/info" class="notice" (click)="alerts.close()"
        ><i-co name="info" class="tile" /><span
          ><strong>{{ t("Ghidul orașului", "City guide") }}</strong
          ><small>{{
            t(
              "Vezi evenimentele și numerele utile din Craiova.",
              "See Craiova events and useful numbers."
            )
          }}</small></span
        ></a
      >
    </dialog>
    @if (ui.toast()) {
      <div class="toast" role="status">{{ ui.toast() }}</div>
    }
  `,
})
class Root {
  ui = inject(Ui);
  site = inject(Site);
  t = this.ui.t;
  tabs = tabs;
  page = signal("/");
  unread = signal(true);
  desktop = tabs;
  languages = languages;
  year = new Date().getFullYear();
  title = computed(() => {
    const item = this.desktop.find((l) => l.path === this.page());
    if (item) return this.t(item.ro, item.en);
    if (this.page() === "/admin") return this.t("Administrare", "Admin");
    if (this.page() === "/termeni")
      return this.t("Termeni și condiții", "Terms and conditions");
    if (this.page() === "/confidentialitate")
      return this.t("Politica de confidențialitate", "Privacy policy");
    return "404";
  });
  constructor() {
    effect(() => {
      updateHead(this.page(), this.ui.lang(), this.t, this.site.say, this.site.settings());
    });
    inject(Router).events.subscribe((e) => {
      if (e instanceof NavigationEnd) {
        this.page.set(e.urlAfterRedirects.split("?")[0]);
        this.refresh();
        void this.check();
      }
    });
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) void this.check();
    });
  }
  // A tab left open for days keeps the old code, which may not understand
  // newer data. Check for a newer build when the tab comes back and reload
  // on a safe moment: never while the host is signed in or a guest has the
  // guide open, because that state lives only in memory. Then a small bar
  // offers the reload instead.
  private build =
    document.querySelector<HTMLScriptElement>('script[src*="main-"]')?.getAttribute("src") ?? "";
  stale = signal(false);
  private checked = Date.now();
  private async check() {
    if (!this.build || this.stale() || Date.now() - this.checked < 60_000) return;
    this.checked = Date.now();
    try {
      const html = await (await fetch("/", { cache: "no-store" })).text();
      const now = html.match(/main-[A-Za-z0-9]+\.js/)?.[0];
      if (now && !this.build.endsWith(now)) this.stale.set(true);
    } catch {
      return;
    }
    this.refresh();
  }
  reload() {
    location.reload();
  }
  private refresh() {
    // Reloading is safe unless the host is signed in or a guest has the
    // guide unlocked: both live only in memory.
    if (!this.stale() || document.querySelector(".admin .codes, .guide-hero"))
      return;
    location.reload();
  }
  top(path: string) {
    if (path === this.page()) window.scrollTo({ top: 0, behavior: "instant" });
  }
}
@Component({
  imports: [RouterLink, Icon],
  template: `<section class="missing">
    <div>
      <strong>404</strong>
      <h1>{{ t("Pagina nu a fost găsită", "Page not found") }}</h1>
      <div class="pair">
        <a class="btn dark" routerLink="/"
          ><i-co name="house" [s]="18" />{{ t("Acasă", "Home") }}</a
        >
        <a class="btn white" routerLink="/apartament"
          ><i-co name="images" [s]="18" />{{ t("Galerie", "Gallery") }}</a
        >
      </div>
    </div>
    <img [src]="photo()" alt="" />
  </section>`,
})
class NotFound {
  t = inject(Ui).t;
  private site = inject(Site);
  photo = computed(() => photoUrl(this.site.settings().missingPhoto));
}

// Links from before the site had real addresses (/#/check-in, sent to
// guests on WhatsApp) open the same page at its new address.
const legacy = location.hash.match(/^#(\/[^#]*)/);
if (legacy) history.replaceState(null, "", legacy[1]);
// The ready-made page files (/apartament.html) open at their clean address.
else if (/^\/[a-z-]+\.html$/.test(location.pathname) && location.pathname !== "/404.html")
  history.replaceState(null, "", location.pathname.replace(/(index)?\.html$/, "") + location.search);
bootstrapApplication(Root, {
  providers: [
    provideRouter(
      [
        { path: "", component: Home },
        { path: "index.html", redirectTo: "", pathMatch: "full" },
        { path: "tur", redirectTo: "apartament", pathMatch: "full" },
        {
          path: "apartament",
          loadComponent: () => import("./apartment").then((m) => m.Apartment),
        },
        { path: "locatii", component: Places },
        {
          path: "check-in",
          loadComponent: () => import("./access").then((m) => m.CheckIn),
        },
        {
          path: "admin",
          loadComponent: () => import("./access").then((m) => m.Admin),
        },
        {
          path: "info",
          loadComponent: () => import("./info").then((m) => m.Info),
        },
        { path: "legal", redirectTo: "confidentialitate", pathMatch: "full" },
        {
          path: "termeni",
          loadComponent: () => import("./info").then((m) => m.Terms),
        },
        {
          path: "confidentialitate",
          loadComponent: () => import("./info").then((m) => m.Legal),
        },
        { path: "**", component: NotFound },
      ],
      withInMemoryScrolling({ scrollPositionRestoration: "top" }),
    ),
  ],
}).then((app) => {
  // An old /#/… link opened while the site is already loaded.
  const router = app.injector.get(Router);
  addEventListener("hashchange", () => {
    const old = location.hash.match(/^#(\/[^#]*)/);
    // After the router has handled the same event as a plain hash change.
    if (old) setTimeout(() => void router.navigateByUrl(old[1], { replaceUrl: true }), 50);
  });
  startMotion();
});
