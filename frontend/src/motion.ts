// Site-wide motion: scroll reveals, pointer light on cards, hero parallax and
// header state. Everything is progressive: without JavaScript or with reduced
// motion the content stays fully visible and static.

const reveal = [
  ".section-title",
  ".panel",
  ".city-card",
  ".place",
  ".rules .times > div",
  ".rules li",
  ".shortcuts > a",
  ".thumbs button",
  ".feature-list span",
  ".missing > *",
  "footer .foot-top",
].join(",");
const glow = ".panel, .city-card, .place, .shortcuts > a, .btn.dark";

export function startMotion() {
  const root = document.documentElement;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  if (still.matches || !("IntersectionObserver" in window)) return;
  root.classList.add("motion");

  const seen = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        // Shown as soon as any part is on screen, so a panel taller than the
        // screen appears too, and at once if it is already above the screen
        // (after a jump or a restored scroll position).
        if (!e.isIntersecting && e.boundingClientRect.bottom > 0) continue;
        e.target.classList.add("in");
        seen.unobserve(e.target);
        // In a sideways list (cards you swipe), the cards beside the screen
        // are shown together with the ones on it.
        const row = e.target.parentElement;
        if (row && row.scrollWidth > row.clientWidth + 4)
          for (const el of row.children)
            if (el.classList.contains("rv") && !el.classList.contains("in")) {
              el.classList.add("in");
              seen.unobserve(el);
            }
      }
    },
    { rootMargin: "0px 0px -4% 0px", threshold: 0 },
  );
  const scan = (node: ParentNode) => {
    const list = [
      ...(node instanceof Element && node.matches(reveal) ? [node] : []),
      ...node.querySelectorAll(reveal),
    ];
    const groups = new Map<Element | null, number>();
    for (const el of list) {
      // The admin page is a tool: everything there is shown at once.
      if (el.classList.contains("rv") || el.closest("dialog, .hero, .admin")) continue;
      const order = groups.get(el.parentElement) ?? 0;
      groups.set(el.parentElement, order + 1);
      (el as HTMLElement).style.setProperty("--i", String(Math.min(order, 8)));
      el.classList.add("rv");
      seen.observe(el);
    }
  };
  scan(document.body);
  new MutationObserver((records) => {
    for (const r of records)
      for (const n of r.addedNodes) if (n instanceof Element) scan(n);
  }).observe(document.body, { childList: true, subtree: true });

  // Soft light that follows the pointer over cards and primary buttons.
  document.addEventListener(
    "pointermove",
    (e) => {
      if (e.pointerType !== "mouse") return;
      const el = (e.target as Element | null)?.closest?.(glow) as
        | HTMLElement
        | undefined;
      if (!el) return;
      const box = el.getBoundingClientRect();
      el.style.setProperty("--mx", `${e.clientX - box.left}px`);
      el.style.setProperty("--my", `${e.clientY - box.top}px`);
      if (el.classList.contains("city-card")) {
        const x = (e.clientX - box.left) / box.width - 0.5;
        const y = (e.clientY - box.top) / box.height - 0.5;
        el.style.setProperty("--rx", `${(-y * 7).toFixed(2)}deg`);
        el.style.setProperty("--ry", `${(x * 9).toFixed(2)}deg`);
      }
    },
    { passive: true },
  );
  document.addEventListener(
    "pointerout",
    (e) => {
      const el = (e.target as Element | null)?.closest?.(".city-card") as
        | HTMLElement
        | undefined;
      if (el && !el.contains(e.relatedTarget as Node | null)) {
        el.style.removeProperty("--rx");
        el.style.removeProperty("--ry");
      }
    },
    { passive: true },
  );

  // A soft ripple from the touch point on buttons, and a small confirmation
  // when something is copied. Both use only transform and opacity.
  document.addEventListener(
    "pointerdown",
    (e) => {
      const el = (e.target as Element | null)?.closest?.(".btn, .qa") as
        | HTMLElement
        | undefined;
      if (!el) return;
      const box = el.getBoundingClientRect();
      const size = Math.max(box.width, box.height) * 2.2;
      const dot = document.createElement("span");
      dot.className = "ripple";
      dot.style.cssText = `width:${size}px;height:${size}px;left:${e.clientX - box.left - size / 2}px;top:${e.clientY - box.top - size / 2}px`;
      if (!el.classList.contains("has-ripple")) {
        if (getComputedStyle(el).position === "static")
          el.style.position = "relative";
        el.classList.add("has-ripple");
      }
      el.appendChild(dot);
      dot.addEventListener("animationend", () => dot.remove(), { once: true });
    },
    { passive: true },
  );
  document.addEventListener("click", (e) => {
    const el = (e.target as Element | null)?.closest?.(
      "button.link, .qa-wifi, .copy",
    ) as HTMLElement | undefined;
    if (!el) return;
    el.classList.remove("copied");
    void el.offsetWidth;
    el.classList.add("copied");
    window.setTimeout(() => el.classList.remove("copied"), 1600);
  });

  // Scroll position drives the hero parallax and the compact header. The
  // value lives on the hero element only (never on :root, which would restyle
  // the whole page every frame) and the parallax is skipped on phones.
  const rich = matchMedia("(hover: hover) and (pointer: fine) and (min-width: 761px)");
  let hero: HTMLElement | null = null;
  let last = -1;
  let queued = false;
  let top = false;
  const update = () => {
    queued = false;
    const y = window.scrollY;
    if (top !== y > 12) {
      top = y > 12;
      root.classList.toggle("scrolled", top);
    }
    if (!rich.matches) return;
    if (!hero || !hero.isConnected) hero = document.querySelector(".hero");
    if (!hero) return;
    const v = Math.round(Math.min(y, 1000));
    if (v === last || (v >= 1000 && last >= 1000)) return;
    last = v;
    hero.style.setProperty("--scroll", String(v));
  };
  window.addEventListener(
    "scroll",
    () => {
      if (!queued) {
        queued = true;
        requestAnimationFrame(update);
      }
    },
    { passive: true },
  );
  update();
}
