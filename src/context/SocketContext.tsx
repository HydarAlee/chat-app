import React, { createContext, useEffect, useState, useContext, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { useAuth } from './AuthContext';
import { User } from '../types';

// Replace with your actual IP
const SOCKET_URL = 'http://192.168.0.5:5100';

interface SocketContextType {
  socket: Socket | null;
  isConnected: boolean;
  onlineUsers: number[]; // List of user IDs who are online
  unreadCounts: Record<string, number>; // conversationId -> count
  markConversationAsRead: (fromUserId: number) => void;
}

const SocketContext = createContext<SocketContextType | undefined>(undefined);

export const SocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { token, user } = useAuth();
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const [onlineUsers, setOnlineUsers] = useState<number[]>([]);
  const [unreadCounts, setUnreadCounts] = useState<Record<string, number>>({});
  
  // Ref to access current state in event listeners if needed, 
  // currently we use functional state updates which are safe.

  useEffect(() => {
    if (!token || !user) {
      if (socket) {
        socket.disconnect();
        setSocket(null);
        setIsConnected(false);
      }
      return;
    }

    // Initialize Socket
    const newSocket = io(SOCKET_URL, {
      auth: { token },
      transports: ['polling', 'websocket'],
    });

    newSocket.on('connect', () => {
      console.log('Socket connected:', newSocket.id);
      setIsConnected(true);
      newSocket.emit('register_user', user.id);
    });

    newSocket.on('disconnect', () => {
      console.log('Socket disconnected');
      setIsConnected(false);
    });

    newSocket.on('receive_message', (msg: any) => {
      // msg: { text, fromUserId }
      console.log('Received message via socket:', msg);
      // Logic to update unread counts if we are NOT in that chat is handled 
      // by the Screen usually, determining focus. 
      // However, a global unread count can be managed here if desired.
      // For now, we'll let the screens handle localized updates or expose a method to increment.
      
      // Simple implementation: always increment unless handled? 
      // Actually, standard pattern: Store unread counts here.
      setUnreadCounts((prev) => {
        const key = String(msg.fromUserId);
        return {
          ...prev,
          [key]: (prev[key] || 0) + 1,
        };
      });
    });

    newSocket.on('messages_read', (data: { byUserId: number }) => {
       console.log('Messages read by:', data.byUserId);
       // This event means *my* messages were read by *someone else*.
       // Useful for "Read Receipt" in ChatScreen.
    });

    setSocket(newSocket);

    return () => {
      newSocket.disconnect();
    };
  }, [token, user]);

  const markConversationAsRead = (fromUserId: number) => {
     setUnreadCounts(prev => {
        const newCounts = { ...prev };
        delete newCounts[String(fromUserId)]; // or set to 0
        return newCounts;
     });
  };

  return (
    <SocketContext.Provider value={{ socket, isConnected, onlineUsers, unreadCounts, markConversationAsRead }}>
      {children}
    </SocketContext.Provider>
  );
};

export const useSocket = () => {
  const context = useContext(SocketContext);
  if (!context) {
    throw new Error('useSocket must be used within a SocketProvider');
  }
  return context;
};
