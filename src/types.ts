export type ViewKey = 'main' | 'chatbot' | 'user-management' | 'login' | 'signup';

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: string;
}

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  createdAt: string;
}
