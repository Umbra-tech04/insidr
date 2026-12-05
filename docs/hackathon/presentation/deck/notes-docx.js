// Builds the Word speaker notes from script.json (same text as the slide notes). Run: node notes-docx.js
const fs = require("fs");
const { Document, Packer, Paragraph, TextRun, HeadingLevel, TabStopType } = require("docx");

const OUT = "C:/hackathon/insidRS_speaker_notes_6min.docx";
const S = JSON.parse(fs.readFileSync(process.argv[2] || "script.json", "utf8"));

// "**x**" -> bold runs
const runs = (line) => line.split(/(\*\*[^*]+\*\*)/).filter(Boolean)
  .map((p) => p.startsWith("**") ? new TextRun({ text: p.slice(2, -2), bold: true }) : new TextRun(p));

const children = [
  new Paragraph({ heading: HeadingLevel.TITLE, children: [new TextRun(S.title)] }),
  new Paragraph({ children: runs(S.intro) }),
];
for (const p of S.parts) {
  children.push(new Paragraph({
    heading: HeadingLevel.HEADING_1,
    tabStops: [{ type: TabStopType.RIGHT, position: 9638 }],
    children: [new TextRun(p.heading), new TextRun({ text: `\t${p.time}`, color: "888888", bold: false })],
  }));
  for (const t of p.text) children.push(new Paragraph({ children: runs(t) }));
}

const doc = new Document({
  styles: {
    default: { document: { run: { font: "Calibri", size: 24 }, paragraph: { spacing: { after: 120, line: 300 } } } },
    paragraphStyles: [
      { id: "Title", name: "Title", basedOn: "Normal", run: { font: "Arial", size: 40, bold: true }, paragraph: { spacing: { before: 0, after: 200 }, keepNext: true } },
      { id: "Heading1", name: "Heading 1", basedOn: "Normal", next: "Normal", run: { font: "Arial", size: 28, bold: true, color: "1E5631" }, paragraph: { spacing: { before: 320, after: 120 }, keepNext: true, outlineLevel: 0 } },
    ],
  },
  sections: [{ properties: { page: { margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } }, children }],
});
Packer.toBuffer(doc).then((b) => { fs.writeFileSync(OUT, b); console.log("wrote", OUT); });
