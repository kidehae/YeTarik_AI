import { Controller, Get, Post ,Param, NotFoundException } from '@nestjs/common';
import { IngestionService } from './ingestion.service';

@Controller('ingestion')
export class IngestionController {
  constructor(private readonly ingestionService: IngestionService) {}

  /**
   * GET /ingestion/files
   * Lists all PDF files placed inside the `assets/pdfs` folder.
   */
  @Get('files')
  getAvailableFiles() {
    const files = this.ingestionService.getAvailablePdfs();
    return {
      message: 'Available PDFs in assets/pdfs directory',
      count: files.length,
      files,
    };
  }

  /**
   * GET /ingestion/parse/:filename
   * Parses and cleans a single PDF by filename (e.g., /ingestion/parse/01_Ancient_Nubia_and_Meroitic_Kingdom.pdf)
   * Returns metadata and a sample snippet of the cleaned text.
   */
  @Get('parse/:filename')
  async parsePdfFile(@Param('filename') filename: string) {
    try {
      const result = await this.ingestionService.processPdfByName(filename);
      
      return {
        success: true,
        filename: result.filename,
        totalPagesExtracted: result.totalPages,
        // Preview the first 2 pages to verify clean formatting
        samplePages: result.pages.slice(0, 2).map((p) => ({
          pageNumber: p.pageNumber,
          snippet: p.text.substring(0, 300) + '...',
          totalCharacters: p.text.length,
        })),
      };
    } catch (error) {

        if (error instanceof Error) {
            throw new NotFoundException(error.message);
        }
        throw new NotFoundException("Unknown error occurred");
    }
  }

  /**
   * GET /ingestion/test-all
   * Runs text extraction across all PDFs in `assets/pdfs` to verify structure and clean parsing.
   */
  @Get('test-all')
  async testAllPdfs() {
    const files = this.ingestionService.getAvailablePdfs();
    if (files.length === 0) {
      return {
        message: 'No PDF files found in assets/pdfs directory. Please place your divided PDFs there first.',
      };
    }

    const summary: {
        filename: string;
        extractedPages: number;
        sampleText: string;
    }[] = [];

    for (const filename of files) {
      const result = await this.ingestionService.processPdfByName(filename);
      summary.push({
        filename: result.filename,
        extractedPages: result.totalPages,
        sampleText: result.pages[0]?.text.substring(0, 150) + '...' || 'Empty page',
      });
    }

    return {
      message: 'Successfully processed all PDFs in assets/pdfs',
      totalFilesProcessed: summary.length,
      summary,
    };
  }
  @Get('test-chunks/:filename')
async testChunking(@Param('filename') filename: string) {
  const result = await this.ingestionService.processPdfByName(filename);
  
  // Use filename without extension as section title placeholder
  const sectionTitle = filename.replace('.pdf', ''); 
  
  const chunks = this.ingestionService.generateChunksForDocument(
    filename,
    sectionTitle,
    result.pages
  );

  return {
    success: true,
    filename,
    totalChunksGenerated: chunks.length,
    sampleChunk: chunks[0],
  };
}

@Post('process/:filename')
  async processAndStoreSingle(@Param('filename') filename: string) {
    return await this.ingestionService.embedAndStorePdf(filename);
  }

  /**
   * POST /ingestion/process-all
   * Batch processes all PDFs in assets/pdfs into Supabase pgvector
   */
  @Post('process-all')
  async processAndStoreAll() {
    const files = this.ingestionService.getAvailablePdfs();
    const results: {
      filename: string;
      success: boolean;
      documentId: number;
      sectionId: number;
      totalChunksEmbeddedAndStored: number;
    }[] = [];

    for (const filename of files) {
      const res = await this.ingestionService.embedAndStorePdf(filename);
      results.push({ filename, ...res });
    }

    return {
      message: 'All PDFs successfully embedded and stored in Supabase pgvector',
      totalFilesProcessed: results.length,
      details: results,
    };
  }
}
