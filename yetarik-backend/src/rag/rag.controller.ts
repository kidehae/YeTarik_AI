// import { Controller, Post, Body } from '@nestjs/common';
// import { RagService } from './rag.service';

// @Controller('rag')
// export class RagController {
//   constructor(private readonly ragService: RagService) {}

//   @Post('query')
//   async query(@Body('question') question: string) {
//     return await this.ragService.answerQuestion(question);
//   }
// }

import { Controller, Post, Body, Param, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { RagService } from './rag.service';
import { ChatsService } from '../chats/chats.service';

@Controller('rag')
@UseGuards(AuthGuard('jwt'))
export class RagController {
  constructor(
    private readonly ragService: RagService,
    private readonly chatsService: ChatsService,
  ) {}

  @Post('chats/:chatId/ask')
  async askQuestion(
    @Param('chatId') chatId: string,
    @Body('question') question: string,
  ) {
    // 1. Generate answer with multi-turn memory & persist messages
    const result = await this.ragService.answerQuestionWithMemory(chatId, question);

    // 2. Trigger auto-title generation in the background (non-blocking)
    this.chatsService.generateAndSaveTitle(chatId, question);

    return result;
  }
}