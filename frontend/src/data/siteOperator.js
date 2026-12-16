/**
 * Vem som driver sajten. e-handelslagen 8 § kräver namn, geografisk adress och
 * e-post, lätta att hitta. "Ink Revenue" är ett varumärke, inte en juridisk
 * person: säljaren är Theo Langborgs enskilda firma.
 *
 * Visas bara bakom en länk: "Företagsuppgifter" i sidfoten och "Om sidan" på
 * betal- och erbjudandesidorna (användarens önskan 2026-12-16). Integritetspolicyn
 * har namnet men inte adressen, och JSON-LD-blocket i index.html har ingetdera.
 */
export const SITE_OPERATOR = {
  name: "Theo Langborg",
  streetAddress: "Lämmenäs 104",
  postalCode: "612 91",
  city: "Finspång",
  email: "info@inkrevenue.se"
};

export const SITE_OPERATOR_ADDRESS = `${SITE_OPERATOR.streetAddress}, ${SITE_OPERATOR.postalCode} ${SITE_OPERATOR.city}`;
