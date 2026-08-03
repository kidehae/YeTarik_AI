// import { Module } from '@nestjs/common';
// import { AppController } from './app.controller';
// import { AppService } from './app.service';
// import { SupabaseModule } from './supabase/supabase.module';
// import { IngestionModule } from './ingestion/ingestion.module';

// @Module({
//   imports: [SupabaseModule, IngestionModule],
//   controllers: [AppController],
//   providers: [AppService],
// })
// export class AppModule {}


import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { AppController } from './app.controller';
import { AppService } from './app.service';

import { SupabaseModule } from './supabase/supabase.module';
import { IngestionModule } from './ingestion/ingestion.module';
import { RagModule } from './rag/rag.module';
import { AuthModule } from './auth/auth.module';
import { ChatsModule } from './chats/chats.module';
import {MessagesModule} from './messages/messages.module'

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    SupabaseModule,
    IngestionModule,
    RagModule,
    AuthModule,
    ChatsModule,
    MessagesModule
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}