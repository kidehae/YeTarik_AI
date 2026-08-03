import { Controller, Get, Param, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { MessagesService } from './messages.service';

@Controller('chats/:chatId/messages')
@UseGuards(AuthGuard('jwt'))
export class MessagesController {
  constructor(private readonly messagesService: MessagesService) {}

  @Get()
  async getMessagesByChatId(@Param('chatId') chatId: string) {
    return this.messagesService.getMessagesByChatId(chatId);
  }
}