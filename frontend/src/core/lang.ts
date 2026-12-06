// The language switcher (templates/partials/languages.html). A click keeps the choice in the
// `lang` cookie, so a bare address opens in that language later on too (cv/languages.py).
const YEAR = 60 * 60 * 24 * 365;

export function initLanguage() {
  document.addEventListener("click", (event) => {
    const link = (event.target as Element | null)?.closest<HTMLAnchorElement>("a[data-lang]");
    const lang = link?.dataset.lang;
    if (!lang) return;
    const secure = location.protocol === "https:" ? "; secure" : "";
    document.cookie = `lang=${lang}; path=/; max-age=${YEAR}; samesite=lax${secure}`;
  });
}
