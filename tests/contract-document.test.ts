import test from "node:test";
import assert from "node:assert/strict";
import { Document, Packer, Paragraph } from "docx";
import { PDFDocument, StandardFonts } from "pdf-lib";
import { DOCUMENT_MAX_BYTES, DocumentError, readDocumentText } from "../lib/contracts/document";

const TEXT = "PRODUCER AGREEMENT. This agreement is made between Jordan Lee and Sam Beats for the track Night Drive. The Artist will pay a flat fee of $500 on delivery of the final mix. The Producer assigns all right, title and interest in the master recording to the Artist.";

function asFile(name: string, type: string, bytes: Uint8Array | Buffer) {
  const b = new Uint8Array(bytes);
  return { name, type, size: b.byteLength, arrayBuffer: async () => b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength) as ArrayBuffer };
}

async function makePdf(text: string): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const page = pdf.addPage([612, 792]);
  // pdf-lib draws one line at a time; wrap by hand.
  const words = text.split(" ");
  let line = "";
  let y = 740;
  for (const w of words) {
    if (font.widthOfTextAtSize(`${line} ${w}`, 11) > 520) {
      page.drawText(line, { x: 40, y, size: 11, font });
      y -= 16;
      line = w;
    } else line = line ? `${line} ${w}` : w;
  }
  page.drawText(line, { x: 40, y, size: 11, font });
  return pdf.save();
}

test("a text file is read as is", async () => {
  const d = await readDocumentText(asFile("deal.txt", "text/plain", Buffer.from(TEXT)));
  assert.equal(d.source, "text");
  assert.equal(d.text, TEXT);
  assert.equal(d.name, "deal.txt");
});

test("a PDF with a text layer is read from the layer, no OCR needed", async () => {
  const pdf = await makePdf(TEXT);
  const d = await readDocumentText(asFile("deal.pdf", "application/pdf", pdf));
  assert.equal(d.source, "pdf");
  assert.equal(d.pages, 1);
  assert.match(d.text, /flat fee of \$500/);
  assert.match(d.text, /Sam Beats/);
});

test("a Word file is read", async () => {
  const doc = new Document({ sections: [{ children: [new Paragraph(TEXT), new Paragraph("Governing law: Georgia.")] }] });
  const buf = await Packer.toBuffer(doc);
  const d = await readDocumentText(asFile("deal.docx", "application/vnd.openxmlformats-officedocument.wordprocessingml.document", buf));
  assert.equal(d.source, "docx");
  assert.match(d.text, /Night Drive/);
  assert.match(d.text, /Governing law: Georgia/);
});

test("unsupported, mislabeled, empty and oversized files are refused with a plain reason", async () => {
  const err = async (f: ReturnType<typeof asFile>) => readDocumentText(f).then(() => null, (e: unknown) => e);

  const exe = await err(asFile("deal.exe", "application/octet-stream", Buffer.from("MZ")));
  assert.ok(exe instanceof DocumentError && exe.status === 415);

  // Says PDF, is a text file.
  const fake = await err(asFile("deal.pdf", "application/pdf", Buffer.from(TEXT)));
  assert.ok(fake instanceof DocumentError && fake.status === 415);
  assert.match(String((fake as Error).message), /doesn't look like/);

  const empty = await err(asFile("deal.txt", "text/plain", Buffer.alloc(0)));
  assert.ok(empty instanceof DocumentError && empty.status === 422);

  const big = { name: "deal.pdf", type: "application/pdf", size: DOCUMENT_MAX_BYTES + 1, arrayBuffer: async () => new ArrayBuffer(0) };
  const tooBig = await err(big);
  assert.ok(tooBig instanceof DocumentError && tooBig.status === 422);
  assert.match(String((tooBig as Error).message), /15 MB/);
});

test("a photo or a scanned PDF with no readable text and no OCR gives a clear message, not an empty analysis", async () => {
  const prev = process.env.AI_GATEWAY_API_KEY;
  delete process.env.AI_GATEWAY_API_KEY; // OCR needs the model gateway
  try {
    const png = Buffer.from("89504e470d0a1a0a0000000d49484452", "hex");
    const e1 = await readDocumentText(asFile("scan.png", "image/png", png)).then(() => null, (e: unknown) => e);
    assert.ok(e1 instanceof DocumentError);
    assert.match(String((e1 as Error).message), /No readable text/);

    const blank = await PDFDocument.create();
    blank.addPage([612, 792]);
    const e2 = await readDocumentText(asFile("scan.pdf", "application/pdf", await blank.save())).then(() => null, (e: unknown) => e);
    assert.ok(e2 instanceof DocumentError);
    assert.match(String((e2 as Error).message), /No readable text/);
  } finally {
    if (prev !== undefined) process.env.AI_GATEWAY_API_KEY = prev;
  }
});
