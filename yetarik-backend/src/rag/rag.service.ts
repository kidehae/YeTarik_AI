
import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import { ConfigService } from '@nestjs/config';
import { MessagesService, ChatMessage } from '../messages/messages.service';
import OpenAI from 'openai';
import { pipeline, FeatureExtractionPipeline } from '@xenova/transformers';

export interface SearchResult {
  id: string;
  chunk_text: string;
  page_number: number;
  section_title: string;
  pdf_name: string;
  similarity: number;
}

@Injectable()
export class RagService implements OnModuleInit {
  private readonly logger = new Logger(RagService.name);
  private groqClient: OpenAI;
  private embedder!: FeatureExtractionPipeline;

  constructor(
    private readonly supabaseService: SupabaseService,
    private readonly configService: ConfigService,
    private readonly messagesService: MessagesService,
  ) {
    this.groqClient = new OpenAI({
      apiKey: this.configService.get<string>('GROQ_API_KEY'),
      baseURL: 'https://api.groq.com/openai/v1',
    });
  }

  async onModuleInit() {
    this.logger.log('Loading BGE retrieval pipeline...');
    this.embedder = await pipeline('feature-extraction', 'Xenova/bge-small-en-v1.5');
    this.logger.log('BGE embedding pipeline ready.');
  }

  /**
   * 1. Embed user query locally using BGE prefix & fetch matching chunks
   */
  async retrieveRelevantChunks(
    query: string,
    matchCount = 6,
    matchThreshold = 0.15,
  ): Promise<SearchResult[]> {
    const supabase = this.supabaseService.getClient();

    // CRITICAL FOR BGE: Prepend instruction for queries
    const formattedQuery = `Represent this sentence for searching relevant passages: ${query}`;

    // Generate 384-dim query vector using cls pooling
    const output = await this.embedder(formattedQuery, {
      pooling: 'cls',
      normalize: true,
    });
    const queryEmbedding = Array.from(output.data);

    // Call Supabase RPC function
    const { data, error } = await supabase.rpc('match_chunks', {
      query_embedding: queryEmbedding,
      match_threshold: matchThreshold,
      match_count: matchCount,
    });

    if (error) {
      this.logger.error(`Error matching chunks: ${error.message}`);
      throw error;
    }

    this.logger.log(`Retrieved ${data?.length || 0} chunks for query: "${query}"`);
    return data as SearchResult[];
  }

  /**
   * 2. Single-turn RAG Completion (Original method preserved)
   */
  async answerQuestion(question: string) {
    const contextChunks = await this.retrieveRelevantChunks(question, 10, 0.15);

    if (!contextChunks || contextChunks.length === 0) {
      return {
        answer: 'I could not find relevant historical references in the database to answer your question.',
        sources: [],
      };
    }

    const contextText = contextChunks
      .map(
        (c, idx) =>
          `[Source ${idx + 1} | Document: ${c.pdf_name} | Page: ${c.page_number}]\n${c.chunk_text}`,
      )
      .join('\n\n---\n\n');

    const systemPrompt = `You are an expert historian assistant specializing in Ethiopian and Horn of Africa history.
Answer the user's question accurately using ONLY the provided context snippets below. 
If the answer cannot be determined from the context, clearly state that the information is not available in my sources.
Always cite your source documents when stating facts (e.g., [Document Name, Pg. X]).

Context:
${contextText}`;

    const completion = await this.groqClient.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: question },
      ],
      temperature: 0.2,
    });

    return {
      answer: completion.choices[0].message.content,
      sources: contextChunks.map((c) => ({
        document: c.pdf_name,
        page: c.page_number,
        similarity: (c.similarity * 100).toFixed(1) + '%',
      })),
    };
  }

  /**
   * 3. Multi-Turn RAG Completion with Conversation Memory (Step 5 Addition)
   */
  async answerQuestionWithMemory(chatId: string, question: string) {
    // A. Fetch recent history (last 6 messages = 3 back-and-forth turns)
    const history: ChatMessage[] = await this.messagesService.getRecentMessages(chatId, 6);

    // B. Retrieve context chunks for current query
    const contextChunks = await this.retrieveRelevantChunks(question, 10, 0.15);

    const sources = contextChunks.map((c) => ({
      document: c.pdf_name,
      page: c.page_number,
      similarity: (c.similarity * 100).toFixed(1) + '%',
    }));

    const contextText = contextChunks.length > 0
      ? contextChunks
          .map(
            (c, idx) =>
              `[Source ${idx + 1} | Document: ${c.pdf_name} | Page: ${c.page_number}]\n${c.chunk_text}`,
          )
          .join('\n\n---\n\n')
      : 'No specific context snippets found in database.';

    // C. Construct System Prompt with Context
    const systemPrompt = `You are an expert historian assistant specializing in Ethiopian and Horn of Africa history.
Answer the user's question accurately using the provided context snippets below and conversation history. 
If the answer cannot be determined from the context, state that clearly while maintaining context from past exchanges.
Always cite your source documents when stating facts (e.g., [Document Name, Pg. X]).

Context:
${contextText}`;

    // D. Format message payload: System + Conversation Memory + Current User Question
    const formattedMessages: OpenAI.Chat.Completions.ChatCompletionMessageParam[] = [
      { role: 'system', content: systemPrompt },
      ...history.map((msg) => ({
        role: msg.role as 'user' | 'assistant',
        content: msg.content,
      })),
      { role: 'user', content: question },
    ];

    // E. Request completion from Groq
    const completion = await this.groqClient.chat.completions.create({
      model: 'llama-3.3-70b-versatile',
      messages: formattedMessages,
      temperature: 0.2,
    });

    const aiAnswer = completion.choices[0]?.message?.content || 'No response generated.';

    // F. Persist user prompt and assistant answer to messages table
    await this.messagesService.saveMessage(chatId, 'user', question);
    await this.messagesService.saveMessage(chatId, 'assistant', aiAnswer, sources);

    return {
      answer: aiAnswer,
      sources,
    };
  }
}