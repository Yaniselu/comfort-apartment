import { Component, inject, signal } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import {
  provideRouter,
  RouterLink,
  RouterLinkActive,
  RouterOutlet,
  withHashLocation,
  withInMemoryScrolling,
  NavigationEnd,
  Router,
} from "@angular/router";
import { Home, Apartment } from "./home";
import { Places } from "./places";
import { Ui, Icon, tabs, booking } from "./shared";

@Component({
  selector: "ca-root",
  imports: [RouterOutlet, RouterLink, RouterLinkActive, Icon],
  template: `
    <div class="wrap">
      <header>
        @if (page() === "/") {
          <div class="greeting">
            {{ t("Bine ai venit!", "Welcome!")
            }}<span class="location"
              ><i-co name="pin" [s]="16" />Craiova,
              {{ t("România", "Romania") }}</span
            >
          </div>
        } @else {
          <a class="brand" routerLink="/"
            ><i-co class="round white" name="back" /><span
              >Comfort Apartment<small
                >Craiova, {{ t("România", "Romania") }}</small
              ></span
            ></a
          >
        }
        <div class="tools">
          <button
            class="btn white language"
            (click)="locale.showModal()"
            [attr.aria-label]="t('Limbă', 'Language')"
          >
            <i-co name="globe" [s]="19" />{{ t("RO", "EN")
            }}<i-co name="down" [s]="15" />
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
      <main><router-outlet /></main>
      <footer>
        <span>© Comfort Apartment</span>
        <a routerLink="/legal">{{
          t("Confidențialitate și termeni", "Privacy & terms")
        }}</a>
        <a routerLink="/admin">{{ t("Administrare", "Admin") }}</a>
      </footer>
    </div>
    <nav [attr.aria-label]="t('Navigare principală', 'Main navigation')">
      @for (tab of tabs; track tab.path) {
        <a
          [routerLink]="tab.path"
          routerLinkActive="active"
          ariaCurrentWhenActive="page"
          [routerLinkActiveOptions]="{ exact: true }"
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
      @for (en of [false, true]; track en) {
        <button class="line" (click)="changeLanguage(en); locale.close()">
          {{ en ? "English" : "Română" }}
          @if (ui.en() === en) {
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
          ><strong>{{
            t("Ai primit codul de acces?", "Got your access code?")
          }}</strong
          ><small>{{
            t(
              "Deschide ghidul de check-in în perioada sejurului.",
              "Open the check-in guide during your stay."
            )
          }}</small></span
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
  t = this.ui.t;
  tabs = tabs;
  booking = booking;
  page = signal("/");
  unread = signal(true);
  constructor() {
    inject(Router).events.subscribe((e) => {
      if (e instanceof NavigationEnd) {
        this.page.set(e.urlAfterRedirects.split("?")[0]);
        document.title =
          (tabs.find((x) => x.path === this.page())?.ro ??
            (this.page() === "/tur" ? "Tur foto" : "Craiova")) +
          " · Comfort Apartment";
      }
    });
  }
  top(path: string) {
    if (path === this.page()) window.scrollTo({ top: 0, behavior: "instant" });
  }
  changeLanguage(en: boolean) {
    this.ui.en.set(en);
    document.documentElement.lang = en ? "en" : "ro";
  }
}
bootstrapApplication(Root, {
  providers: [
    provideRouter(
      [
        { path: "", component: Home },
        {
          path: "tur",
          loadComponent: () => import("./tour").then((m) => m.Tour),
        },
        { path: "apartament", component: Apartment },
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
        {
          path: "legal",
          loadComponent: () => import("./info").then((m) => m.Legal),
        },
        { path: "**", redirectTo: "" },
      ],
      withHashLocation(),
      withInMemoryScrolling({ scrollPositionRestoration: "top" }),
    ),
  ],
});
