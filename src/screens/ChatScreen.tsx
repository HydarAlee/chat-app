import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  FlatList,
  StyleSheet,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRoute, useNavigation } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { Message, User } from '../types';
import { Colors, useTheme } from '../theme/Theme';
import { messageApi } from '../api/apis';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

const ChatScreen = () => {
  const route = useRoute<any>();
  const navigation = useNavigation();
  const { otherUser } = route.params as { otherUser: User }; // User object passed from list
  const { user: currentUser } = useAuth();
  const { socket, markConversationAsRead } = useSocket();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  const [messages, setMessages] = useState<Message[]>([]);
  const [text, setText] = useState('');
  const flatListRef = useRef<FlatList>(null);

  useEffect(() => {
    navigation.setOptions({
      title: otherUser.name,
      headerStyle: { backgroundColor: colors.background },
      headerTintColor: colors.text,
    });
    fetchMessages();
    markConversationAsRead(otherUser.id);

    // Mark as read in backend
    markMessagesAsReadBackend();
  }, [otherUser.id]);

  useEffect(() => {
    if (!socket) return;

    const handleReceiveMessage = (msg: any) => {
      // msg structure from backend: { text, fromUserId }
      // We need to construct a Message object locally or ensure backend sends full obj.
      // Assuming backend sends { text, fromUserId }

      const senderId = msg.fromUserId || msg.from_user;

      if (senderId === otherUser.id) {
        setMessages(prev => [
          ...prev,
          {
            from_user: senderId,
            to_user: currentUser!.id,
            text: msg.text,
            createdAt: new Date().toISOString(), // approximate
          },
        ]);

        // Mark as read immediately since we are viewing this screen
        markConversationAsRead(otherUser.id);
        markMessagesAsReadBackend();
      }
    };

    const handleMessagesRead = (data: { byUserId: number }) => {
      if (data.byUserId === otherUser.id) {
        // Update all my sent messages to "read"
        setMessages(prev =>
          prev.map(m =>
            m.from_user === currentUser!.id && !m.read_at
              ? { ...m, read_at: new Date().toISOString() }
              : m,
          ),
        );
      }
    };

    socket.on('receive_message', handleReceiveMessage);
    socket.on('messages_read', handleMessagesRead);

    return () => {
      socket.off('receive_message', handleReceiveMessage);
      socket.off('messages_read', handleMessagesRead);
    };
  }, [socket, otherUser.id, currentUser]);

  const markMessagesAsReadBackend = async () => {
    try {
      await messageApi.markRead(otherUser.id);
    } catch (e) {
      console.error('Failed to mark read', e);
    }
  };

  const fetchMessages = async () => {
    try {
      // route: /messages/:user  (fetching messages with a specific user)
      const data = await messageApi.getMessages(otherUser.id);
      if (Array.isArray(data)) {
        setMessages(data);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const sendMessage = () => {
    if (!text.trim() || !socket) return;

    const msgData = {
      toUserId: otherUser.id,
      text: text.trim(),
    };

    socket.emit('send_message', msgData);

    // Optimistic update
    setMessages(prev => [
      ...prev,
      {
        from_user: currentUser!.id,
        to_user: otherUser.id,
        text: text.trim(),
        createdAt: new Date().toISOString(),
      },
    ]);
    setText('');
  };

  const getDateLabel = (dateStr?: string) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    const now = new Date();
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === now.toDateString()) {
      return 'Today';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString(); // or custom format DD/MM/YYYY
    }
  };

  const renderItem = ({ item, index }: { item: Message; index: number }) => {
    const isMe = item.from_user === currentUser?.id;

    // Date Separator Logic
    const currentDateLabel = getDateLabel(item.created_at);
    // Be careful with index, FlatList might provide index.
    // Check previous message.
    // Optimization: Messages are usually ordered.
    const prevMsg = messages[index - 1];
    const prevDateLabel = prevMsg ? getDateLabel(prevMsg.created_at) : '';
    const showDateSeparator = index === 0 || currentDateLabel !== prevDateLabel;

    return (
      <View>
        {showDateSeparator && (
          <View style={styles.dateSeparator}>
            <Text
              style={[
                styles.dateLabel,
                {
                  color: colors.textSecondary,
                  backgroundColor: colors.inputBackground,
                },
              ]}
            >
              {currentDateLabel}
            </Text>
          </View>
        )}
        <View
          style={[
            styles.bubble,
            isMe
              ? { backgroundColor: colors.bubbleSelf, alignSelf: 'flex-end' }
              : {
                  backgroundColor: colors.bubbleOther,
                  alignSelf: 'flex-start',
                },
          ]}
        >
          <Text
            style={[
              styles.msgText,
              { color: isMe ? colors.bubbleTextSelf : colors.bubbleTextOther },
            ]}
          >
            {item.text}
          </Text>
          {isMe && (
            <View style={{ alignSelf: 'flex-end', marginTop: 2 }}>
              <Icon
                name={item.read_at ? 'check-all' : 'check'}
                size={16}
                color={item.read_at ? '#4dabf5' : 'rgba(255,255,255,0.7)'}
              />
            </View>
          )}
        </View>
      </View>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.background }}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.container}
      >
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item, index) => String(index)}
          renderItem={renderItem}
          style={{ flex: 1, backgroundColor: colors.backgroundSecondary }}
          contentContainerStyle={styles.list}
          onContentSizeChange={() =>
            flatListRef.current?.scrollToEnd({ animated: true })
          }
        />
        <SafeAreaView edges={['bottom']} style={{ backgroundColor: colors.background }}>
          <View
            style={[
              styles.inputContainer,
              {
                backgroundColor: colors.background,
                borderTopColor: colors.border,
              },
            ]}
          >
            <TextInput
              style={[
                styles.input,
                {
                  backgroundColor: colors.inputBackground,
                  color: colors.text,
                },
              ]}
              value={text}
              onChangeText={setText}
              placeholder="Type a message..."
              placeholderTextColor={colors.textSecondary}
            />
            <TouchableOpacity onPress={sendMessage} style={styles.sendBtn}>
              <Text style={[styles.sendText, { color: colors.primary }]}>Send</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1 },
  list: {
    padding: 10,
    // paddingBottom: Z20,
  },
  bubble: {
    padding: 10,
    borderRadius: 15,
    marginBottom: 10,
    maxWidth: '80%',
  },
  msgText: { fontSize: 16 },
  statusTick: {
    fontSize: 10,
    alignSelf: 'flex-end',
    marginTop: 2,
  },
  inputContainer: {
    flexDirection: 'row',
    padding: 10,
    alignItems: 'center',
    borderTopWidth: 1,
  },
  input: {
    flex: 1,
    borderRadius: 20,
    paddingHorizontal: 15,
    paddingVertical: 8,
    marginRight: 10,
    fontSize: 16,
  },
  sendBtn: {
    padding: 10,
  },
  sendText: {
    fontWeight: 'bold',
    fontSize: 16,
  },
  dateSeparator: {
    alignItems: 'center',
    marginVertical: 15,
    marginBottom: 10,
  },
  dateLabel: {
    fontSize: 12,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    overflow: 'hidden',
    fontWeight: '600',
  },
});

export default ChatScreen;
