import { strict as assert } from "node:assert";
import { afterEach, describe, it } from "node:test";
import handler from "../../api/lankkort.js";
import { applyPageMetadata } from "./pageHead.js";
import { getStudioShareImage } from "./studioShareImage.js";

const TOKEN = "abcdefghijklmnopqrstuv";
const SHELL = `<html><head>
    <title>Ink Revenue — Fler kunder</title>
    <meta name="robots" content="index, follow" />
    <meta name="description" content="Sälj" />
    <meta property="og:title"       content="Ink Revenue — Fler kunder" />
    <meta property="og:description" content="Sälj" />
    <meta property="og:image"        content="https://www.inkrevenue.se/og-image.png" />
    <meta property="og:image:type"   content="image/png" />
    <meta property="og:image:width"  content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt"    content="Ink Revenue" />
    <meta name="twitter:card"        content="summary_large_image" />
    <meta name="twitter:title"       content="Ink Revenue — Fler kunder" />
    <meta name="twitter:image"       content="https://www.inkrevenue.se/og-image.png" />
  </head><body><div id="root"></div></body></html>`;
// Så ser betala.html och tid.html ut: ingen bild.
const NEUTRAL = applyPageMetadata(SHELL, { title: "Betala din bokning | Ink Revenue", image: "", noIndex: true });

const realFetch = globalThis.fetch;
afterEach(() => {
  globalThis.fetch = realFetch;
});

async function openCard(query, api = {}) {
  const requested = [];
  globalThis.fetch = async (url) => {
    const { pathname } = new URL(url);
    requested.push(pathname);
    if (pathname.endsWith(".html")) return new Response(NEUTRAL);
    return api[pathname] ? Response.json({ data: api[pathname] }) : new Response("{}", { status: 404 });
  };
  const result = { headers: {}, requested };
  await handler(
    { query },
    {
      setHeader: (key, value) => (result.headers[key] = value),
      status: (code) => ((result.status = code), { send: (body) => (result.body = body) })
    }
  );
  return result;
}

const STUDIOS = [
  { slug: "royalkave", name: "Royalkave", heroImageUrl: "https://ex.com/tung.jpg" },
  { slug: "annan", name: "Annan & Co", heroImageUrl: "https://ex.com/a.webp?alt=media&token=1" }
];

describe("länkkortet för /betala och /tid", () => {
  it("visar studions namn och bild, men aldrig kundens uppgifter", async () => {
    const { status, body, headers } = await openCard({ page: "betala", token: TOKEN }, {
      "/api/public/studios": STUDIOS,
      [`/api/public/payment-links/${TOKEN}`]: {
        studio: { name: "Royalkave", slug: "royalkave" },
        customerFirstName: "Kim",
        prepayment: { amountSek: 750 },
        language: "sv"
      }
    });
    assert.equal(status, 200);
    assert.match(headers["Cache-Control"], /no-store/);
    assert.match(body, /<title>Betala din bokning hos Royalkave<\/title>/);
    assert.match(body, /property="og:image" content="https:\/\/www\.inkrevenue\.se\/og-royalkave-betala\.jpg"/);
    assert.match(body, /twitter:card"\s+content="summary_large_image"/);
    assert.match(body, /noindex/);
    assert.doesNotMatch(body, /Kim|750|og-image\.png|Fler kunder/);
    assert.match(body, /<div id="root"><\/div>/);
  });

  it("följer kundens språk och en studio utan egen bild får CRM:ets", async () => {
    const { body } = await openCard({ page: "betala", token: TOKEN }, {
      "/api/public/studios": STUDIOS,
      [`/api/public/payment-links/${TOKEN}`]: { studio: { name: "Annan & Co", slug: "annan" }, language: "en" }
    });
    assert.match(body, /<title>Pay for your booking at Annan &amp; Co<\/title>/);
    assert.match(body, /og:image" content="https:\/\/ex\.com\/a\.webp\?alt=media&amp;token=1"/);
    assert.doesNotMatch(body, /og:image:width/);
  });

  it("har bilden på kundens språk", async () => {
    const api = {
      "/api/public/studios": STUDIOS,
      [`/api/public/payment-links/${TOKEN}`]: { studio: { name: "Royalkave", slug: "royalkave" }, language: "en" },
      [`/api/public/slot-offers/${TOKEN}`]: { studioName: "Royalkave" }
    };
    assert.match((await openCard({ page: "betala", token: TOKEN }, api)).body, /og-royalkave-pay\.jpg/);
    assert.match((await openCard({ page: "tid", token: TOKEN, lang: "en" }, api)).body, /og-royalkave-available\.jpg/);
  });

  it("hittar studion på namnet för en erbjuden tid", async () => {
    const { body } = await openCard({ page: "tid", token: TOKEN }, {
      "/api/public/studios": STUDIOS,
      [`/api/public/slot-offers/${TOKEN}`]: { studioName: "Royalkave", customerName: "Kim" }
    });
    assert.match(body, /<title>En tid har blivit ledig hos Royalkave<\/title>/);
    assert.match(body, /og-royalkave-ledig-tid\.jpg/);
    assert.doesNotMatch(body, /Kim/);
  });

  it("ger det neutrala kortet för en okänd eller trasig länk", async () => {
    const unknown = await openCard({ page: "betala", token: TOKEN }, { "/api/public/studios": STUDIOS });
    assert.equal(unknown.body, NEUTRAL);
    const broken = await openCard({ page: "betala", token: "../studios" });
    assert.equal(broken.body, NEUTRAL);
    assert.deepEqual(broken.requested, ["/betala.html"]);
  });
});

describe("studiosidans delningsbild", () => {
  it("väljer språk, sedan CRM:ets bild, sedan loggan", () => {
    assert.equal(getStudioShareImage("royalkave", null, "sv"), "/og-royalkave-boka.jpg");
    assert.equal(getStudioShareImage("royalkave", null, "en"), "/og-royalkave-book.jpg");
    assert.equal(getStudioShareImage("x", { heroImageUrl: "h", logoUrl: "l" }, "sv"), "h");
    assert.equal(getStudioShareImage("x", { heroImageUrl: "", logoUrl: "l" }, "sv"), "l");
    assert.equal(getStudioShareImage("constructor", null, "sv"), undefined);
  });

  it("behåller Ink Revenues bild på sajtens egna sidor", () => {
    const html = applyPageMetadata(SHELL, { title: "Frågor $1", image: "/og-image.png" });
    assert.match(html, /<title>Frågor \$1<\/title>/);
    assert.match(html, /og:image"\s+content="https:\/\/www\.inkrevenue\.se\/og-image\.png"/);
    assert.match(html, /og:image:type/);
  });
});
