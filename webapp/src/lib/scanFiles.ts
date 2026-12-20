/*
 * Photos and PDFs a teacher picks for the AI to read. A phone photo is 4 to 12 MB, but one upload to the server may only be
 * about 4.5 MB in all (a limit of the hosting), so photos are turned the right way up and shrunk here, in the browser, just
 * enough for all of them to fit. Text stays sharp: the AI reads a page well from about 1400 pixels.
 */
export type ScanFile = { id: string; name: string; kind: "image" | "pdf"; file: File; preview: string; small: boolean; /** Degrees clockwise. */ turn: number };
export type ReadyFile = { mimeType: string; data: string };

export const MAX_SCAN_FILES = 10;
export const SCAN_ACCEPT = "image/png,image/jpeg,image/webp,application/pdf";
/** Characters of base64 for all files together, leaving room for the rest of the request. */
const MAX_UPLOAD = 4_100_000;
/** Longest side in pixels and JPEG quality, best first. */
const STEPS: [side: number, quality: number][] = [[2200, 0.86], [1900, 0.8], [1700, 0.74], [1500, 0.68], [1400, 0.55]];

const MB = (chars: number) => (chars * 0.75) / 1_000_000;

async function openImage(file: File): Promise<ImageBitmap> {
  // "from-image" applies the rotation the phone stored with the photo. Without it a page can reach the AI sideways.
  return createImageBitmap(file, { imageOrientation: "from-image" });
}

function drawn(bitmap: ImageBitmap, side: number, quality: number, turn = 0): string {
  const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const sideways = turn % 180 !== 0;
  canvas.width = sideways ? height : width;
  canvas.height = sideways ? width : height;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser could not prepare the photo.");
  ctx.fillStyle = "#fff"; // a see-through screenshot would turn black
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.imageSmoothingQuality = "high";
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((turn * Math.PI) / 180);
  ctx.drawImage(bitmap, -width / 2, -height / 2, width, height);
  return canvas.toDataURL("image/jpeg", quality);
}

const base64Of = (dataUrl: string) => dataUrl.slice(dataUrl.indexOf(",") + 1);

function readPdf(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(`Could not read ${file.name}.`));
    reader.onload = () => resolve(base64Of(String(reader.result ?? "")));
    reader.readAsDataURL(file);
  });
}

/** Checks one picked file and makes its thumbnail. Throws a plain message when it cannot be used. */
export async function openScanFile(file: File): Promise<ScanFile> {
  const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  if (file.type === "application/pdf") {
    if (file.size * (4 / 3) > MAX_UPLOAD) throw new Error(`${file.name} is over ${Math.floor(MB(MAX_UPLOAD))} MB. Split the PDF, or add photos of its pages instead.`);
    return { id, name: file.name, kind: "pdf", file, preview: "", small: false, turn: 0 };
  }
  if (!SCAN_ACCEPT.split(",").includes(file.type)) throw new Error(`${file.name} is not a photo or PDF we can read. Use JPG, PNG, WEBP or PDF.`);
  let bitmap: ImageBitmap;
  try {
    bitmap = await openImage(file);
  } catch {
    throw new Error(`${file.name} could not be opened. It may be damaged.`);
  }
  const small = Math.max(bitmap.width, bitmap.height) < 900;
  const preview = drawn(bitmap, 320, 0.7);
  bitmap.close();
  return { id, name: file.name, kind: "image", file, preview, small, turn: 0 };
}

/** The same page turned clockwise by this much more. */
export async function turnScanFile(f: ScanFile, degrees: number): Promise<ScanFile> {
  const turn = (f.turn + degrees) % 360;
  const bitmap = await openImage(f.file);
  const preview = drawn(bitmap, 320, 0.7, turn);
  bitmap.close();
  return { ...f, turn, preview };
}

/** Turns the chosen files into what the server expects, at the best quality that fits in one upload. */
export async function packScanFiles(files: ScanFile[]): Promise<ReadyFile[]> {
  const pdfs = new Map<string, string>();
  for (const f of files) if (f.kind === "pdf") pdfs.set(f.id, await readPdf(f.file));
  const pdfSize = [...pdfs.values()].reduce((sum, d) => sum + d.length, 0);
  const images = files.filter((f) => f.kind === "image");

  for (const [side, quality] of STEPS) {
    let size = pdfSize;
    const ready = new Map(pdfs);
    for (const f of images) {
      if (size > MAX_UPLOAD) break;
      const bitmap = await openImage(f.file); // one at a time: ten open phone photos can use up a phone's memory
      const data = base64Of(drawn(bitmap, side, quality, f.turn));
      bitmap.close();
      ready.set(f.id, data);
      size += data.length;
    }
    if (size <= MAX_UPLOAD) return files.map((f) => ({ mimeType: f.kind === "pdf" ? "application/pdf" : "image/jpeg", data: ready.get(f.id) ?? "" }));
  }
  throw new Error("These files are too big to send together. Remove a page or two and scan the rest afterwards.");
}
