---
version: 1
slug: "t-motos-index-html"
primary_target: "t/motos/index.html"
related_targets: []
---

Scope: t/motos (demo page of the motorcycle parts store template). Mode: Persuade.
Origin: the owner asked to add a client's one-page landing (a motorcycle parts shop, black/red, Bebas Neue, slanted buttons) to the templates and improve it. The template keeps that visual language (it is what the owner chose) but none of the client's brand: no name, logo, phone or socials; the demo is the fictional "Motopartes La Recta". The client can register and upload their own logo.
Audience: Venezuelan riders (and mototaxistas, mechanics) on a mid-range Android, opening the store link from WhatsApp or Instagram, needing one part for one specific bike. Action: pick their bike in "¿Qué moto tienes?", see only what fits, add it and send the order by WhatsApp with the bike named in it; or ask for a part they don't see.
Improvements over the original landing: a real catalog with prices in $ and Bs, stock, cart and WhatsApp order (the original only had "consultar"); filter by bike; search by name or code; photo gallery per part; editable services and shop photos; working layout (the original referenced css/ js/ img/ folders that were not in the repo); light WebP photos with provenance; no third-party map iframe.

## Direction contract
THESIS: The parts counter at night under race lighting: black ground, one signal red for every action, condensed race lettering, slanted cuts like a number plate. Refuses brand logos, fake reviews or star ratings, and the client's own branding.
OWN-WORLD: #0A0A0A ground, #151515/#1F1F1F panels, white text, red #E10613 (white text on it) for buttons and the selected chip; red text on dark uses a lighter #FF4D57 so small text passes AA. Bebas Neue for titles, names of sections and prices; Montserrat for text. Parallelogram buttons (clip-path) and one diagonal red stripe as the signature cut.
STORY: She opens the link, sees the bike photo and "Todo para tu moto.", picks "Bera SBR 150" in the selector; the store shows only the 9 parts that fit (with a green "Le sirve a tu moto" mark) and the order goes out with "Para mi moto: Bera SBR 150".
FIRST VIEWPORT: Phone: status strip, name row with a WhatsApp button, pinned search, then the photo band with the headline over its dark lower edge, then the bike selector plate. Desktop: header with nav and search; hero split: title, text and selector on the left, the photo on the right cut by a diagonal edge.
SIGNATURE: choosing a bike repaints the store: count, "Le sirve" marks and the selector plate turns red with the bike name.
FINISH: every shipping raster carries its provenance (Pexels, brand badge and plate blurred on the hero); tests cover the bike filter, search, gallery, order message and panel.
