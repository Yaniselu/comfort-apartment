import { Component, inject } from "@angular/core";
import { Ui, Icon } from "./shared";
import { Site } from "./site";

@Component({
  selector: "ca-rules",
  imports: [Icon],
  template: `<section class="rules">
    <h2>{{ t("Regulile apartamentului", "House rules") }}</h2>
    <div class="times">
      <div>
        <i-co name="door" /><span
          >{{ t("Check-in de la", "Check-in from")
          }}<strong>{{ times().checkin }}</strong></span
        >
      </div>
      <div>
        <i-co name="logout" /><span
          >{{ t("Check-out până la", "Check-out by")
          }}<strong>{{ times().checkout }}</strong></span
        >
      </div>
    </div>
    <ul>
      @for (r of site.settings().rules; track $index) {
        <li><i-co [name]="r.icon" [s]="19" />{{ site.say(r.text) }}</li>
      }
    </ul>
  </section>`,
})
export class Rules {
  t = inject(Ui).t;
  site = inject(Site);
  times = this.site.times;
}
