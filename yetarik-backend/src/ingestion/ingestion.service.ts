import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import { ConfigService } from '@nestjs/config';
import pdfParse from 'pdf-parse';
import * as fs from 'fs';
import * as path from 'path';
import OpenAI from 'openai';
import { pipeline, FeatureExtractionPipeline } from '@xenova/transformers';

export interface ExtractedPage {
  pageNumber: number;
  text: string;
}

export interface ProcessedChunk {
  documentName: string;
  sectionTitle: string;
  chunkText: string;
  pageNumber: number;
}

@Injectable()
export class IngestionService implements OnModuleInit {
  private readonly logger = new Logger(IngestionService.name);
  private readonly pdfsDirectory = path.join(process.cwd(), 'assets', 'pdfs');
  private groqClient: OpenAI;
  private embedder!: FeatureExtractionPipeline;

  constructor(
    private readonly supabaseService: SupabaseService,
    private readonly configService: ConfigService,
  ) {
    // Configured OpenAI SDK client pointing directly to Groq's API endpoint
    this.groqClient = new OpenAI({
      apiKey: this.configService.get<string>('GROQ_API_KEY'),
      baseURL: 'https://api.groq.com/openai/v1',
    });
  }

  async onModuleInit() {
    // Initialize feature extraction model locally for text embeddings
    this.logger.log('Loading BGE retrieval pipeline...');
    this.embedder = await pipeline('feature-extraction', 'Xenova/bge-small-en-v1.5');
    this.logger.log('Embedding pipeline ready.');
  }

  getAvailablePdfs(): string[] {
    if (!fs.existsSync(this.pdfsDirectory)) {
      fs.mkdirSync(this.pdfsDirectory, { recursive: true });
      return [];
    }
    return fs.readdirSync(this.pdfsDirectory).filter((file) => file.endsWith('.pdf'));
  }

  async processPdfByName(filename: string) {
    const filePath = path.join(this.pdfsDirectory, filename);
    if (!fs.existsSync(filePath)) {
      throw new Error(`PDF file not found at path: ${filePath}`);
    }

    const pdfBuffer = fs.readFileSync(filePath);
    const data = await pdfParse(pdfBuffer);
    const rawPages = data.text.split(/\n\s*\n/);
    const extractedPages: ExtractedPage[] = [];

    for (let i = 0; i < rawPages.length; i++) {
      const cleaned = this.cleanPageText(rawPages[i]);
      if (cleaned.length > 30) {
        extractedPages.push({
          pageNumber: i + 1,
          text: cleaned,
        });
      }
    }

    return {
      filename,
      totalPages: extractedPages.length,
      pages: extractedPages,
    };
  }

  private cleanPageText(text: string): string {
    if (!text) return '';
    return text
      .replace(/([a-z])([A-Z])/g, '$1 $2')
      .replace(/\.\s*\.\s*\.\s*\.\s*/g, '')
      .replace(/(XXV|XXVI|CONTENTS|ABYSSINIA|NUBIA|PAGE)/gi, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  generateChunksForDocument(
    filename: string,
    sectionTitle: string,
    extractedPages: ExtractedPage[],
    chunkCharSize: number = 2400,
    chunkOverlap: number = 400,
  ): ProcessedChunk[] {
    const chunks: ProcessedChunk[] = [];
    const step = chunkCharSize - chunkOverlap;

    for (const page of extractedPages) {
      const text = page.text;
      if (!text || text.length < 50) continue;

      let start = 0;
      while (start < text.length) {
        const end = Math.min(start + chunkCharSize, text.length);
        const chunkText = text.substring(start, end).trim();

        if (chunkText.length > 30) {
          chunks.push({
            documentName: filename,
            sectionTitle: sectionTitle,
            chunkText: chunkText,
            pageNumber: page.pageNumber,
          });
        }
        start += Math.max(step, 100);
      }
    }

    this.logger.log(`Generated ${chunks.length} chunks for ${filename}`);
    return chunks;
  }

  /**
   * Embed Chunks and Save to Supabase pgvector
   */
  async embedAndStorePdf(filename: string) {
    const supabase = this.supabaseService.getClient();

    this.logger.log(`Starting processing and embedding for ${filename}...`);

    // 1. Extract pages & generate chunks
    const parsedPdf = await this.processPdfByName(filename);
    const sectionTitle = filename.replace('.pdf', '');
    const chunks = this.generateChunksForDocument(filename, sectionTitle, parsedPdf.pages);

    if (chunks.length === 0) {
      throw new Error(`No valid text chunks were generated from ${filename}`);
    }

    // 2. Register Document in DB
    const { data: doc, error: docError } = await supabase
      .from('documents')
      .insert({
        pdf_name: filename,
        file_location: `assets/pdfs/${filename}`,
        processing_status: 'PROCESSING',
      })
      .select()
      .single();

    if (docError) throw docError;

    // 3. Register Section in DB
    const startPage = parsedPdf.pages[0]?.pageNumber || 1;
    const endPage = parsedPdf.pages[parsedPdf.pages.length - 1]?.pageNumber || 1;

    const { data: section, error: secError } = await supabase
      .from('sections')
      .insert({
        document_id: doc.id,
        section_title: sectionTitle,
        start_page: startPage,
        end_page: endPage,
      })
      .select()
      .single();

    if (secError) throw secError;

    // 4. Batch Embeddings & Store Chunks
    const batchSize = 10;
    let totalStored = 0;

    for (let i = 0; i < chunks.length; i += batchSize) {
      const batch = chunks.slice(i, i + batchSize);
      
      const recordsToInsert = await Promise.all(
        batch.map(async (chunk) => {
          // Generate embedding locally using Xenova transformers
          const output = await this.embedder(chunk.chunkText, {
            pooling: 'cls',
            normalize: true,
          });
          const embeddingArray = Array.from(output.data);

          return {
            section_id: section.id,
            document_id: doc.id,
            chunk_text: chunk.chunkText,
            page_number: chunk.pageNumber,
            embedding: embeddingArray,
            metadata: {
              pdf_name: filename,
              section_title: sectionTitle,
            },
          };
        }),
      );

      const { error: insertError } = await supabase
        .from('chunks')
        .insert(recordsToInsert);

      if (insertError) throw insertError;
      totalStored += batch.length;
      this.logger.log(`Embedded and stored ${totalStored}/${chunks.length} chunks...`);
    }

    // 5. Update Document Status to COMPLETED
    await supabase
      .from('documents')
      .update({ processing_status: 'COMPLETED' })
      .eq('id', doc.id);

    return {
      success: true,
      documentId: doc.id,
      sectionId: section.id,
      totalChunksEmbeddedAndStored: totalStored,
    };
  }
}