import { Injectable, NotFoundException } from '@nestjs/common';
import { SupabaseService } from '../supabase/supabase.service';

@Injectable()
export class ChatsService {
  constructor(private readonly supabaseService: SupabaseService) {}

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
