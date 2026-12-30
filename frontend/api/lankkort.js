import { SITE_URL, applyPageMetadata } from "../src/utils/pageHead.js";
import { getStudioShareImage } from "../src/utils/studioShareImage.js";

/**
 * Länkkortet för kundens personliga länkar (/betala/:token och /tid/:token).
 *
 * Sidorna är samma statiska fil för alla studior, och apparna som ritar
 * förhandsvisningen kör inte JavaScript. Därför skickar vercel.json just de
 * apparna hit (user-agent), och här slås studion upp. Kunderna får den statiska
 * filen som förut: en betalning hänger aldrig på den här funktionen.
 *
 * Kortet syns för alla i chatten där länken hamnar: bara studions namn och
 * bild, aldrig kundens namn, tiden eller beloppet.
 */
const PAGES = {
  betala: {
    apiPath: "payment-links",
    sv: { title: "Betala din bokning hos", description: "Betala förskottet för din bokade tid." },
    en: { title: "Pay for your booking at", description: "Pay the advance payment for your booked appointment." }
  },
  tid: {
    apiPath: "slot-offers",
    sv: { title: "En tid har blivit ledig hos", description: "Tacka ja till en tid som blivit ledig." },
    en: { title: "An appointment is available at", description: "Accept an appointment that has just become available." }
  }
};

// Apparna väntar bara några sekunder på ett kort.
const TIMEOUT_MS = 4000;

async function fetchData(path) {
  try {
    const response = await fetch(`${SITE_URL}/api/public/${path}`, {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(TIMEOUT_MS)
    });
    if (!response.ok) return null;
    return (await response.json())?.data ?? null;
  } catch {
    return null;
  }
}

/** Betallänken anger studions slug, tidserbjudandet bara namnet. */
function findStudio(studios, { slug, name }) {
  const matches = (Array.isArray(studios) ? studios : []).filter((studio) =>
    slug ? studio?.slug === slug : studio?.name === name
  );
  return matches.length === 1 ? matches[0] : null;
}

async function buildMetadata(pageName, token, urlLanguage) {
  const page = PAGES[pageName];
  if (!/^[A-Za-z0-9_-]{16,64}$/.test(token)) return null;

  const [link, studios] = await Promise.all([fetchData(`${page.apiPath}/${token}`), fetchData("studios")]);
  const name = link?.studio?.name || link?.studioName;
  if (!name) return null;

  const language = urlLanguage === "en" || link.language === "en" ? "en" : "sv";
  const text = page[language];
  const studio = findStudio(studios, { slug: link.studio?.slug, name });

  return {
    title: `${text.title} ${name}`,
    description: text.description,
    image: getStudioShareImage(studio?.slug, studio || link.studio, language, pageName) || "",
    noIndex: true
  };
}

export default async function handler(request, response) {
  const query = request.query || {};
  const pageName = Object.hasOwn(PAGES, String(query.page)) ? String(query.page) : "betala";

  const [shell, metadata] = await Promise.all([
    fetch(`${SITE_URL}/${pageName}.html`, { signal: AbortSignal.timeout(TIMEOUT_MS) }).then((result) => {
      if (!result.ok) throw new Error(`HTTP ${result.status}`);
      return result.text();
    }),
    buildMetadata(pageName, String(query.token || ""), String(query.lang || ""))
  ]);

  response.setHeader("Content-Type", "text/html; charset=utf-8");
  response.setHeader("Cache-Control", "private, no-store");
  // Okänd länk: sidans neutrala kort, utan studio.
  response.status(200).send(applyPageMetadata(shell, metadata));
}
