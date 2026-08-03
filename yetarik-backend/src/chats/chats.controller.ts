import { Controller, Post, Get, Delete, Patch , Body, Param, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ChatsService } from './chats.service';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import type { UserPayload } from '../auth/decorators/current-user.decorator';

@Controller('chats')
@UseGuards(AuthGuard('jwt'))
export class ChatsController {
  constructor(private readonly chatsService: ChatsService) {}

  @Post()
  create(@CurrentUser() user: UserPayload, @Body('title') title?: string) {
    return this.chatsService.createChat(user.userId, title);
  }

  @Get(':id')
  findOne(@CurrentUser() user: UserPayload, @Param('id') id: string) {
    return this.chatsService.getChatById(user.userId, id);
  }

  @Get()
  findAll(@CurrentUser() user: UserPayload) {
    return this.chatsService.getChats(user.userId);
  }

  @Delete(':id')
  remove(@CurrentUser() user: UserPayload, @Param('id') id: string) {
    return this.chatsService.deleteChat(user.userId, id);
  }

  @Patch(':id')
  async updateTitle(
    @Param('id') id: string,
    @CurrentUser() user: UserPayload,
    @Body('title') title: string,
  ) {
    return this.chatsService.updateTitle(id, user.userId, title);
  }
}
