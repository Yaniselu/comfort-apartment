import {
  Component,
  ElementRef,
  inject,
  signal,
  viewChild,
  afterRenderEffect,
} from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Ui, Icon } from "./shared";

type Message = { role: "user" | "assistant"; content: string };
type Part = { text: string; href?: string };

// Floating assistant for questions about the apartment and Craiova. The
// conversation stays in memory only and goes to our own /api/chat.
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
        <i-co name="sparkles" [s]="24" />
        <span class="ai-fab-label">{{ t("Întreabă", "Ask") }}</span>
      </button>
    } @else {
      <section
        class="ai-panel"
        role="dialog"
        aria-modal="false"
        [attr.aria-label]="t('Asistent Comfort', 'Comfort assistant')"
        (keydown.escape)="open.set(false)"
      >
        <header class="ai-head">
          <span class="ai-avatar"><i-co name="sparkles" [s]="20" /></span>
          <div>
            <strong>{{ t("Asistent Comfort", "Comfort assistant") }}</strong>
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
                "Bună! Sunt asistentul virtual Comfort Apartment. Te pot ajuta cu informații despre apartament, check-in, transport și locuri de vizitat în Craiova.",
                "Hi! I'm the Comfort Apartment virtual assistant. I can help with the apartment, check-in, getting around and places to visit in Craiova."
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
            </div>
          }
          @if (busy()) {
            <div class="ai-msg assistant ai-typing" [attr.aria-label]="t('Se scrie răspunsul', 'Typing')">
              <span></span><span></span><span></span>
            </div>
          }
          @if (error()) {
            <div class="ai-error" role="alert">{{ error() }}</div>
          }
          @if (!messages().length) {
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
            "Răspunsuri generate de AI; pot conține erori. Nu trimite date personale.",
            "AI-generated answers may contain mistakes. Please don't share personal data."
          )
        }}</small>
      </section>
    }
  `,
})
export class Assistant {
  ui = inject(Ui);
  t = this.ui.t;
  open = signal(false);
  busy = signal(false);
  error = signal("");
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
    this.error.set("");
    const history = [...this.messages(), { role: "user", content } as Message];
    this.messages.set(history);
    this.busy.set(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Comfort": "1" },
        body: JSON.stringify({ messages: history.slice(-12), lang: this.ui.lang() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.reply) throw res.status;
      this.messages.set([...history, { role: "assistant", content: data.reply }]);
    } catch (e) {
      this.error.set(
        e === 429
          ? this.t(
              "Prea multe întrebări într-un minut. Încearcă din nou puțin mai târziu.",
              "Too many questions in a minute. Please try again shortly.",
            )
          : this.t(
              "Asistentul nu este disponibil acum. Vezi pagina Informații sau scrie gazdei pe Booking.com.",
              "The assistant is unavailable right now. See the Information page or message the host on Booking.com.",
            ),
      );
    } finally {
      this.busy.set(false);
    }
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
