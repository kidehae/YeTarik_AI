import { Injectable, InternalServerErrorException, NotFoundException } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';

export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
}

@Injectable()
export class MessagesService {
  constructor(private readonly supabaseService: SupabaseService) {}

  /**
   * 1. Save a single message (User or AI)
   */
  async saveMessage(chatId: string, role: 'user' | 'assistant', content: string, sources: any[] = []) {
    const supabase = this.supabaseService.getClient();

    const { data, error } = await supabase
      .from('messages')
      .insert({
        chat_id: chatId,
        role,
        content,
        sources,
      })
      .select()
      .single();

    if (error) {
      throw new InternalServerErrorException(error.message);
    }

    return data;
  }

  /**
   * 2. Get all messages for a specific chat (For frontend chat history view)
   */
  async getMessagesByChatId(chatId: string) {
    const supabase = this.supabaseService.getClient();

    const { data, error } = await supabase
      .from('messages')
      .select('*')
      .eq('chat_id', chatId)
      .order('created_at', { ascending: true });

    if (error) {
      throw new InternalServerErrorException(error.message);
    }

    return data;
  }

  /**
   * 3. Fetch recent N messages formatted specifically for RAG Memory context
   */
  async getRecentMessages(chatId: string, limit = 6): Promise<ChatMessage[]> {
    const supabase = this.supabaseService.getClient();

    const { data, error } = await supabase
      .from('messages')
      .select('role, content, created_at')
      .eq('chat_id', chatId)
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error || !data) {
      return [];
    }

    // Reverse to return in chronological order [oldest -> newest]
    return data.reverse().map((msg) => ({
      role: msg.role as 'user' | 'assistant',
      content: msg.content,
    }));
  }
}