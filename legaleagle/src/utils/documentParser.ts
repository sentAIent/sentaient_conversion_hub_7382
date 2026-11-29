import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import mammoth from 'mammoth';

// Configure pdfjs worker using Vite's URL import
pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface ParsedDocumentResult {
  text: string;
  pageCount: number;
  charCount: number;
}

export async function parseDocumentWithMeta(file: File): Promise<ParsedDocumentResult> {
  const extension = file.name.split('.').pop()?.toLowerCase();

  try {
    if (extension === 'txt' || extension === 'md') {
      const text = await file.text();
      // Estimate page count for plain text (~2500 chars/page)
      const pageCount = Math.max(1, Math.ceil(text.length / 2500));
      return { text: text.trim(), pageCount, charCount: text.length };
    }
    
    if (extension === 'pdf') {
      const arrayBuffer = await file.arrayBuffer();
      const uint8Array = new Uint8Array(arrayBuffer);
      const pdf = await pdfjsLib.getDocument({ data: uint8Array }).promise;
      let fullText = '';
      
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        // @ts-ignore
        const pageText = content.items.map((item) => item.str).join(' ');
        fullText += `\n--- [Page ${i} of ${pdf.numPages}] ---\n${pageText}\n\n`;
      }
      
      const clean = fullText.trim();
      return { text: clean, pageCount: pdf.numPages, charCount: clean.length };
    }
    
    if (extension === 'docx') {
      const arrayBuffer = await file.arrayBuffer();
      const result = await mammoth.extractRawText({ arrayBuffer });
      const text = result.value.trim();
      const pageCount = Math.max(1, Math.ceil(text.length / 2500));
      return { text, pageCount, charCount: text.length };
    }
    
    throw new Error(`Unsupported file format: .${extension}`);
  } catch (error: any) {
    console.error('Error parsing document:', error);
    throw new Error(`Failed to parse ${file.name}: ${error.message}`);
  }
}

export async function parseDocument(file: File): Promise<string> {
  const result = await parseDocumentWithMeta(file);
  return result.text;
}
