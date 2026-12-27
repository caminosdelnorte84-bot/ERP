import { create } from 'zustand';
import { supabase } from '../lib/supabase';

export interface Message {
  id: string;
  conversation_id: string;
  direction: 'inbound' | 'outbound';
  sender_type: 'contact' | 'agent' | 'bot';
  content: string;
  content_type: string;
  created_at: string;
  external_id?: string;
}

export interface Conversation {
  id: string;
  contact_id: string;
  channel_id: string;
  status: 'open' | 'pending' | 'resolved' | 'archived';
  assigned_to?: string;
  last_message_at: string;
}

interface CrmState {
  messages: Message[];
  conversations: Conversation[];
  activeConversationId: string | null;
  isLoading: boolean;
  
  fetchMessages: (conversationId: string) => Promise<void>;
  sendMessage: (conversationId: string, content: string) => Promise<void>;
  setActiveConversation: (id: string | null) => void;
}

export const useCrmStore = create<CrmState>((set, get) => ({
  messages: [],
  conversations: [],
  activeConversationId: null,
  isLoading: false,

  fetchMessages: async (conversationId) => {
    set({ isLoading: true });
    const { data, error } = await supabase
      .from('cmr_messages')
      .select('*')
      .eq('conversation_id', conversationId)
      .order('created_at', { ascending: true });
    if (!error && data) set({ messages: data as Message[] });
    set({ isLoading: false });
  },

  sendMessage: async (conversationId, content) => {
    const { error } = await supabase.from('cmr_messages').insert({
      company_id: 'current', // resolved via RLS / auth
      conversation_id: conversationId,
      direction: 'outbound',
      sender_type: 'agent',
      content,
      content_type: 'text',
    });
    if (!error) get().fetchMessages(conversationId);
  },

  setActiveConversation: (id) => set({ activeConversationId: id }),
}));
