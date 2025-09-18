import { v4 as uuidv4 } from 'uuid';
import * as fs from 'fs';
import * as path from 'path';
import { Chat, ChatRoom, Message, User } from './types';

export class ChatManager {
  private chatRooms: Map<string, ChatRoom> = new Map();
  private chatsDirectory: string;

  constructor() {
    this.chatsDirectory = path.join(__dirname, '..', 'chats');
    this.ensureChatsDirectory();
  }

  private ensureChatsDirectory(): void {
    if (!fs.existsSync(this.chatsDirectory)) {
      fs.mkdirSync(this.chatsDirectory, { recursive: true });
    }
  }

  createChatRoom(): string {
    const chatId = uuidv4();
    const chatRoom: ChatRoom = {
      id: chatId,
      participants: new Map(),
      messages: [],
      startTime: new Date().toISOString(),
      isActive: true
    };
    
    this.chatRooms.set(chatId, chatRoom);
    return chatId;
  }

  addUserToChat(chatId: string, user: User): boolean {
    const chatRoom = this.chatRooms.get(chatId);
    if (!chatRoom || chatRoom.participants.size >= 2) {
      return false;
    }

    chatRoom.participants.set(user.id, user);
    return true;
  }

  removeUserFromChat(chatId: string, userId: string): void {
    const chatRoom = this.chatRooms.get(chatId);
    if (chatRoom) {
      chatRoom.participants.delete(userId);
      
      // If no participants left, end the chat
      if (chatRoom.participants.size === 0) {
        this.endChat(chatId);
      }
    }
  }

  addMessage(chatId: string, content: string, sender: string): Message | null {
    const chatRoom = this.chatRooms.get(chatId);
    if (!chatRoom || !chatRoom.isActive) {
      return null;
    }

    const message: Message = {
      id: uuidv4(),
      sender,
      content,
      timestamp: new Date().toISOString()
    };

    chatRoom.messages.push(message);
    return message;
  }

  setChatTone(chatId: string, tone: 'professional' | 'casual'): boolean {
    const chatRoom = this.chatRooms.get(chatId);
    if (!chatRoom) {
      return false;
    }

    chatRoom.tone = tone;
    return true;
  }

  getChatRoom(chatId: string): ChatRoom | undefined {
    return this.chatRooms.get(chatId);
  }

  endChat(chatId: string): void {
    const chatRoom = this.chatRooms.get(chatId);
    if (!chatRoom) {
      return;
    }

    chatRoom.isActive = false;
    
    // Generate JSON file
    this.saveChat(chatRoom);
    
    // Remove from active chats
    this.chatRooms.delete(chatId);
  }

  private saveChat(chatRoom: ChatRoom): void {
    const chat: Chat = {
      chatId: chatRoom.id,
      tone: chatRoom.tone || 'casual',
      participants: Array.from(chatRoom.participants.values()).map(user => user.name),
      messages: chatRoom.messages,
      startTime: chatRoom.startTime,
      endTime: new Date().toISOString()
    };

    const fileName = `chat_${chatRoom.id}_${new Date().toISOString().split('T')[0]}.json`;
    const filePath = path.join(this.chatsDirectory, fileName);
    
    try {
      fs.writeFileSync(filePath, JSON.stringify(chat, null, 2));
      console.log(`Chat saved to: ${filePath}`);
    } catch (error) {
      console.error('Error saving chat:', error);
    }
  }

  getActiveChatRooms(): ChatRoom[] {
    return Array.from(this.chatRooms.values()).filter(room => room.isActive);
  }

  getChatParticipants(chatId: string): User[] {
    const chatRoom = this.chatRooms.get(chatId);
    return chatRoom ? Array.from(chatRoom.participants.values()) : [];
  }
}
