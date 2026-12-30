/**
 * Bilden som visas när någon skickar en studios länk. Egen modul utan
 * bildimporter: api/lankkort.js läser den också.
 *
 * Filerna ligger i public/, heter og-*.jpg och är 1200×630. Håll dem under
 * 300 kB (WhatsApp hoppar över tunga bilder), och logga och text inom de
 * mittersta 630 px, för en del appar beskär till en kvadrat. Byt filnamn när
 * bilden byts: Facebook m.fl. sparar den gamla per adress.
 *
 * En bild per sorts länk, för texten på bilden säger vad länken gäller:
 * studiosidan ("Boka din tid hos"), /betala och /tid.
 */
const STUDIO_SHARE_CARDS = {
  // CRM:ets omslagsbild med ordbilden. Originalet väger 3,3 MB, för tungt för
  // en länkförhandsvisning.
  royalkave: {
    studio: { sv: "/og-royalkave-boka.jpg", en: "/og-royalkave-book.jpg" },
    betala: { sv: "/og-royalkave-betala.jpg", en: "/og-royalkave-pay.jpg" },
    tid: { sv: "/og-royalkave-ledig-tid.jpg", en: "/og-royalkave-available.jpg" }
  }
};

/** Utan egen bild: CRM:ets omslagsbild, sedan loggan. undefined = ingen alls. */
export function getStudioShareImage(slug, studio, language, page = "studio") {
  const cards = Object.hasOwn(STUDIO_SHARE_CARDS, slug || "") ? STUDIO_SHARE_CARDS[slug] : null;
  return cards?.[page]?.[language] || studio?.heroImageUrl || studio?.logoUrl || undefined;
}
