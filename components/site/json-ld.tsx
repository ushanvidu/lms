import { serializeJsonLd, type JsonLdGraph } from "@/lib/seo/jsonld";

/** The page's one JSON-LD @graph (lib/seo/jsonld.ts), escaped for inline use. */
export function JsonLd({ graph }: { graph: JsonLdGraph }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(graph) }} />;
}
