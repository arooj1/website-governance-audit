// Reads the latest consolidated version of an EU act from the Publications Office's
// official Cellar SPARQL endpoint (the open data service behind EUR-Lex). Used by
// law-watch.mjs for EUR-Lex sources, whose web pages now draw the consolidated-version
// list with JavaScript. This is a public API, not a workaround of the web page.

export const CELLAR_SPARQL = "https://publications.europa.eu/webapi/rdf/sparql";

const CELEX_RE = /^[0-9][0-9]{4}[A-Z][0-9A-Z()]+$/;

// Every consolidated version based on the act with this CELEX number (e.g. 32016R0679),
// with its consolidation date. Anchored on the act itself, so it answers in under a second.
export function consolidationQuery(celex) {
  if (!CELEX_RE.test(celex)) throw new Error(`not a CELEX number: ${celex}`);
  return [
    "PREFIX cdm: <http://publications.europa.eu/ontology/cdm#>",
    "PREFIX xsd: <http://www.w3.org/2001/XMLSchema#>",
    "SELECT DISTINCT ?celex ?date WHERE {",
    `  ?act cdm:resource_legal_id_celex "${celex}"^^xsd:string .`,
    "  ?cons cdm:act_consolidated_based_on_resource_legal ?act ;",
    "        cdm:resource_legal_id_celex ?celex ;",
    "        cdm:act_consolidated_date ?date .",
    "}",
  ].join("\n");
}

// SPARQL JSON results -> [{ celex, date }] sorted oldest first. Dates are YYYY-MM-DD.
export function consolidations(json) {
  const rows = json?.results?.bindings;
  if (!Array.isArray(rows)) throw new Error("no results in Cellar response");
  return rows
    .map((b) => ({ celex: b.celex?.value, date: String(b.date?.value || "").slice(0, 10) }))
    .filter((r) => r.celex && /^\d{4}-\d{2}-\d{2}$/.test(r.date))
    .sort((a, b) => a.date.localeCompare(b.date) || a.celex.localeCompare(b.celex));
}

// The change signal: the date of the newest consolidated version.
export function latestConsolidation(json) {
  const list = consolidations(json);
  if (!list.length) throw new Error("no consolidated versions in Cellar response");
  return list[list.length - 1].date;
}
