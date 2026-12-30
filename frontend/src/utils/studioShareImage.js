/**
 * Bilden som visas när någon skickar en studios länk. Egen modul utan
 * bildimporter: api/lankkort.js läser den också.
 *
 * Filerna ligger i public/, heter og-*.jpg och är 1200×630. Håll dem under
 * 300 kB (WhatsApp hoppar över tunga bilder), och logga och text inom de
 * mittersta 630 px, för en del appar beskär till en kvadrat. Byt filnamn när
 * bilden byts: Facebook m.fl. sparar den gamla per adress.
 *
 * sv/en: studiosidan. plain: utan uppmaningen att boka, till länkar som kunden
 * får när tiden redan är bokad (/betala) eller erbjuden (/tid).
 */
const STUDIO_SHARE_CARDS = {
  // CRM:ets omslagsbild med ordbilden. Originalet väger 3,3 MB, för tungt för
  // en länkförhandsvisning.
  royalkave: {
    sv: "/og-royalkave-boka.jpg",
    en: "/og-royalkave-book.jpg",
    plain: "/og-royalkave.jpg"
  }
};

/** Utan egen bild: CRM:ets omslagsbild, sedan loggan. undefined = ingen alls. */
export function getStudioShareImage(slug, studio, variant = "plain") {
  const cards = Object.hasOwn(STUDIO_SHARE_CARDS, slug || "") ? STUDIO_SHARE_CARDS[slug] : null;
  return cards?.[variant] || cards?.plain || studio?.heroImageUrl || studio?.logoUrl || undefined;
}
