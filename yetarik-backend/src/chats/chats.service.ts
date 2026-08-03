import { Injectable, NotFoundException, InternalServerErrorException } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';
import { ConfigService } from '@nestjs/config';
import Groq from 'groq-sdk';

@Injectable()
export class ChatsService {
  private groq: Groq;

  constructor(
    private readonly supabaseService: SupabaseService,
    private readonly configService: ConfigService,
  ) {
    this.groq = new Groq({
      apiKey: this.configService.get<string>('OPENAI_API_KEY'), // Your Groq API key variable
    });
  }

  // Auto-generate a short title using LLM
  async generateAndSaveTitle(chatId: string, firstMessage: string): Promise<string> {
    try {
      const completion = await this.groq.chat.completions.create({
        messages: [
          {
            role: 'system',
            content:
              'You are a title generator. Summarize the user question into a concise 3-5 word title. Return ONLY the title text. Do not use quotes, markdown, or punctuation.',
          },
          {
            role: 'user',
            content: firstMessage,
          },
        ],
        model: 'llama-3.1-8b-instant', // Fast, lightweight model for titles
        temperature: 0.3,
        max_tokens: 20,
      });

      const generatedTitle = completion.choices[0]?.message?.content?.trim() || 'New Conversation';

      // Update the chat title in Supabase
      const supabase = this.supabaseService.getClient();
      await supabase
        .from('chats')
        .update({ title: generatedTitle, updated_at: new Date().toISOString() })
        .eq('id', chatId);

      return generatedTitle;
    } catch (error) {
      console.error('Failed to generate title:', error);
      return 'New Conversation'; // Fallback gracefully if title generation fails
    }
  }

  // Update title manually (PATCH /chats/:id)
  async updateTitle(chatId: string, userId: string, title: string) {
    const supabase = this.supabaseService.getClient();

    const { data, error } = await supabase
      .from('chats')
      .update({ title, updated_at: new Date().toISOString() })
      .eq('id', chatId)
      .eq('user_id', userId)
      .select()
      .single();

    if (error) {
      throw new InternalServerErrorException(error.message);
    }

    return data;
  }
  async createChat(userId: string, title?: string) {
    const { data, error } = await this.supabaseService
      .getClient()
      .from('chats')
      .insert({ user_id: userId, title: title || 'New Conversation' })
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  }

  async getChatById(userId: string, chatId: string) {
    const { data, error } = await this.supabaseService
      .getClient()
      .from('chats')
      .select('*')
      .eq('id', chatId)
      .eq('user_id', userId)
      .single();

    if (error || !data) throw new NotFoundException('Chat not found');
    return data;
  }

  async getChats(userId: string) {
    const { data, error } = await this.supabaseService
      .getClient()
      .from('chats')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return data;
  }

  async deleteChat(userId: string, chatId: string) {
    const { error } = await this.supabaseService
      .getClient()
      .from('chats')
      .delete()
      .eq('id', chatId)
      .eq('user_id', userId);

    if (error) throw new Error(error.message);
    return { message: 'Chat deleted' };
  }
}
