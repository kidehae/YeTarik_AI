import { Module } from '@nestjs/common';
import { RagService } from './rag.service';
import { RagController } from './rag.controller';
import { SupabaseModule } from '../supabase/supabase.module'; // Adjust path if needed

@Module({
  imports: [SupabaseModule], // Make sure SupabaseService is accessible here
  controllers: [RagController],
  providers: [RagService],
  exports: [RagService],
})
export class RagModule {}