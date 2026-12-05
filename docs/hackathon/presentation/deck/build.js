// Builds insidRS_presentation_6min.pptx (BizKod 9.1, the five questions). Run: node build.js
const pptxgen = require("pptxgenjs");
const sharp = require("sharp");
const { applyTheme } = require("./apply_theme.js");

const OUT = "C:/hackathon/insidRS_presentation_6min.pptx";
const THEME = {
  name: "insidRS",
  headFontFace: "Arial",
  bodyFontFace: "Calibri",
  colors: {
    dk1: "0C2114", lt1: "F3F6E8", dk2: "193F27", lt2: "A5BBA0",
    accent1: "F6C945", accent2: "E59A2F", accent3: "9BE28A", accent4: "12301D", accent5: "D5E3CC", accent6: "FF9B85",
    hlink: "F6C945", folHlink: "E59A2F",
  },
};
const HEX = THEME.colors;

(async () => {
  const pres = new pptxgen();
  pres.layout = "LAYOUT_WIDE"; // 13.333 x 7.5
  pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
  pres.title = "insidRS – BizKod 9.1";
  pres.author = "insidRS team";
  const C = pres.SchemeColor;
  const BG = C.text1, CARD = C.text2, FG = C.background1, MUTE = C.background2;
  const AMBER = C.accent1, OK = C.accent3, PANEL = C.accent4, SOFT = C.accent5, CORAL = C.accent6;

  // Pre-cropped images (slide aspect for the title, a tall panel for slide 3).
  const titleBg = await sharp("img/vojvodina.jpg").resize(1920, 1080, { fit: "cover" }).jpeg({ quality: 82 }).toBuffer();
  const novi = await sharp("img/novi-sad.jpg").resize(1000, 1030, { fit: "cover", position: "centre" }).jpeg({ quality: 82 }).toBuffer();
  const b64 = (buf, mime) => `${mime};base64,` + buf.toString("base64");

  // ---------- layouts ----------
  pres.defineSlideMaster({
    title: "TITLE_DARK",
    background: { color: BG },
    objects: [
      { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 1.7, w: 9, h: 1.4, fontSize: 72, bold: true, color: FG, valign: "bottom", align: "left", margin: 0 }, text: "" } },
      { placeholder: { options: { name: "body", type: "body", x: 0.6, y: 3.2, w: 8.5, h: 1.4, fontSize: 24, color: SOFT, valign: "top", margin: 0 }, text: "" } },
    ],
  });
  pres.defineSlideMaster({
    title: "CONTENT",
    background: { color: BG },
    slideNumber: { x: 12.25, y: 6.95, w: 0.5, h: 0.3, fontSize: 10, color: MUTE, align: "right" },
    objects: [
      { placeholder: { options: { name: "kicker", type: "body", x: 1.15, y: 0.38, w: 8, h: 0.38, fontSize: 13, bold: true, color: AMBER, valign: "middle", margin: 0, charSpacing: 1.5 }, text: "" } },
      { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 0.88, w: 12.1, h: 0.8, fontSize: 32, bold: true, color: FG, valign: "middle", align: "left", margin: 0 }, text: "" } },
      { placeholder: { options: { name: "source", type: "body", x: 0.6, y: 6.95, w: 11.4, h: 0.3, fontSize: 10, color: MUTE, valign: "middle", margin: 0 }, text: "" } },
    ],
  });

  // ---------- helpers ----------
  // Keep numbers with their units on one line (non-breaking spaces).
  const nb = (t) => typeof t !== "string" ? t : t.replace(/≈ /g, "≈\u00A0").replace(/(\d) (?=€|\$|%|k\b|M\b|bn\b)/g, "$1\u00A0");
  const nbAll = (v) => Array.isArray(v) ? v.map((r) => (r && typeof r === "object" && "text" in r ? { ...r, text: nb(r.text) } : nb(r))) : nb(v);
  const _addSlide = pres.addSlide.bind(pres);
  pres.addSlide = (o) => { const s = _addSlide(o); const at = s.addText.bind(s); s.addText = (t, opt) => at(nbAll(t), opt); const tbl = s.addTable.bind(s); s.addTable = (rows, opt) => tbl(rows.map((r) => nbAll(r)), opt); return s; };
  const tb = (o) => ({ isTextBox: true, margin: 0, valign: "top", color: FG, fontSize: 14, ...o });
  function content(section, num, kicker, title, source, notes) {
    const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: section });
    s.addText(String(num), tb({ shape: pres.shapes.OVAL, x: 0.6, y: 0.36, w: 0.42, h: 0.42, fill: { color: AMBER }, color: BG, bold: true, fontSize: 14, align: "center", valign: "middle", objectName: "question-number" }));
    s.addText(kicker, { placeholder: "kicker" });
    s.addText(title, { placeholder: "title" });
    if (source) s.addText(source, { placeholder: "source" });
    if (notes) s.addNotes(notes);
    return s;
  }
  const card = (s, x, y, w, h, name, fill = CARD) =>
    s.addShape(pres.shapes.RECTANGLE, { x, y, w, h, fill: { color: fill }, line: { color: fill, width: 0 }, objectName: name });
  const bullets = (items, o = {}) =>
    items.map((it, i) => ({ text: it, options: { bullet: { indent: 14 }, paraSpaceAfter: 6, color: o.color || FG, fontSize: o.fontSize || 14, breakLine: i < items.length - 1 } }));
  const stat = (s, x, y, w, big, label, name) => {
    s.addText(big, tb({ x, y, w, h: 0.8, fontSize: 44, bold: true, color: AMBER, fontFace: "Arial", valign: "bottom", objectName: name + "-value" }));
    s.addText(label, tb({ x, y: y + 0.88, w, h: 0.75, fontSize: 14, color: SOFT, objectName: name + "-label" }));
  };
  const chartText = { catAxisLabelColor: HEX.lt2, valAxisLabelColor: HEX.lt2, catAxisLabelFontFace: "+mn-lt", valAxisLabelFontFace: "+mn-lt", dataLabelFontFace: "+mn-lt", titleFontFace: "+mn-lt", catAxisLabelFontSize: 12, valAxisLabelFontSize: 11, dataLabelFontSize: 12, dataLabelColor: HEX.lt1, titleColor: HEX.lt1, titleFontSize: 14 };

  // Speaker script (also used for the Word notes): slide number -> notes text.
  const SCRIPT = JSON.parse(require("fs").readFileSync("script.json", "utf8"));
  const notesFor = (n) => SCRIPT.parts.filter((p) => p.slide === n)
    .map((p) => `[${p.time}] ${p.heading}\n` + p.text.map((t) => t.replace(/\*\*/g, "")).join("\n")).join("\n\n");

  // ================= 1. Title =================
  pres.addSection({ title: "Opening" });
  {
    const s = pres.addSlide({ masterName: "TITLE_DARK", sectionTitle: "Opening" });
    s.addImage({ data: b64(titleBg, "image/jpeg"), x: 0, y: 0, w: 13.333, h: 7.5, altText: "Forested hills of Fruška Gora, Vojvodina", objectName: "background-photo" });
    s.addShape(pres.shapes.RECTANGLE, { x: 0, y: 0, w: 13.333, h: 7.5, fill: { color: BG, transparency: 22 }, line: { color: BG, width: 0 }, objectName: "overlay" });
    s.addText("insidRS", { placeholder: "title" });
    s.addText([{ text: "Knock on a local's door.", options: { bold: true, color: AMBER } }], { placeholder: "body" });
    ["Problem", "Product", "Why us", "Business", "Success"].forEach((q, i) => {
      s.addText([
        { text: String(i + 1), options: { fontSize: 20, bold: true, color: AMBER, breakLine: true } },
        { text: q, options: { fontSize: 12, color: FG } },
      ], tb({ shape: pres.shapes.OVAL, x: 0.6 + i * 1.5, y: 5.15, w: 1.3, h: 1.3, fill: { color: BG, transparency: 15 }, line: { color: AMBER, width: 1.5 }, align: "center", valign: "middle", objectName: `question-${i + 1}` }));
    });
    s.addText("Photo: Alexkom000, CC BY 4.0, Wikimedia Commons", tb({ x: 8.6, y: 6.95, w: 4.13, h: 0.3, fontSize: 10, color: MUTE, align: "right", objectName: "photo-credit" }));
    s.addNotes(notesFor(1));
  }

  // ================= 2. Q1 problem =================
  pres.addSection({ title: "1 · Problem" });
  {
    const s = content("1 · Problem", 1, "PROBLEM", "Travellers want a person. Locals can't find guests.",
      "Sources: Hostelworld 2025; Booking.com 2025; Arival 2025; Withlocals, Airbnb (research/01, 02, 04)", notesFor(2));
    card(s, 0.6, 1.95, 5.75, 4.4, "traveller-card", PANEL);
    s.addText("Traveller", tb({ x: 0.9, y: 2.2, w: 5.2, h: 0.45, fontSize: 22, bold: true, fontFace: "Arial", objectName: "traveller-title" }));
    stat(s, 0.9, 3.0, 2.4, "58%", "of solo travellers want to meet new people", "stat-58");
    stat(s, 3.55, 3.0, 2.5, "37%", "use AI to find local experiences", "stat-37");
    card(s, 6.95, 1.95, 5.78, 4.4, "local-card", PANEL);
    s.addText("Local", tb({ x: 7.25, y: 2.2, w: 5.2, h: 0.45, fontSize: 22, bold: true, fontFace: "Arial", objectName: "local-title" }));
    s.addChart(pres.charts.BAR, [{ name: "Cut from the host", labels: ["insidRS", "Airbnb Experiences", "GetYourGuide", "Withlocals"], values: [0, 20, 30, 32] }], {
      x: 7.1, y: 2.8, w: 5.45, h: 3.3, barDir: "bar", chartColors: [HEX.accent6], showValue: true, dataLabelPosition: "outEnd", dataLabelFormatCode: '0"%"',
      valAxisHidden: true, valGridLine: { style: "none" }, catGridLine: { style: "none" }, showLegend: false, barGapWidthPct: 45,
      showTitle: true, title: "Commission per booking", catAxisLineShow: false, ...chartText, objectName: "commission-chart", altText: "Commission: Withlocals 32%, GetYourGuide 30%, Airbnb Experiences 20%, insidRS 0%",
    });
  }

  // ================= 3. Q2 flow (then live demo) =================
  pres.addSection({ title: "2 · Product" });
  {
    const s = content("2 · Product", 2, "HOW IT WORKS", "From search to agreement", null, notesFor(3));
    const colX = (i) => 2.0 + i * 1.78, BW = 1.55, BH = 1.3;
    const laneT = 1.95, laneH = 3.95, LH = 1.75;
    [[laneT, "Traveller"], [laneH, "Host"]].forEach(([y, lab], i) => {
      card(s, 0.6, y, 12.13, LH, `lane-${i + 1}`, PANEL);
      s.addText(lab, tb({ x: 0.75, y, w: 1.15, h: LH, fontSize: 15, bold: true, color: AMBER, valign: "middle", objectName: `lane-${i + 1}-name` }));
    });
    const step = (col, lane, n, head, sub, name, opts = {}) => {
      const x = colX(col), y = (lane === "T" ? laneT : laneH) + 0.22, w = opts.w || BW;
      const hi = !!opts.highlight;
      s.addShape(pres.shapes.RECTANGLE, { x, y, w, h: BH, fill: { color: hi ? AMBER : CARD }, line: { color: hi ? AMBER : MUTE, width: 0.75 }, objectName: name + "-box" });
      s.addText([
        { text: `${n}  ${head}`, options: { bold: true, fontSize: 14, color: hi ? BG : FG, breakLine: true } },
        { text: sub, options: { fontSize: 12, color: hi ? BG : SOFT } },
      ], tb({ x: x + 0.1, y: y + 0.12, w: w - 0.2, h: BH - 0.2, objectName: name + "-text" }));
    };
    step(0, "T", "1", "Search", "no sign-up", "step-1");
    step(1, "T", "2", "Pick a host", "a person, not a tour", "step-2");
    step(2, "T", "3", "Request", "email-confirmed", "step-3");
    step(3, "H", "4", "Reply", "accept, counter or decline", "step-4");
    step(4, "T", "5", "Agreement", "meeting point + phone unlock", "step-5", { highlight: true });
    step(5, "T", "6", "Review", "real bookings only", "step-6");
    step(5, "H", "6", "Host", "cash, no commission", "step-6h");
    step(0, "H", "0", "Set up", "subscription · tour · time slots · verified badge", "step-0", { w: 3.33 });
    const arrow = (x, y, w, h, name, flipV = false) =>
      s.addShape(pres.shapes.LINE, { x, y, w, h, flipV, line: { color: HEX.accent1, width: 1.75, endArrowType: "triangle" }, objectName: name });
    const midT = laneT + 0.22 + BH / 2;
    arrow(colX(0) + BW, midT, 0.23, 0, "arrow-1-2");
    arrow(colX(1) + BW, midT, 0.23, 0, "arrow-2-3");
    arrow(colX(2) + BW / 2 + 0.2, laneT + 0.22 + BH, colX(3) + 0.35 - (colX(2) + BW / 2 + 0.2), laneH + 0.22 - (laneT + 0.22 + BH), "arrow-3-4");
    arrow(colX(3) + BW - 0.35, laneT + 0.22 + BH, colX(4) + BW / 2 - 0.2 - (colX(3) + BW - 0.35), laneH + 0.22 - (laneT + 0.22 + BH), "arrow-4-5", true);
    arrow(colX(4) + BW, midT, 0.23, 0, "arrow-5-6");
  }

  // ================= 4–6. Q2 GIF walkthrough (plays by itself in slideshow) =================
  const gifSlide = (n, kicker, title, gif, alt, steps) => {
    const s = content("2 · Product", 2, kicker, title, null, notesFor(n));
    // GIFs are 960x600 (16:10): 7.84" x 4.9"
    s.addShape(pres.shapes.RECTANGLE, { x: 0.55, y: 1.8, w: 7.94, h: 5.0, fill: { color: PANEL }, line: { color: HEX.lt2, width: 0.75 }, objectName: "gif-frame" });
    s.addImage({ path: gif, x: 0.6, y: 1.85, w: 7.84, h: 4.9, altText: alt, objectName: "gif" });
    steps.forEach(([h, d], i) => {
      const y = 1.95 + i * (steps.length > 3 ? 1.2 : 1.35);
      s.addText(String(i + 1), tb({ shape: pres.shapes.OVAL, x: 8.95, y, w: 0.5, h: 0.5, fill: { color: AMBER }, color: BG, bold: true, fontSize: 16, align: "center", valign: "middle", objectName: `gif-step-${i + 1}-number` }));
      s.addText([{ text: h, options: { bold: true, fontSize: 17, breakLine: true } }, { text: d, options: { fontSize: 14, color: SOFT } }], tb({ x: 9.6, y: y - 0.03, w: 3.13, h: 1.15, objectName: `gif-step-${i + 1}` }));
    });
  };
  gifSlide(4, "TRAVELLER · FIND A LOCAL", "Find a local, ask", "img/gif-1-find-a-local.gif",
    "Screen recording: search Fruška Gora villages, Sunday, 3 people; open Stevan Radić's page; fill in the request form",
    [["Where, when, how many", "only locals free then show up"], ["Pick a person", "Stevan, winemaker, verified local"], ["Ask, no account", "name, email, a note"]]);
  gifSlide(5, "TRAVELLER · FAMILY VILLAGE", "Find my family's village", "img/gif-2-family-village.gif",
    "Screen recording: family village search for Beočin with Hungarian and English; ask Ivana Šarić and write the family story",
    [["Name the village", "Beočin, plus your languages"], ["Locals nearby", "who speak your language"], ["Tell the story", "it arrives with the request"]]);
  gifSlide(6, "HOST · I'M HOSTING", "The host's side", "img/gif-3-hosting.gif",
    "Screen recording: Eva Molnár's host pages: requests, agreed tours, my times, my page",
    [["Requests", "story, languages, reply with an offer"], ["Agreed tours", "meeting point, contact, cash total"], ["My times", "when she is free"], ["My page", "her own words"]]);

  // ================= 7. Q2 tech =================
  {
    const s = content("2 · Product", 2, "UNDER THE HOOD", "Built to be checked",
      "Tests: npx vitest run, 525 passing (2026-12-05). AI data terms: research/05", notesFor(7));
    [["Stack", ["Next.js + TypeScript", "Prisma + SQLite", "Leaflet + OpenStreetMap"]],
      ["Correctness", ["Every write in a transaction", "Capacity re-checked at booking", "525 automated tests"]],
      ["Data", ["Contact hidden until agreement", "ID documents deleted after review", "Free-tier AI: fictional data only"]],
      ["Next", ["Escrow payments", "Chat", "Real email, more languages"]]].forEach(([h, items], i) => {
      const x = 0.6 + (i % 2) * 6.17, y = 1.95 + Math.floor(i / 2) * 2.45;
      card(s, x, y, 5.96, 2.25, `tech-${i + 1}`, i === 1 ? CARD : PANEL);
      s.addText(h, tb({ x: x + 0.3, y: y + 0.2, w: 5.3, h: 0.4, fontSize: 18, bold: true, color: AMBER, objectName: `tech-${i + 1}-title` }));
      s.addText(bullets(items, { fontSize: 15 }), tb({ x: x + 0.3, y: y + 0.75, w: 5.3, h: 1.4, objectName: `tech-${i + 1}-list` }));
    });
  }

  // ================= 8. Q2 AI verification =================
  {
    const fs = require("fs"), g = "img/gif-4-gemini-admin.gif";
    if (!fs.existsSync(g)) console.warn("WARNING: " + g + " missing, slide 8 uses a stand-in");
    gifSlide(8, "UNDER THE HOOD · AI", "Gemini checks, a person decides", fs.existsSync(g) ? g : "img/gif-3-hosting.gif",
      "Screen recording: admin overview with AI and admin decisions, the verification queue with Gemini's suggestion and confidence, one document under review",
      [["Host uploads proof", "rental contract, bill, certificate"], ["Gemini reads it", "type, city, year, confidence"], ["≥ 80% and city matches", "approved; else a person decides"], ["File deleted", "right after the decision"]]);
  }

  // ================= 8. Q3 why us =================
  pres.addSection({ title: "3 · Why us" });
  {
    const s = content("3 · Why us", 3, "WHY US", "One card, one person, not a product",
      "Sources: Trustpilot, Sikayetvar, Arival 2025, Withlocals, Airbnb (research/01, 04)", notesFor(9));
    const hdr = (t) => ({ text: t, options: { bold: true, color: AMBER, fill: { color: BG }, fontSize: 16 } });
    const rowLab = (t, hi) => ({ text: t, options: { bold: true, color: hi ? BG : FG, fill: { color: hi ? AMBER : CARD }, fontSize: 16, valign: "middle" } });
    const cell = (t, hi) => ({ text: t, options: { color: hi ? FG : SOFT, fill: { color: hi ? PANEL : CARD }, fontSize: 16, valign: "middle" } });
    s.addTable([
      [hdr(""), hdr("Traveller"), hdr("Local")],
      [rowLab("Big platforms"), cell("Tour products, last-minute cancellations"), cell("20–32% commission, paid ranking")],
      [rowLab("insidRS", true), cell("A person who tailors the day, even in your family's village", true), cell("0% commission, flat monthly fee", true)],
    ], { x: 0.6, y: 1.95, w: 12.13, colW: [2.6, 4.765, 4.765], rowH: [0.5, 0.95, 0.95], border: { type: "solid", color: HEX.dk1, pt: 3 }, margin: [6, 12, 6, 12], objectName: "comparison" });
    s.addText("Trust", tb({ x: 0.6, y: 4.85, w: 12, h: 0.4, fontSize: 18, bold: true, fontFace: "Arial", objectName: "trust-title" }));
    ["Verified local badge", "Contact only after agreement", "Reviews only after a booking", "Public meeting point"].forEach((t, i) => {
      const x = 0.6 + i * 3.08;
      s.addText("✓", tb({ shape: pres.shapes.OVAL, x, y: 5.45, w: 0.5, h: 0.5, fill: { color: AMBER }, color: BG, bold: true, fontSize: 16, align: "center", valign: "middle", objectName: `trust-${i + 1}-icon` }));
      s.addText(t, tb({ x: x + 0.62, y: 5.45, w: 2.3, h: 0.8, fontSize: 15, valign: "middle", objectName: `trust-${i + 1}` }));
    });
  }

  // ================= 5. Q4 revenue =================
  pres.addSection({ title: "4 · Business" });
  {
    const s = content("4 · Business", 4, "BUSINESS · REVENUE", "Flat monthly fee, zero commission",
      "Sources: research/05 (Serbian average wage, Bokun pricing, Polovni Automobili). €40 tour price is an assumption.", notesFor(10));
    const tiers = [
      { name: "Founding", price: "€3", per: "/mo", items: ["first 50 hosts", "3 months free"] },
      { name: "Standard", price: "€5", per: "/mo", items: ["1 city, 3 tours", "verified badge"] },
      { name: "Pro", price: "€9", per: "/mo", items: ["3 cities, unlimited tours", "featured spot"], hi: true },
    ];
    tiers.forEach((t, i) => {
      const x = 0.6 + i * 4.13, y = 1.95, w = 3.87, h = 2.6;
      s.addShape(pres.shapes.RECTANGLE, { x, y, w, h, fill: { color: t.hi ? CARD : PANEL }, line: { color: t.hi ? AMBER : PANEL, width: t.hi ? 1.5 : 0 }, objectName: `plan-${i + 1}` });
      s.addText(t.name, tb({ x: x + 0.25, y: y + 0.2, w: w - 0.5, h: 0.35, fontSize: 16, bold: true, color: AMBER, objectName: `plan-${i + 1}-name` }));
      s.addText([{ text: t.price, options: { fontSize: 44, bold: true, fontFace: "Arial" } }, { text: "  " + t.per, options: { fontSize: 16, color: MUTE } }], tb({ x: x + 0.25, y: y + 0.6, w: w - 0.5, h: 0.8, valign: "bottom", objectName: `plan-${i + 1}-price` }));
      s.addText(bullets(t.items, { fontSize: 15 }), tb({ x: x + 0.25, y: y + 1.6, w: w - 0.45, h: 0.9, objectName: `plan-${i + 1}-list` }));
    });
    s.addText("Why €5?", tb({ x: 0.6, y: 4.9, w: 6, h: 0.4, fontSize: 18, bold: true, fontFace: "Arial", objectName: "price-title" }));
    [["€8", "20% commission on one €40 tour"], ["≈ 0.5%", "of the Serbian average net wage"], ["€9–12", "local price of a 30-day ad boost"]].forEach(([big, lab], i) => {
      const x = 0.6 + i * 4.13;
      s.addText(big, tb({ x, y: 5.45, w: 1.5, h: 0.7, fontSize: 26, bold: true, fontFace: "Arial", color: AMBER, valign: "middle", objectName: `price-why-${i + 1}-value` }));
      s.addText(lab, tb({ x: x + 1.55, y: 5.45, w: 2.4, h: 0.7, fontSize: 14, color: SOFT, valign: "middle", objectName: `price-why-${i + 1}` }));
    });
  }

  // ================= 6. Q4 business plan =================
  {
    const s = content("4 · Business", 4, "BUSINESS · PLAN", "Year one: ≈ €17,000",
      "Sources: research/04. Revenue [assumption]: 50 founders free 3 months, 70% stay; +10 hosts/month from month 4; 80% Standard, 20% Pro.", notesFor(11));
    const c = (t, o = {}) => ({ text: t, options: { color: FG, fill: { color: PANEL }, fontSize: 15, valign: "middle", ...o } });
    s.addTable([
      [c("Costs", { bold: true, color: AMBER, fill: { color: BG } }), c("", { fill: { color: BG } })],
      ...[["Developer (part-time)", "€12,000"], ["Marketing", "€3,000"], ["Company setup, accounting", "€1,500"], ["Hosting", "€500"], ["ID verification", "€250"]].map(([a, b]) => [c(a), c(b, { align: "right" })]),
      [c("Total", { bold: true, fill: { color: CARD } }), c("≈ €17,000", { bold: true, align: "right", color: AMBER, fill: { color: CARD } })],
    ], { x: 0.6, y: 1.9, w: 6.2, colW: [4.5, 1.7], rowH: 0.44, border: { type: "solid", color: HEX.dk1, pt: 2 }, margin: [4, 10, 4, 10], objectName: "costs" });
    s.addText("Funding", tb({ x: 0.6, y: 5.15, w: 6.2, h: 0.35, fontSize: 16, bold: true, fontFace: "Arial", objectName: "funding-title" }));
    [["€12,000", "Innovation Fund grant"], ["€3,800", "subscriptions"], ["€1,400", "own work"]].forEach(([a, b], i) => {
      const x = 0.6 + i * 2.1;
      card(s, x, 5.55, 1.98, 1.15, `funding-${i + 1}`, PANEL);
      s.addText(a, tb({ x: x + 0.15, y: 5.65, w: 1.7, h: 0.45, fontSize: 20, bold: true, fontFace: "Arial", color: AMBER, valign: "middle", objectName: `funding-${i + 1}-value` }));
      s.addText(b, tb({ x: x + 0.15, y: 6.15, w: 1.75, h: 0.45, fontSize: 13, color: SOFT, objectName: `funding-${i + 1}-label` }));
    });
    const rev = [0, 0, 0, 191, 249, 307, 365, 423, 481, 539, 597, 655];
    s.addChart(pres.charts.BAR, [{ name: "Monthly revenue (€)", labels: rev.map((_, i) => String(i + 1)), values: rev }], {
      x: 7.15, y: 1.85, w: 5.6, h: 3.6, barDir: "col", chartColors: [HEX.accent1], showValue: true, dataLabelPosition: "outEnd", dataLabelFormatCode: "0",
      valAxisHidden: true, valGridLine: { style: "none" }, catGridLine: { style: "none" }, showLegend: false, barGapWidthPct: 40,
      showTitle: true, title: "Monthly revenue (€), months 1–12", catAxisLineShow: false, ...chartText, dataLabelFontSize: 10, objectName: "revenue-chart",
      altText: "Monthly revenue: €0 in months 1–3, €191 in month 4, €655 in month 12",
    });
    card(s, 7.3, 5.55, 5.43, 1.15, "break-even", CARD);
    s.addText([{ text: "Break-even: ≈ 250 paying hosts", options: { bold: true, color: AMBER } }],
      tb({ x: 7.5, y: 5.6, w: 5.1, h: 1.05, fontSize: 18, valign: "middle", objectName: "break-even-text" }));
  }

  // ================= 7. Q4 launch and growth =================
  {
    const s = content("4 · Business", 4, "BUSINESS · LAUNCH AND GROWTH", "Launch in Novi Sad, then grow",
      "Sources: Sharetribe Academy (research/04); RZS 2024, BudapestInfo 2024 (research/02); research/03", notesFor(12));
    [["Hosts, in person", ["Students, wineries, bakeries", "Licensed guides' association", "Local Facebook groups"]],
      ["Travellers, where they are", ["QR cards in hostels and hotels", "Tourist office, EXIT festival", "Diaspora groups"]]].forEach(([h, items], i) => {
      const x = 0.6 + i * 3.1;
      card(s, x, 1.95, 2.95, 3.4, `gtm-${i + 1}`, PANEL);
      s.addText(h, tb({ x: x + 0.22, y: 2.15, w: 2.55, h: 0.7, fontSize: 17, bold: true, color: AMBER, objectName: `gtm-${i + 1}-title` }));
      s.addText(bullets(items, { fontSize: 14 }), tb({ x: x + 0.22, y: 2.95, w: 2.6, h: 2.3, objectName: `gtm-${i + 1}-list` }));
    });
    s.addText([{ text: "Launch: ", options: { bold: true, color: AMBER } }, { text: "March–April, one city, matched by hand" }], tb({ x: 0.6, y: 5.65, w: 6.0, h: 0.5, fontSize: 16, valign: "middle", objectName: "launch" }));
    s.addShape(pres.shapes.LINE, { x: 7.65, y: 2.3, w: 0, h: 3.45, line: { color: HEX.lt2, width: 1.5, dashType: "dash" }, objectName: "timeline" });
    [["Novi Sad", "spring launch"], ["Belgrade", "Expo 2027"], ["Subotica, Palić", "Hungarian heritage"], ["Budapest", "≈ 6M visitors"]].forEach(([h, d], i) => {
      const y = 1.95 + i * 1.15;
      s.addText(String(i + 1), tb({ shape: pres.shapes.OVAL, x: 7.3, y, w: 0.7, h: 0.7, fill: { color: i === 0 ? AMBER : BG }, line: { color: AMBER, width: 2 }, color: i === 0 ? BG : AMBER, bold: true, fontSize: 20, align: "center", valign: "middle", objectName: `stop-${i + 1}-number` }));
      s.addText([{ text: h, options: { bold: true, fontSize: 19, fontFace: "Arial", breakLine: true } }, { text: d, options: { fontSize: 14, color: SOFT } }], tb({ x: 8.25, y: y - 0.02, w: 4.4, h: 0.85, objectName: `stop-${i + 1}` }));
    });
  }

  // ================= 8. Q5 metric =================
  pres.addSection({ title: "5 · Success" });
  {
    const s = content("5 · Success", 5, "SUCCESS", "One metric: bookings per host", "Target is an assumption.", notesFor(13));
    card(s, 0.6, 1.9, 5.2, 4.8, "main-metric", CARD);
    s.addText("Completed bookings", tb({ x: 0.9, y: 2.2, w: 4.6, h: 0.45, fontSize: 22, bold: true, fontFace: "Arial", objectName: "metric-name" }));
    s.addText("per paying host, per quarter", tb({ x: 0.9, y: 2.7, w: 4.6, h: 0.4, fontSize: 16, color: SOFT, objectName: "metric-sub" }));
    s.addText("≥ 6", tb({ x: 0.9, y: 3.5, w: 4.6, h: 1.7, fontSize: 110, bold: true, fontFace: "Arial", color: AMBER, valign: "middle", objectName: "metric-target" }));
    s.addText("target per quarter", tb({ x: 0.9, y: 5.4, w: 4.6, h: 0.4, fontSize: 15, color: SOFT, objectName: "metric-target-label" }));
    [["Hosts stay", "only if guests come"], ["Both sides", "a booking needs a trusting traveller"], ["Real matches", "not sign-ups"], ["Quarterly", "tourism is seasonal"]].forEach(([h, d], i) => {
      const x = 6.1 + (i % 2) * 3.35, y = 1.9 + Math.floor(i / 2) * 2.45;
      card(s, x, y, 3.25, 2.35, `reason-${i + 1}`, PANEL);
      s.addText([{ text: h, options: { bold: true, color: AMBER, fontSize: 20, breakLine: true } }, { text: d, options: { color: FG, fontSize: 16 } }], tb({ x: x + 0.25, y: y + 0.3, w: 2.8, h: 1.8, paraSpaceAfter: 8, objectName: `reason-${i + 1}-text` }));
    });
  }

  await pres.writeFile({ fileName: OUT });
  await applyTheme(OUT, THEME);
  console.log("wrote", OUT);
})().catch((e) => { console.error(e); process.exit(1); });
