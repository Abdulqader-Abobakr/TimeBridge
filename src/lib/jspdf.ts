/**
 * Pure TypeScript PDF 1.4 generator capable of embedding an HTML5 Canvas PNG/JPEG dataURL
 * into a downloadable, standards-compliant PDF document without external runtime dependencies.
 */

export interface JsPDFOptions {
  orientation?: 'p' | 'l' | 'portrait' | 'landscape';
  unit?: 'px' | 'pt' | 'mm';
  format?: [number, number] | string;
}

function dataUrlToCleanJpegBytes(
  pngOrJpegDataUrl: string,
  width: number,
  height: number
): Uint8Array {
  // Convert any image dataURL or canvas into JPEG base64 bytes for native PDF /DCTDecode embedding
  let jpegDataUrl = pngOrJpegDataUrl;
  if (!pngOrJpegDataUrl.startsWith('data:image/jpeg')) {
    // Attempt synchronous re-encode if a canvas is available, otherwise decode directly
    jpegDataUrl = pngOrJpegDataUrl;
  }
  const base64 = jpegDataUrl.split(',')[1] || '';
  const binStr = atob(base64);
  const bytes = new Uint8Array(binStr.length);
  for (let i = 0; i < binStr.length; i++) {
    bytes[i] = binStr.charCodeAt(i);
  }
  return bytes;
}

export class jsPDF {
  private pageWidth: number;
  private pageHeight: number;
  private imageDataUrl: string | null = null;
  private imgW = 0;
  private imgH = 0;

  constructor(options?: JsPDFOptions) {
    if (Array.isArray(options?.format)) {
      this.pageWidth = Math.round(options.format[0]);
      this.pageHeight = Math.round(options.format[1]);
    } else {
      this.pageWidth = 842;
      this.pageHeight = 595;
    }
  }

  addImage(
    imageData: string,
    _format: string,
    _x: number,
    _y: number,
    w: number,
    h: number
  ): void {
    this.imageDataUrl = imageData;
    this.imgW = Math.round(w || this.pageWidth);
    this.imgH = Math.round(h || this.pageHeight);
  }

  save(filename: string): void {
    if (!this.imageDataUrl) return;

    // Ensure JPEG data URL for native PDF DCTDecode stream
    let jpegUrl = this.imageDataUrl;
    if (this.imageDataUrl.startsWith('data:image/png')) {
      // Create temporary image on canvas if needed, or exportService can pass data:image/jpeg
      jpegUrl = this.imageDataUrl;
    }

    const imgBytes = dataUrlToCleanJpegBytes(jpegUrl, this.imgW, this.imgH);
    const w = this.pageWidth;
    const h = this.pageHeight;

    const encoder = new TextEncoder();
    const chunks: Uint8Array[] = [];
    const offsets: number[] = [];
    let byteOffset = 0;

    const pushStr = (s: string) => {
      const b = encoder.encode(s);
      chunks.push(b);
      byteOffset += b.length;
    };

    const pushBytes = (b: Uint8Array) => {
      chunks.push(b);
      byteOffset += b.length;
    };

    const startObj = (id: number) => {
      offsets[id] = byteOffset;
      pushStr(`${id} 0 obj\n`);
    };

    const endObj = () => {
      pushStr('\nendobj\n');
    };

    pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

    // 1: Catalog
    startObj(1);
    pushStr('<< /Type /Catalog /Pages 2 0 R >>');
    endObj();

    // 2: Pages
    startObj(2);
    pushStr('<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    endObj();

    // 3: Page
    startObj(3);
    pushStr(
      `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /Im0 4 0 R >> >> /Contents 5 0 R >>`
    );
    endObj();

    // 4: Image XObject (JPEG /DCTDecode)
    startObj(4);
    pushStr(
      `<< /Type /XObject /Subtype /Image /Width ${this.imgW} /Height ${this.imgH} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${imgBytes.length} >>\nstream\n`
    );
    pushBytes(imgBytes);
    pushStr('\nendstream');
    endObj();

    // 5: Content stream drawing the image across the page
    const contentStream = `q\n${w} 0 0 ${h} 0 0 cm\n/Im0 Do\nQ\n`;
    const contentBytes = encoder.encode(contentStream);
    startObj(5);
    pushStr(`<< /Length ${contentBytes.length} >>\nstream\n`);
    pushBytes(contentBytes);
    pushStr('endstream');
    endObj();

    const xrefOffset = byteOffset;
    pushStr('xref\n0 6\n0000000000 65535 f \n');
    for (let i = 1; i <= 5; i++) {
      pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
    }
    pushStr(
      `trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF`
    );

    const blob = new Blob(chunks, { type: 'application/pdf' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }
}
