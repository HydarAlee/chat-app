import React, { useCallback, useEffect, useState } from 'react';
import { View, FlatList, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { User } from '../types';
import { useTheme } from '../theme/Theme';
import { userApi } from '../api/apis';

const ChatListScreen = () => {
  const { user: currentUser, logout } = useAuth();
  const { onlineUsers, unreadCounts } = useSocket();
  const [refreshing, setRefreshing] = useState(false);
  const navigation = useNavigation<any>();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const { colors } = useTheme();

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      const data = await userApi.getAllUsers();
      // Filter out current user from list
      const otherUsers = data.filter((u: User) => u.id !== currentUser?.id);
      setUsers(otherUsers);
    } catch (error) {
      console.error('Failed to fetch users', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = useCallback(async () => {
    setRefreshing(true); // Start the spinner
    await fetchUsers();    // Fetch new data
    setRefreshing(false); // Stop the spinner once done
  }, []);

  const renderItem = ({ item }: { item: User }) => {
    // Check unread count for this specific user conversation
    // Assuming unreadCounts is keyed by fromUserId
    const unread = unreadCounts[String(item.id)] || 0;
    // Check online status
    const isOnline = item.online; 
    
    return (
      <TouchableOpacity
        style={[styles.userItem, { borderBottomColor: colors.border }]}
        onPress={() => navigation.navigate('Chat', { otherUser: item })}
      >
        <View style={styles.avatarContainer}>
           <View style={[styles.avatar, { backgroundColor: colors.inputBackground }]} />
           <View style={[
               styles.onlineBadge, 
               { 
                   backgroundColor: isOnline ? '#4CAF50' : 'gray',
                   borderColor: colors.background // Dynamic border for "cutout" effect
               }
           ]} />
        </View>
        <View style={styles.userInfo}>
            <Text style={[styles.userName, { color: colors.text }]}>{item.name}</Text>
            <Text style={[styles.userEmail, { color: colors.textSecondary }]}>{item.email}</Text>
        </View>
        {unread > 0 && (
            <View style={styles.badge}>
                <Text style={styles.badgeText}>{unread}</Text>
            </View>
        )}
      </TouchableOpacity>
    );
  };

  if (loading) return <ActivityIndicator style={{marginTop: 50}} color={colors.primary} />;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <FlatList
        data={users}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderItem}
        refreshing={refreshing}
        onRefresh={handleRefresh}
      />
    </View>
  );
};

// Simple text button component
const ButtonLink = ({title, onPress, color}: {title: string, onPress: () => void, color?: string}) => (
    <TouchableOpacity onPress={onPress}>
        <Text style={{color: color || 'blue'}}>{title}</Text>
    </TouchableOpacity>
);

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: 15,
      borderBottomWidth: 1,
  },
  headerTitle: {
      fontSize: 20,
      fontWeight: 'bold',
  },
  userItem: {
    flexDirection: 'row',
    padding: 15,
    borderBottomWidth: 1,
    alignItems: 'center',
  },
  avatarContainer: {
      position: 'relative',
      marginRight: 15,
  },
  avatar: {
      width: 50, 
      height: 50,
      borderRadius: 25,
  },
  onlineBadge: {
      width: 12,
      height: 12,
      borderRadius: 6,
      position: 'absolute',
      bottom: 2,
      right: 2,
      borderWidth: 2,
  },
  userInfo: {
      flex: 1,
  },
  userName: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  userEmail: {
      fontSize: 12,
  },
  badge: {
    backgroundColor: '#FF3B30',
    borderRadius: 12,
    minWidth: 24,
    height: 24,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  badgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
});

export default ChatListScreen;
