

import { Module } from '@nestjs/common';
import { RagService } from './rag.service';
import { RagController } from './rag.controller';
import { SupabaseModule } from '../supabase/supabase.module';
import { MessagesModule } from '../messages/messages.module';
import { ChatsModule } from '../chats/chats.module';

@Module({
  imports: [SupabaseModule, MessagesModule, ChatsModule],
  controllers: [RagController],
  providers: [RagService],
})
export class RagModule {}