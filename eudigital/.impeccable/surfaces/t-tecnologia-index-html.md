---
version: 1
slug: "t-tecnologia-index-html"
primary_target: "t/tecnologia/index.html"
related_targets: []
---

Scope: t/tecnologia (demo page of the phone and tech store template: celulares, forros, vidrios, cargadores, audífonos y servicio técnico). Mode: Persuade.
Audience: Venezuelan shoppers on a mid-range Android who open the store link from WhatsApp or Instagram, looking for a phone (new or used, with capacity and color) or an accessory that fits their phone, or a repair quote. Action: pick their phone's brand in the rolling brand row, see only what fits, choose capacity and color, add to the order and send it by WhatsApp with model, capacity, color and condition written; or send a service order for a repair.
Proof/content: owner-editable brands (name, optional logo the owner uploads), categories, products with brand compatibility (or universal), capacities with $ price (Bs from the day's rate), colors, condition (nuevo, usado, como nuevo), state note (batería 89 %), warranty, stock per capacity, repairs with "desde" price, delivery or pickup. Phone brands appear as text only: no official logos in the demo, no implied affiliation. Demo products, models and prices are synthetic examples the owner replaces.
Constraints: static template system (EU.alListo, core/sitio.js engine, EU.stock, EU.pagos, EU.envio, EU.promos, idiomas); mobile-first at 360 px; four languages; themes in Apariencia; no faux materials (flat pegboard dots, flat hang slot, no bevels).

## Direction contract
THESIS: The page is the phone shop's hook wall: a perforated board where every phone, case and charger hangs on its own hook with the price label riding on the hook's tip, and a rolling row of brand header cards clears the wall down to your brand. Refuses the white product hero with a floating render, the dark neon tech gradient and the marketplace card grid.
OWN-WORLD: Painted pegboard in violet (#5B4FD6) covering the page ground with a flat grid of darker holes; white backer cards with a euro hang slot cut at the top; fluorescent lime (#DFFF4F) hook labels with deep ink (#17142E) type, dollars big and bolívares under; phones and accessories drawn flat in ink line and fill, the phone's back painted in the chosen color. Anybody, a variable-width grotesque: expanded heavy for the sign and section headers, condensed for labels and prices; Onest for text.
STORY: She opens the link, sees the shop is open, taps Samsung in the rolling brand row; the wall clears to Samsung phones plus the cases, glass and chargers that fit. She opens the A15 card, picks 128 GB and the blue back, reads Nuevo and Garantía 6 meses, adds it with a glass protector and sends the order by WhatsApp with model, capacity and color written. With a broken screen she fills the service order instead and sends it.
FIRST VIEWPORT: Phone 390x844: violet pegboard edge to edge; the store's sign card hangs on two hooks at the top (name in expanded heavy type about 44px, open status, note); below it "¿De qué marca es tu teléfono?" and the rolling row of brand header cards about 96px tall, drifting slowly; the sticky section index and the first hanging cards with their lime hook labels begin above the fold; the order bar is fixed at the bottom. Desktop 1440: sign at the left of a wide header row with the shop facts at right, the brand row runs full width under it, the wall shows four or five columns of hanging cards; order bar fixed.
FORM: Grounded candidate list position 4 (assigned); seed:ca12a3add71e8643.
SIGNATURE: tapping a brand header stops the row and re-hangs the wall to that brand (cards swing once on their hooks); tapping a color dot repaints the drawn phone's back.
FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
