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
      <li>
        <i-co name="ban" [s]="19" />{{ t("Fără petreceri.", "No parties.") }}
      </li>
      <li>
        <i-co name="cigarette" [s]="19" />{{
          t(
            "Fumatul este permis doar pe balcon.",
            "Smoking is allowed only on the balcony."
          )
        }}
      </li>
      <li>
        <i-co name="pet" [s]="19" />{{
          t("Nu sunt permise animalele de companie.", "No pets allowed.")
        }}
      </li>
    </ul>
  </section>`,
})
export class Rules {
  t = inject(Ui).t;
  times = inject(Site).times;
}
