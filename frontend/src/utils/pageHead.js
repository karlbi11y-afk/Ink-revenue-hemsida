/**
 * Sidans <head> som ren text. Delas av webbläsaren (pageMetadata.js), bygget
 * (prerender.mjs) och länkkorten (api/lankkort.js), så ingen React och inga
 * bildimporter här.
 */

// Sajten bor på www (apex 308:ar hit). Canonical, hreflang, sitemap och schema
// måste peka på www, annars pekar de på en omdirigering. Speglas i index.html.
export const SITE_URL = "https://www.inkrevenue.se";
export const DEFAULT_IMAGE_PATH = "/og-image.png";

// Våra egna delningsbilder (public/og-*) är alltid 1200×630. En bild från CRM:et
// har okänd storlek, och då utelämnas måtten hellre än att de blir fel.
const SHARE_CARD_PATTERN = /^\/og-[\w-]+\.(png|jpg)$/;

export function isShareCard(image) {
  return SHARE_CARD_PATTERN.test(image || "");
}

const IMAGE_TAGS =
  /\s*<meta (?:property="og:image(?::\w+)?"|name="twitter:image(?::\w+)?")\s+content="[^"]*" \/>/g;

function escapeAttribute(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

// Funktion som ersättning: en titel med "$" ska inte tolkas som mönster.
function setContent(source, pattern, value) {
  return source.replace(pattern, (match, start, end) => `${start}${value}${end}`);
}

/**
 * Delningsbilden. Shellens taggar gäller og-image.png, så de byts ut i klump:
 * typ och mått ska inte följa med till en annan bild. Tom bild = ingen bild alls.
 */
function applyShareImage(html, image, title) {
  const tags = [];

  if (image) {
    const url = escapeAttribute(new URL(image, SITE_URL).toString());
    tags.push(`<meta property="og:image" content="${url}" />`);
    if (isShareCard(image)) {
      tags.push('<meta property="og:image:width" content="1200" />');
      tags.push('<meta property="og:image:height" content="630" />');
    }
    tags.push(`<meta property="og:image:alt" content="${title}" />`);
    tags.push(`<meta name="twitter:image" content="${url}" />`);
  }

  const next = setContent(
    html.replace(IMAGE_TAGS, ""),
    /(<meta name="twitter:card"\s+content=")[^"]*(" \/>)/,
    image ? "summary_large_image" : "summary"
  );

  return tags.length ? next.replace("</head>", () => `  ${tags.join("\n    ")}\n  </head>`) : next;
}

/**
 * Sidans egen titel, beskrivning och delningsbild i stället för startsidans
 * svenska. Länkförhandsvisare kör inte JavaScript, så utan det här visade en
 * delad /en-länk svensk text och en studios länk Ink Revenues bild.
 */
export function applyPageMetadata(html, metadata) {
  if (!metadata?.title) return html;

  const title = escapeAttribute(metadata.title);
  const description = metadata.description ? escapeAttribute(metadata.description) : "";

  let next = html.replace(/<title>[^<]*<\/title>/, () => `<title>${title}</title>`);
  next = setContent(next, /(<meta property="og:title"\s+content=")[^"]*(" \/>)/, title);
  next = setContent(next, /(<meta name="twitter:title"\s+content=")[^"]*(" \/>)/, title);

  if (description) {
    next = setContent(next, /(<meta name="description" content=")[^"]*(" \/>)/, description);
    next = setContent(next, /(<meta property="og:description" content=")[^"]*(" \/>)/, description);
    next = setContent(next, /(<meta name="twitter:description" content=")[^"]*(" \/>)/, description);
  }

  next =
    (metadata.image ?? DEFAULT_IMAGE_PATH) === DEFAULT_IMAGE_PATH
      ? setContent(next, /(<meta property="og:image:alt"\s+content=")[^"]*(" \/>)/, title)
      : applyShareImage(next, metadata.image, title);

  if (metadata.noIndex) {
    next = setContent(next, /(<meta name="robots" content=")[^"]*(" \/>)/, "noindex, nofollow");
  }

  return next;
}
