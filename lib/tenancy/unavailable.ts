/**
 * The neutral "site unavailable" page for SUSPENDED sites, sent by proxy.ts as a 503 with
 * noindex. Deliberately says nothing about the teacher or the reason. Plain HTML with system
 * fonts (phones ship Sinhala and Tamil faces), in all three site languages, no JS.
 * Sinhala and Tamil lines need a native-speaker review before launch (D20).
 */

const LINES = [
  { lang: "en", title: "This website is currently unavailable.", body: "Please check back later." },
  { lang: "si", title: "මෙම වෙබ් අඩවිය දැනට ලබා ගත නොහැක.", body: "කරුණාකර පසුව නැවත උත්සාහ කරන්න." },
  { lang: "ta", title: "இந்த இணையதளம் தற்போது கிடைக்கவில்லை.", body: "தயவுசெய்து பின்னர் மீண்டும் பார்க்கவும்." },
] as const;

export const UNAVAILABLE_HTML = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Website unavailable</title>
<style>
  :root { color-scheme: light dark; }
  body { margin: 0; min-height: 100dvh; display: grid; place-items: center; padding: 24px;
    font-family: system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", "Noto Sans Sinhala", "Noto Sans Tamil", sans-serif;
    background: Canvas; color: CanvasText; }
  main { max-width: 32rem; display: flex; flex-direction: column; gap: 28px; text-align: center; }
  h1, h2 { margin: 0 0 6px; font-size: 1.25rem; font-weight: 600; line-height: 1.5; }
  p { margin: 0; opacity: .75; line-height: 1.7; }
</style>
</head>
<body>
<main>
${LINES.map((l, i) => `<section lang="${l.lang}"><${i === 0 ? "h1" : "h2"}>${l.title}</${i === 0 ? "h1" : "h2"}><p>${l.body}</p></section>`).join("\n")}
</main>
</body>
</html>`;

export function unavailableResponse(): Response {
  return new Response(UNAVAILABLE_HTML, {
    status: 503,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "retry-after": "3600",
      "x-robots-tag": "noindex, nofollow",
    },
  });
}
