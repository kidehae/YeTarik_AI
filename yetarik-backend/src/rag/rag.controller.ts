import { Controller, Post, Body, Param, UseGuards, Sse, Query } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Observable } from 'rxjs';
import { RagService } from './rag.service';
import { ChatsService } from '../chats/chats.service';

@Controller('rag')
@UseGuards(AuthGuard('jwt'))
export class RagController {
  constructor(
    private readonly ragService: RagService,
    private readonly chatsService: ChatsService,
  ) {}

  // Non-streaming endpoint (preserved)
  @Post('chats/:chatId/ask')
  async askQuestion(
    @Param('chatId') chatId: string,
    @Body('question') question: string,
  ) {
    const result = await this.ragService.answerQuestionWithMemory(chatId, question);
    this.chatsService.generateAndSaveTitle(chatId, question);
    return result;
  }

  // SSE streaming endpoint
  // GET /rag/chats/:chatId/stream?question=...
  @Sse('chats/:chatId/stream')
  streamQuestion(
    @Param('chatId') chatId: string,
    @Query('question') question: string,
  ): Observable<MessageEvent> {
    return this.ragService.streamQuestionWithMemory(chatId, question);
  }
}
