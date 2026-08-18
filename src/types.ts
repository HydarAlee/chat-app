export interface User {
  id: number;
  name: string;
  email: string;
  token?: string;
  online?: boolean;
  last_active?: string;
  status?: string;
  created_at?: string;
  updated_at?: string;
}

export interface Message {
  id?: number;
  to_user: number;
  from_user: number;
  text: string;
  created_at?: string;
  read_at?: string;
}

export interface Conversation {
  id: string;
  otherUser: User;
  lastMessage?: Message;
  unreadCount: number;
}

export interface AuthData {
  token: string;
  user: User;
}
