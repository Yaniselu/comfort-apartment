import {
  Component,
  ElementRef,
  inject,
  signal,
  viewChild,
  afterRenderEffect,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Router } from "@angular/router";
import { Ui, Icon } from "./shared";
import { Site, Text, defaults } from "./site";
import type { Lang, Link, Overrides } from "./brain";

// The knowledge base loads only when someone opens the assistant.
let brain: Promise<typeof import("./brain")> | undefined;
const loadBrain = () => (brain ??= import("./brain"));

type Message = { role: "user" | "assistant"; content: string; links?: Link[] };
type Part = { text: string; href?: string };

// Velosyntech AI: floating assistant for questions about the apartment and
// Craiova. It answers locally from the site's public information (see
// brain.ts); the conversation never leaves the browser.
@Component({
  selector: "ca-assistant",
  imports: [FormsModule, Icon],
  template: `
    @if (!open()) {
      <button
        class="ai-fab"
        (click)="show()"
        [attr.aria-label]="t('Întreabă asistentul', 'Ask the assistant')"
      >
        <img class="ai-logo" src="/velosyntech-ai.png" alt="" width="30" height="30" />
        <span class="ai-fab-label">{{ t("Întreabă", "Ask") }}</span>
      </button>
    } @else {
      <section
        class="ai-panel"
        role="dialog"
        aria-modal="false"
        [attr.aria-label]="'Velosyntech AI'"
        (keydown.escape)="open.set(false)"
      >
        <header class="ai-head">
          <span class="ai-avatar"><img src="/velosyntech-ai.png" alt="" width="30" height="30" /></span>
          <div>
            <strong>Velosyntech AI</strong>
            <small>{{
              t("Despre apartament și Craiova", "About the apartment and Craiova")
            }}</small>
          </div>
          <button
            class="round white ai-close"
            (click)="open.set(false)"
            [attr.aria-label]="t('Închide', 'Close')"
          >
            <i-co name="x" [s]="18" />
          </button>
        </header>
        <div class="ai-list" #list aria-live="polite">
          <div class="ai-msg assistant">
            {{
              t(
                "Bună! Sunt Velosyntech AI, asistentul virtual Comfort Apartment. Te pot ajuta cu informații despre apartament, check-in, transport și locuri de vizitat în Craiova.",
                "Hi! I'm Velosyntech AI, the Comfort Apartment virtual assistant. I can help with the apartment, check-in, getting around and places to visit in Craiova."
              )
            }}
          </div>
          @for (m of messages(); track $index) {
            <div class="ai-msg" [class.user]="m.role === 'user'" [class.assistant]="m.role === 'assistant'">
              @for (p of parts(m.content); track $index) {
                @if (p.href) {
                  <a [href]="p.href" target="_blank" rel="noopener noreferrer">{{ p.text }}</a>
                } @else {
                  {{ p.text }}
                }
              }
              @if (m.links?.length) {
                <span class="ai-links">
                  @for (l of m.links; track l.href) {
                    <a class="ai-link" [href]="l.href" (click)="go($event, l.href)">{{ l.label }}</a>
                  }
                </span>
              }
            </div>
          }
          @if (busy()) {
            <div class="ai-msg assistant ai-typing" [attr.aria-label]="t('Se scrie răspunsul', 'Typing')">
              <span></span><span></span><span></span>
            </div>
          }
          @if (!messages().length || lastUnknown()) {
            <div class="ai-chips">
              @for (q of suggestions; track q[0]) {
                <button class="ai-chip" (click)="send(t(q[0], q[1]))">{{ t(q[0], q[1]) }}</button>
              }
            </div>
          }
        </div>
        <form class="ai-form" (ngSubmit)="send(draft)">
          <textarea
            #input
            name="ai-draft"
            rows="1"
            [(ngModel)]="draft"
            maxlength="600"
            [placeholder]="t('Scrie o întrebare…', 'Type a question…')"
            (keydown.enter)="enter($event)"
            [attr.aria-label]="t('Întrebarea ta', 'Your question')"
          ></textarea>
          <button
            class="ai-send"
            [disabled]="busy() || !draft.trim()"
            [attr.aria-label]="t('Trimite', 'Send')"
          >
            <i-co name="send" [s]="19" />
          </button>
        </form>
        <small class="ai-note">{{
          t(
            "Răspunsuri automate din informațiile site-ului. Pentru rezervare, scrie gazdei pe Booking.com.",
            "Automatic answers from the site's information. For your booking, message the host on Booking.com."
          )
        }}</small>
      </section>
    }
  `,
})
export class Assistant {
  ui = inject(Ui);
  private site = inject(Site);
  private router = inject(Router);
  t = this.ui.t;
  open = signal(false);
  busy = signal(false);
  unknown = signal(false);
  messages = signal<Message[]>([]);
  draft = "";
  list = viewChild<ElementRef<HTMLElement>>("list");
  input = viewChild<ElementRef<HTMLTextAreaElement>>("input");
  suggestions = [
    ["Ce facilități are apartamentul?", "What does the apartment offer?"],
    ["Cum ajung în centrul Craiovei?", "How do I get to the city centre?"],
    ["Ce pot vizita în Craiova?", "What can I visit in Craiova?"],
    ["Unde pot mânca în apropiere?", "Where can I eat nearby?"],
  ];
  constructor() {
    // Keep the newest message in view.
    afterRenderEffect(() => {
      this.messages();
      this.busy();
      const el = this.list()?.nativeElement;
      if (el) el.scrollTop = el.scrollHeight;
    });
  }
  show() {
    this.open.set(true);
    loadBrain();
    // Focusing on phones would pop up the keyboard over the answers.
    if (matchMedia("(hover: hover)").matches)
      setTimeout(() => this.input()?.nativeElement.focus(), 50);
  }
  enter(e: Event) {
    const k = e as KeyboardEvent;
    if (k.shiftKey || k.isComposing) return;
    k.preventDefault();
    this.send(this.draft);
  }
  async send(text: string) {
    const content = text.trim().slice(0, 600);
    if (!content || this.busy()) return;
    this.draft = "";
    const history = [...this.messages(), { role: "user", content } as Message];
    this.messages.set(history);
    this.busy.set(true);
    const { answer } = await loadBrain();
    const reply = answer(content, this.ui.lang() as Lang, this.placeAnswers());
    // A short pause so the reply reads like a reply, not a page jump.
    setTimeout(() => {
      this.messages.set([
        ...history,
        {
          role: "assistant",
          // The answers mention the usual times; show the host's current ones.
          content: reply.text
            .replaceAll("15:00", this.site.times().checkin)
            .replaceAll("11:00", this.site.times().checkout),
          links: reply.links,
        },
      ]);
      this.unknown.set(reply.topic === "unknown");
      this.busy.set(false);
    }, 450 + Math.min(700, reply.text.length * 2));
  }
  // When the host has changed the places, the answers about sights, food,
  // shopping and health list the host's places instead of the built-in text.
  private placeAnswers(): Overrides {
    const list = this.site.settings().places;
    if (JSON.stringify(list) === JSON.stringify(defaults.places)) return {};
    const say = (v: Text, lang: Lang) =>
      v[lang] || (lang === "ro" ? v.ro || v.en : lang === "en" ? v.en || v.ro : this.ui.translate(v.en || v.ro || "", lang)) || "";
    const make = (cat: number, intro: Record<Lang, string>) => (lang: Lang) => {
      const items = list.filter((p) => p.cat === cat);
      if (!items.length) return "";
      const lines = items.slice(0, 8).map((p) => {
        const note = say(p.note, lang);
        return `- ${say(p.name, lang)}${p.km ? ` (${p.km} km)` : ""}${note ? ": " + note : ""}`;
      });
      return [intro[lang], ...lines, outro[lang]].join("\n");
    };
    const outro: Record<Lang, string> = {
      ro: "Pe pagina Locuri utile vezi distanța și costul estimat cu Bolt, Uber sau autobuzul.",
      en: "On the Places page you can see the distance and the estimated cost by Bolt, Uber or bus.",
      bg: "На страницата Полезни места ще видите разстоянието и ориентировъчната цена с Bolt, Uber или автобус.",
      es: "En la página Lugares útiles verás la distancia y el coste estimado en Bolt, Uber o autobús.",
      pt: "Na página Locais úteis vê a distância e o custo estimado de Bolt, Uber ou autocarro.",
      sr: "Na stranici Korisna mesta vidite udaljenost i procenjenu cenu za Bolt, Uber ili autobus.",
      el: "Στη σελίδα Χρήσιμα μέρη θα δείτε την απόσταση και το εκτιμώμενο κόστος με Bolt, Uber ή λεωφορείο.",
    };
    return {
      sights: make(1, {
        ro: "Ce merită văzut în Craiova:", en: "Worth seeing in Craiova:", bg: "Какво да видите в Крайова:",
        es: "Qué ver en Craiova:", pt: "O que ver em Craiova:", sr: "Šta vredi videti u Krajovi:", el: "Τι αξίζει να δείτε στην Κραϊόβα:",
      }),
      shopping: make(2, {
        ro: "Pentru cumpărături:", en: "For shopping:", bg: "За пазаруване:", es: "Para ir de compras:",
        pt: "Para compras:", sr: "Za kupovinu:", el: "Για ψώνια:",
      }),
      food: make(3, {
        ro: "Restaurante recomandate:", en: "Recommended restaurants:", bg: "Препоръчани ресторанти:",
        es: "Restaurantes recomendados:", pt: "Restaurantes recomendados:", sr: "Preporučeni restorani:", el: "Προτεινόμενα εστιατόρια:",
      }),
      health: make(4, {
        ro: "În caz de urgență sună imediat la 112 (ambulanță, poliție, pompieri). Aproape de apartament:",
        en: "In an emergency call 112 right away (ambulance, police, fire). Near the apartment:",
        bg: "При спешен случай звънете веднага на 112 (линейка, полиция, пожарна). Близо до апартамента:",
        es: "En caso de urgencia llama de inmediato al 112 (ambulancia, policía, bomberos). Cerca del apartamento:",
        pt: "Em caso de emergência ligue de imediato para o 112 (ambulância, polícia, bombeiros). Perto do apartamento:",
        sr: "U hitnom slučaju odmah pozovite 112 (hitna pomoć, policija, vatrogasci). Blizu apartmana:",
        el: "Σε έκτακτη ανάγκη καλέστε αμέσως το 112 (ασθενοφόρο, αστυνομία, πυροσβεστική). Κοντά στο διαμέρισμα:",
      }),
    };
  }
  lastUnknown() {
    return this.unknown() && !this.busy();
  }
  // Internal links lead to another page: on phones the sheet would cover it.
  go(e: MouseEvent, href: string) {
    // Let the router open the page without reloading the site.
    if (!(e.ctrlKey || e.metaKey || e.shiftKey || e.button)) {
      e.preventDefault();
      void this.router.navigateByUrl(href);
    }
    if (!matchMedia("(min-width: 761px)").matches) this.open.set(false);
  }
  // Plain text with clickable web links; nothing is rendered as HTML.
  parts(text: string): Part[] {
    const out: Part[] = [];
    let last = 0;
    for (const m of text.matchAll(/https?:\/\/[^\s<>()"']+[^\s<>()"'.,;:!?]/g)) {
      if (m.index! > last) out.push({ text: text.slice(last, m.index) });
      out.push({ text: m[0], href: m[0] });
      last = m.index! + m[0].length;
    }
    if (last < text.length) out.push({ text: text.slice(last) });
    return out;
  }
}
