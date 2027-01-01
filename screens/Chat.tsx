'use client';
import {
  Image,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
  ScrollView,
  Dimensions,
} from 'react-native';
import React, { useState, useEffect } from 'react';
import { useIsFocused } from '@react-navigation/native';
import AppContainer from '../components/AppContainer';
import ChatBar from '../components/ChatBar';
import ThemedText from '../components/ThemedText';
import Icon from 'react-native-vector-icons/FontAwesome';
import Search from '../components/Search';
import ChatRoom from '../components/ChatRoom';
import NewGroup from '../components/NewGroup';
import * as featuresService from '../services/featuresService';
import { showSaveError } from '../utils/showSaveError';
import { FamilyPerson, useFamily } from '../context/FamilyContext';
import { fromServerTime } from '../utils/dates';
import { resolveMediaUrl } from '../services/config';

const { height } = Dimensions.get('window');

const mapChannelToChat = (ch: any) => ({
  id: ch.id,
  name: ch.name,
  group: !ch.is_direct,
  image: resolveMediaUrl(ch.image_url),
  text: ch.last_message?.content || 'No messages yet',
  time: ch.last_message?.created_at
    ? fromServerTime(ch.last_message.created_at).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
      })
    : '',
  unread: (ch.unread_count || 0) > 0,
  unreadCount: ch.unread_count || 0,
});

export default function Chat() {
  const [activeTab, setActiveTab] = useState('all');
  const [chatModalVisible, setChatModalVisible] = useState(false);
  const [activeChat, setActiveChat] = useState<any>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMember, setSelectedMember] = useState<FamilyPerson | null>(
    null,
  );
  const { others } = useFamily();

  // 1. Initialize as empty array
  const [chatMessages, setChatMessages] = useState<any[]>([]);

  const loadChannels = async () => {
    try {
      const channels = await featuresService.getChatChannels();
      setChatMessages(channels.map(mapChannelToChat));
    } catch (e) {
      console.error('Failed to load chats', e);
    }
  };

  // 2. Keep the list and unread counts current while it is on screen
  const isListVisible = useIsFocused() && !activeChat;
  useEffect(() => {
    if (!isListVisible) return;
    loadChannels();
    const interval = setInterval(loadChannels, 10000);
    return () => clearInterval(interval);
  }, [isListVisible]);

  const handleCreateGroup = async groupData => {
    try {
      const created = await featuresService.createChatChannel({
        name: groupData.name,
        member_ids: (groupData.members || [])
          .map((m: any) => Number(m.id))
          .filter((n: number) => !isNaN(n)),
        is_direct: false,
      });
      const mapped = mapChannelToChat(created);
      setChatMessages(prev => [mapped, ...prev]);
      setChatModalVisible(false);
      setActiveChat(mapped);
    } catch (e) {
      showSaveError('Group Not Created', e);
    }
  };

  const startNewChat = async () => {
    if (!selectedMember) return;
    try {
      const created = await featuresService.createChatChannel({
        name: selectedMember.name,
        member_ids: [selectedMember.userId],
        is_direct: true,
      });
      const mapped = mapChannelToChat(created);
      // The server returns the chat you already have with this person.
      setChatMessages(prev => [mapped, ...prev.filter(c => c.id !== mapped.id)]);
      setChatModalVisible(false);
      setActiveChat(mapped);
      setSelectedMember(null);
    } catch (e) {
      showSaveError('Chat Not Started', e);
    }
  };

  const filteredMessages = chatMessages.filter(msg => {
    if (!msg.name.toLowerCase().includes(searchQuery.trim().toLowerCase())) {
      return false;
    }
    if (activeTab === 'unread') return msg.unread;
    if (activeTab === 'group') return msg.group;
    return true;
  });
  return (
    <>
      <AppContainer>
        <View style={styles.container}>
          <ChatBar />

          {/* TAB TOGGLE */}
          <View style={styles.messagetogglebox}>
            {['all', 'unread', 'group'].map(tab => (
              <Pressable
                key={tab}
                style={[
                  styles.messagetogglebox2,
                  activeTab === tab && styles.activeTab,
                ]}
                onPress={() => setActiveTab(tab)}
              >
                <ThemedText style={activeTab === tab && { color: '#fff' }}>
                  {tab.charAt(0).toUpperCase() + tab.slice(1)}
                  {tab === 'unread' &&
                    ` (${chatMessages.filter(m => m.unread).length})`}
                </ThemedText>
              </Pressable>
            ))}
          </View>

          <Search value={searchQuery} onChange={setSearchQuery} />

          {/* LIST AREA */}
          <ScrollView
            style={styles.messagescontainer}
            showsVerticalScrollIndicator={false}
          >
            {filteredMessages.length > 0 ? (
              filteredMessages.map((chat, index) => (
                <Pressable
                  key={chat.id || index}
                  onPress={() => setActiveChat(chat)}
                >
                  <View style={styles.messagesbox}>
                    <View style={styles.messagesbox2}>
                      <View style={styles.avatarWrapper}>
                        {chat.image ? (
                          <Image
                            source={{ uri: chat.image }}
                            style={styles.avatar}
                          />
                        ) : chat.group ? (
                          // Empty placeholder for groups with no image
                          <View
                            style={[
                              styles.avatar,
                              styles.groupAvatarPlaceholder,
                            ]}
                          >
                            <Icon name="users" size={20} color="#ccc" />
                          </View>
                        ) : (
                          <Image
                            source={require('../assets/avata.png')}
                            style={styles.avatar}
                          />
                        )}
                      </View>
                      <View style={styles.messagesbox3}>
                        <ThemedText variant="title" style={styles.titletext}>
                          {chat.name}
                        </ThemedText>
                        <ThemedText numberOfLines={1} style={styles.titletext2}>
                          {chat.text}
                        </ThemedText>
                      </View>
                    </View>
                    <View style={styles.messagesbox4}>
                      <ThemedText style={styles.titletext2}>
                        {chat.time}
                      </ThemedText>
                      {chat.unread && (
                        <View style={styles.messagesbox5}>
                          <ThemedText style={styles.messagescounter}>
                            {chat.unreadCount > 99 ? '99+' : chat.unreadCount}
                          </ThemedText>
                        </View>
                      )}
                    </View>
                  </View>
                </Pressable>
              ))
            ) : (
              /* EMPTY STATE */
              <View style={styles.nomessageBox}>
                <Icon
                  name={activeTab === 'group' ? 'users' : 'comments-o'}
                  size={50}
                  color="#eee"
                />
                <ThemedText
                  variant="title"
                  style={{ fontSize: 16, marginTop: 10 }}
                >
                  {activeTab === 'group' ? 'No Groups Found' : 'No Messages'}
                </ThemedText>
                <Pressable
                  style={styles.startnewchat}
                  onPress={() => setChatModalVisible(true)}
                >
                  <Icon name="plus" size={10} color="#fff" />
                  <ThemedText style={styles.titletext3}>
                    {activeTab === 'group'
                      ? 'Add a new group'
                      : 'Start new chat'}
                  </ThemedText>
                </Pressable>
              </View>
            )}
          </ScrollView>

          {/* FLOATING ACTION BUTTON */}
          {filteredMessages.length > 0 && (
            <Pressable
              onPress={() => setChatModalVisible(true)}
              style={({ pressed }) => [
                styles.fab,
                pressed && { opacity: 0.75, transform: [{ scale: 0.96 }] },
              ]}
            >
              <Icon name="plus" size={12} color="#000" />
              <Text style={styles.fabText}>New chat</Text>
            </Pressable>
          )}
        </View>
      </AppContainer>

      {/* NEW CHAT / NEW GROUP MODAL */}
      <Modal visible={chatModalVisible} animationType="slide" transparent>
        <Pressable
          style={styles.overlay}
          onPress={() => setChatModalVisible(false)}
        >
          <Pressable
            style={styles.modalContent}
            onPress={e => e.stopPropagation()}
          >
            {activeTab === 'group' ? (
              <NewGroup
                onCreate={handleCreateGroup}
                onCancel={() => setChatModalVisible(false)}
              />
            ) : (
              <View>
                <ThemedText style={styles.modalTitle}>
                  New Individual Chat
                </ThemedText>
                {others.map(m => (
                  <Pressable
                    key={m.userId}
                    onPress={() => setSelectedMember(m)}
                    style={[
                      styles.memberItem,
                      selectedMember?.userId === m.userId && { backgroundColor: '#F0EEFF' },
                    ]}
                  >
                    <Text>{m.name}</Text>
                  </Pressable>
                ))}
                <Pressable style={styles.chatButton} onPress={startNewChat}>
                  <Text style={{ color: '#fff' }}>Chat Now</Text>
                </Pressable>
              </View>
            )}
          </Pressable>
        </Pressable>
      </Modal>

      {/* CHAT ROOM MODAL (FULLSCREEN) */}
      <Modal visible={activeChat !== null} animationType="slide">
        {activeChat && (
          <ChatRoom member={activeChat} onBack={() => setActiveChat(null)} />
        )}
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 20, paddingTop: 10 },
  messagetogglebox: {
    flexDirection: 'row',
    borderWidth: 0.5,
    marginTop: '5%',
    borderRadius: 8,
    overflow: 'hidden',
    borderColor: '#ddd',
  },
  messagetogglebox2: { paddingVertical: 12, alignItems: 'center', flex: 1 },
  activeTab: { backgroundColor: '#2C247A' },
  messagescontainer: { flex: 1, marginTop: 10 },
  messagesbox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderBottomWidth: 0.5,
    borderColor: '#eee',
    paddingBottom: 12,
    marginTop: 15,
  },
  messagesbox2: { flexDirection: 'row', flex: 1 },
  messagesbox3: { marginLeft: 12, justifyContent: 'center', flex: 1 },
  messagesbox4: { alignItems: 'flex-end', justifyContent: 'center' },
  messagesbox5: {
    backgroundColor: '#2C247A',
    height: 18,
    width: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 5,
  },
  avatarWrapper: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#f0f0f0',
    overflow: 'hidden',
  },

  groupAvatarPlaceholder: {
    backgroundColor: '#f0f0f0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar: { width: '100%', height: '100%' },
  titletext: { fontSize: 15, fontWeight: '600' },
  titletext2: { fontSize: 13, color: '#777', marginTop: 2 },
  messagescounter: { fontSize: 10, color: '#fff', fontWeight: 'bold' },
  nomessageBox: {
    alignItems: 'center',
    marginTop: '40%',
    paddingHorizontal: 40,
  },
  startnewchat: {
    backgroundColor: '#2C247A',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 20,
  },
  titletext3: { color: 'white', fontSize: 14, fontWeight: '500' },
  overlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modalContent: {
    backgroundColor: '#fff',
    padding: 20,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: height * 0.8,
  },
  modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 15 },
  memberItem: { padding: 15, borderRadius: 10, marginBottom: 5 },
  chatButton: {
    backgroundColor: '#2C247A',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    marginTop: 10,
  },

  fab: {
    position: 'absolute',
    bottom: 18,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#fff',
    paddingVertical: 14,
    paddingHorizontal: 28,
    borderRadius: 10,
    shadowColor: '#4d4d4e',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
  },
  fabText: {
    color: '#000',
    fontSize: 14,
    fontWeight: '600',
    letterSpacing: 0.3,
  },
});
