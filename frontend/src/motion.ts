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
        if (!e.isIntersecting) continue;
        e.target.classList.add("in");
        seen.unobserve(e.target);
      }
    },
    { rootMargin: "0px 0px -8% 0px", threshold: 0.08 },
  );
  const scan = (node: ParentNode) => {
    const list = [
      ...(node instanceof Element && node.matches(reveal) ? [node] : []),
      ...node.querySelectorAll(reveal),
    ];
    const groups = new Map<Element | null, number>();
    for (const el of list) {
      if (el.classList.contains("rv") || el.closest("dialog, .hero")) continue;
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

  // Scroll position drives the hero parallax and the compact header.
  let queued = false;
  const update = () => {
    queued = false;
    const y = window.scrollY;
    root.style.setProperty("--scroll", String(Math.min(y, 1200)));
    root.classList.toggle("scrolled", y > 12);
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
