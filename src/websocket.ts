import { WebSocket } from 'ws';
import { v4 as uuidv4 } from 'uuid';
import { ChatManager } from './chatManager';
import { WebSocketMessage, JoinPayload, MessagePayload, ToneSelectPayload, User } from './types';

export class WebSocketHandler {
  private chatManager: ChatManager;
  private connections: Map<string, { ws: WebSocket, user: User, chatId?: string }> = new Map();
  private activeConnections = new Map<WebSocket, User>();

  constructor(chatManager: ChatManager) {
    this.chatManager = chatManager;
  }

  handleConnection(ws: WebSocket): void {
    const connectionId = uuidv4();
    
    console.log(`New WebSocket connection: ${connectionId}`);

    // Send welcome message
    this.send(ws, {
      type: 'connected',
      payload: { message: 'Connected to chat server' }
    });

    ws.on('message', (data: any) => {
      try {
        const message: WebSocketMessage = JSON.parse(data.toString());
        this.handleMessage(connectionId, ws, message);
      } catch (error) {
        console.error('Error parsing WebSocket message:', error);
        this.sendError(ws, 'Invalid message format');
      }
    });

    ws.on('close', () => {
      this.handleDisconnection(connectionId);
    });

    ws.on('error', (error: Error) => {
      console.error('WebSocket error:', error);
      this.handleDisconnection(connectionId);
    });
  }

  private handleMessage(connectionId: string, ws: WebSocket, message: WebSocketMessage): void {
    console.log('Received message:', message); // Debug log
    
    switch (message.type) {
      case 'join':
        this.handleJoin(connectionId, ws, message.payload as JoinPayload);
        break;
      case 'create-chat':
        this.handleCreateChat(connectionId, ws, message.payload);
        break;
      case 'create_chat': // Also handle underscore version
        this.handleCreateChat(connectionId, ws, message.payload);
        break;
      case 'message':
        this.handleChatMessage(connectionId, message.payload as MessagePayload);
        break;
      case 'chat_message': // Also handle underscore version
        this.handleChatMessage(connectionId, message.payload as MessagePayload);
        break;
      case 'tone-select':
        this.handleToneSelect(connectionId, message.payload as ToneSelectPayload);
        break;
      case 'leave_chat':
        this.handleDisconnection(connectionId);
        break;
      default:
        console.log('Unknown message type:', message.type); // Debug log
        this.sendError(ws, `Unknown message type: ${message.type}`);
    }
  }

  private handleJoin(connectionId: string, ws: WebSocket, payload: JoinPayload): void {
    const user: User = {
      id: payload.userId || uuidv4(),
      name: payload.userName,
      isInitiator: !payload.chatId
    };

    let chatId = payload.chatId;
    
    // If no chatId provided, create a new chat room
    if (!chatId) {
      chatId = this.chatManager.createChatRoom();
      user.isInitiator = true;
    }

    // Add user to chat
    const success = this.chatManager.addUserToChat(chatId, user);
    if (!success) {
      this.sendError(ws, 'Unable to join chat room (may be full)');
      return;
    }

    // Store connection
    this.connections.set(connectionId, { ws, user, chatId });
    this.activeConnections.set(ws, user);

    // Send join confirmation
    this.send(ws, {
      type: 'joined',
      payload: {
        chatId,
        user,
        isInitiator: user.isInitiator,
        participants: this.chatManager.getChatParticipants(chatId)
      }
    });

    // Notify other participants
    this.broadcastToChat(chatId, {
      type: 'user_joined',
      payload: {
        userName: user.name,
        usersCount: this.chatManager.getChatParticipants(chatId).length
      }
    }, connectionId);
  }

  private handleCreateChat(connectionId: string, ws: WebSocket, payload: { userName: string; tone: 'professional' | 'casual' }): void {
    const user: User = {
      id: uuidv4(),
      name: payload.userName,
      isInitiator: true
    };

    // Create new chat room
    const chatId = this.chatManager.createChatRoom();
    
    // Set the tone
    this.chatManager.setChatTone(chatId, payload.tone);

    // Add user to chat
    const success = this.chatManager.addUserToChat(chatId, user);
    if (!success) {
      this.sendError(ws, 'Unable to create chat room');
      return;
    }

    // Store connection
    this.connections.set(connectionId, { ws, user, chatId });
    this.activeConnections.set(ws, user);

    // Send creation confirmation
    this.send(ws, {
      type: 'chat_created',
      payload: {
        chatId,
        tone: payload.tone,
        usersCount: 1
      }
    });
  }

  private handleChatMessage(connectionId: string, payload: MessagePayload | { message: string; chatId?: string }): void {
    const connection = this.connections.get(connectionId);
    if (!connection || !connection.chatId) {
      this.sendError(connection?.ws!, 'Not in a chat room');
      return;
    }

    // Handle different payload formats
    let content: string;
    let chatId: string;
    let sender: string;

    if ('content' in payload) {
      // MessagePayload format
      content = payload.content;
      chatId = payload.chatId;
      sender = payload.sender;
    } else {
      // Simple message format
      content = (payload as any).message;
      chatId = connection.chatId;
      sender = connection.user.name;
    }

    const message = this.chatManager.addMessage(chatId, content, sender);
    if (!message) {
      this.sendError(connection.ws, 'Unable to send message');
      return;
    }

    // Broadcast message to all participants
    this.broadcastToChat(chatId, {
      type: 'new_message',
      payload: {
        id: message.id,
        userId: connection.user.id,
        userName: sender,
        message: content,
        timestamp: message.timestamp
      }
    });
  }

  private handleToneSelect(connectionId: string, payload: ToneSelectPayload): void {
    const connection = this.connections.get(connectionId);
    if (!connection || !connection.user.isInitiator) {
      if (connection) {
        this.sendError(connection.ws, 'Only chat initiator can set tone');
      }
      return;
    }

    const success = this.chatManager.setChatTone(payload.chatId, payload.tone);
    if (!success) {
      this.sendError(connection.ws, 'Unable to set chat tone');
      return;
    }

    // Broadcast tone selection to all participants
    this.broadcastToChat(payload.chatId, {
      type: 'tone-select',
      payload: { tone: payload.tone }
    });
  }

  private handleDisconnection(connectionId: string): void {
    const connection = this.connections.get(connectionId);
    if (!connection) {
      return;
    }

    console.log(`WebSocket disconnected: ${connectionId}`);

    if (connection.chatId) {
      // Remove user from chat
      this.chatManager.removeUserFromChat(connection.chatId, connection.user.id);

      // Notify other participants
      this.broadcastToChat(connection.chatId, {
        type: 'user-left',
        payload: {
          user: connection.user.name,
          participantCount: this.chatManager.getChatParticipants(connection.chatId).length
        }
      }, connectionId);

      // Check if chat should be ended
      const participants = this.chatManager.getChatParticipants(connection.chatId);
      if (participants.length === 0) {
        this.chatManager.endChat(connection.chatId);
      }
    }

    this.connections.delete(connectionId);
  }

  private broadcastToChat(chatId: string, message: WebSocketMessage, excludeConnectionId?: string): void {
    this.connections.forEach((connection, connectionId) => {
      if (connection.chatId === chatId && connectionId !== excludeConnectionId) {
        this.send(connection.ws, message);
      }
    });
  }

  private send(ws: WebSocket, message: WebSocketMessage): void {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(message));
    }
  }

  private sendError(ws: WebSocket, error: string): void {
    this.send(ws, {
      type: 'error',
      payload: { error }
    });
  }

  public getActiveConnections(): number {
    return this.activeConnections.size;
  }

  public getActiveChatRooms(): number {
    return this.chatManager.getActiveChatRooms().length;
  }
}
