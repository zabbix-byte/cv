// Local time in Barcelona, so a visitor in another zone sees when a reply is likely.
export function initClock() {
  const clocks = document.querySelectorAll<HTMLElement>("[data-clock]");
  if (!clocks.length) return;
  const format = new Intl.DateTimeFormat("en-GB", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Madrid",
    timeZoneName: "short",
  });
  const tick = () => {
    const now = new Date();
    const text = format.format(now);
    clocks.forEach((el) => {
      el.textContent = text;
      el.setAttribute("datetime", now.toISOString());
    });
  };
  tick();
  // Align to the next minute, then tick once a minute.
  window.setTimeout(() => {
    tick();
    window.setInterval(tick, 60_000);
  }, 60_000 - (Date.now() % 60_000) + 50);
}
