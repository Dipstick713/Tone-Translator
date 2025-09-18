export interface Message {
  id: string;
  sender: string;
  content: string;
  timestamp: string;
}

export interface Chat {
  chatId: string;
  tone: 'professional' | 'casual';
  participants: string[];
  messages: Message[];
  startTime: string;
  endTime?: string;
}

export interface User {
  id: string;
  name: string;
  isInitiator: boolean;
}

export interface WebSocketMessage {
  type: 'join' | 'message' | 'tone-select' | 'user-joined' | 'user-left' | 'chat-ended' | 'error' | 'connected' | 'create-chat' | 'create_chat' | 'chat_message' | 'leave_chat' | 'joined' | 'chat_created' | 'user_joined' | 'new_message';
  payload: any;
}

export interface JoinPayload {
  userId: string;
  userName: string;
  chatId?: string;
}

export interface MessagePayload {
  chatId: string;
  content: string;
  sender: string;
}

export interface ToneSelectPayload {
  chatId: string;
  tone: 'professional' | 'casual';
}

export interface ChatRoom {
  id: string;
  participants: Map<string, User>;
  messages: Message[];
  tone?: 'professional' | 'casual';
  startTime: string;
  isActive: boolean;
}
