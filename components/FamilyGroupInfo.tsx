'use client';
import React, { useContext, useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  Image,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  Modal,
  TextInput,
} from 'react-native';
import Icon from 'react-native-vector-icons/Feather';
import AddGroupMembers from '../components/AddGroupMembers';
import EditGroup from '../components/EditGroup';
import ConfirmationModal from '../components/ConfirmationModal';
import { AuthContext } from '../App';
import { useFamily } from '../context/FamilyContext';
import * as featuresService from '../services/featuresService';
import { resolveMediaUrl } from '../services/config';
import { showSaveError } from '../utils/showSaveError';

const FamilyGroupInfo = ({
  groupName,
  setGroupName,
  groupImage,
  setGroupImage,
  channelId,
  onLeft,
  onClose,
}: any) => {
  const [channel, setChannel] = useState<any>(null);
  const [memberToRemove, setMemberToRemove] = useState<any>(null);
  const [isLeaveVisible, setIsLeaveVisible] = useState(false);
  const myId = useContext(AuthContext)?.profile?.id;
  const { members: family, nameOf, people } = useFamily();

  useEffect(() => {
    featuresService
      .getChatChannel(channelId)
      .then(setChannel)
      .catch(err => showSaveError('Group Not Loaded', err));
  }, [channelId]);

  const members = (channel?.members || []).map((m: any) => ({
    id: String(m.id),
    userId: m.id,
    name: nameOf(m.id, m.name),
    avatar: resolveMediaUrl(m.avatar_url),
  }));

  const notInGroup = people
    .filter(p => !members.some((m: any) => m.userId === p.userId))
    .map(p => ({
      id: String(p.userId),
      userId: p.userId,
      name: p.name,
      avatar: resolveMediaUrl(
        family.find(m => m.user_id === p.userId)?.user?.avatar_url,
      ),
    }));

  const addMembers = async (added: any[]) => {
    try {
      setChannel(
        await featuresService.addChatMembers(
          channelId,
          added.map(m => m.userId),
        ),
      );
    } catch (err) {
      showSaveError('Members Not Added', err);
    }
  };

  const removeMember = async () => {
    const { userId } = memberToRemove;
    setMemberToRemove(null);
    try {
      await featuresService.removeChatMember(channelId, userId);
      setChannel((prev: any) => ({
        ...prev,
        members: prev.members.filter((m: any) => m.id !== userId),
      }));
    } catch (err) {
      showSaveError('Member Not Removed', err);
    }
  };

  const leaveGroup = async () => {
    setIsLeaveVisible(false);
    try {
      await featuresService.removeChatMember(channelId, myId as number);
      onLeft();
    } catch (err) {
      showSaveError('You Are Still in the Group', err);
    }
  };

  const saveGroup = async ({ name, photo }: any) => {
    try {
      const saved = await featuresService.updateChatChannel(channelId, {
        name,
        image_url: photo ? await featuresService.uploadPhoto(photo) : undefined,
      });
      setChannel(saved);
      setGroupName(saved.name);
      setGroupImage(resolveMediaUrl(saved.image_url));
      setIsEditModalVisible(false);
    } catch (err) {
      showSaveError('Group Not Saved', err);
    }
  };

  const [isAddModalVisible, setIsAddModalVisible] = useState(false);
  const [isEditModalVisible, setIsEditModalVisible] = useState(false);
  const [isSearchVisible, setIsSearchVisible] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');

  const filteredMembers = members.filter((m: any) =>
    m.name.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const renderMember = ({ item }) => (
    <View style={styles.memberRow}>
      <Image
        source={
          item.avatar
            ? { uri: item.avatar }
            : require('../assets/avata.png')
        }
        style={styles.avatar}
      />
      <Text style={styles.memberName}>{item.name}</Text>
      {channel?.can_remove_members && item.userId !== myId && (
        <TouchableOpacity
          style={styles.deleteButton}
          onPress={() => setMemberToRemove(item)}
        >
          <Icon name="trash-2" size={20} color="#FF3B30" />
        </TouchableOpacity>
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" />

      <View style={styles.topNav}>
        <TouchableOpacity onPress={onClose}>
          <Icon name="chevron-left" size={28} color="#2C247A" />
        </TouchableOpacity>
      </View>

      <View style={styles.header}>
        <View style={styles.groupHeader}>
          <View style={styles.groupAvatarContainer}>
            {groupImage ? (
              <Image source={{ uri: groupImage }} style={styles.groupAvatar} />
            ) : (
              <View style={styles.groupAvatarPlaceholder}>
                <Icon name="users" size={30} color="#ccc" />
              </View>
            )}
          </View>
          <Text style={styles.groupTitle}>{groupName}</Text>
          <Text style={styles.memberCount}>({members.length} Members)</Text>
        </View>

        {!channel?.is_direct && (
          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={styles.iconButton}
              onPress={() => setIsAddModalVisible(true)}
            >
              <View style={styles.iconCircle}>
                <Icon name="plus" size={22} color="#2C247A" />
              </View>
              <Text style={styles.iconLabel}>Add</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.iconButton}
              onPress={() => setIsEditModalVisible(true)}
            >
              <View style={styles.iconCircle}>
                <Icon name="edit-2" size={20} color="#2C247A" />
              </View>
              <Text style={styles.iconLabel}>Edit</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.iconButton}
              onPress={() => setIsLeaveVisible(true)}
            >
              <View style={[styles.iconCircle, { backgroundColor: '#FFE5E5' }]}>
                <Icon name="log-out" size={20} color="#FF3B30" />
              </View>
              <Text style={[styles.iconLabel, { color: '#FF3B30' }]}>Leave</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* SECTION HEADER WITH SEARCH TOGGLE */}
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>
          Group Members
          {searchQuery.length > 0 && (
            <Text style={styles.resultCount}>
              {' '}
              ({filteredMembers.length} found)
            </Text>
          )}
        </Text>
        <TouchableOpacity
          onPress={() => {
            setIsSearchVisible(prev => !prev);
            setSearchQuery('');
          }}
        >
          <Icon
            name={isSearchVisible ? 'x' : 'search'}
            size={20}
            color={isSearchVisible ? '#FF3B30' : '#8E8E93'}
          />
        </TouchableOpacity>
      </View>

      {/* SEARCH INPUT */}
      {isSearchVisible && (
        <View style={styles.searchContainer}>
          <Icon
            name="search"
            size={16}
            color="#8E8E93"
            style={{ marginRight: 8 }}
          />
          <TextInput
            style={styles.searchInput}
            placeholder="Search members..."
            placeholderTextColor="#A9A9A9"
            value={searchQuery}
            onChangeText={setSearchQuery}
            autoFocus
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Icon name="x-circle" size={16} color="#A9A9A9" />
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* MEMBER LIST */}
      {filteredMembers.length > 0 ? (
        <FlatList
          data={filteredMembers}
          renderItem={renderMember}
          keyExtractor={item => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContainer}
        />
      ) : (
        <View style={styles.emptySearch}>
          <Icon name="users" size={40} color="#eee" />
          <Text style={styles.emptySearchText}>No member found</Text>
        </View>
      )}

      {/* ADD MEMBERS MODAL */}
      <Modal
        visible={isAddModalVisible}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setIsAddModalVisible(false)}
      >
        <AddGroupMembers
          onSave={() => setIsAddModalVisible(false)}
          onAddMembers={addMembers}
          people={notInGroup}
        />
      </Modal>

      {/* EDIT GROUP MODAL */}
      <Modal visible={isEditModalVisible} animationType="slide">
        <EditGroup
          currentName={groupName}
          currentImage={groupImage}
          onSave={saveGroup}
          onClose={() => setIsEditModalVisible(false)}
        />
      </Modal>

      <ConfirmationModal
        visible={!!memberToRemove}
        onClose={() => setMemberToRemove(null)}
        onConfirm={removeMember}
        title="Remove member"
        subtitle={`Remove ${memberToRemove?.name} from this group?`}
        confirmLabel="Remove"
      />
      <ConfirmationModal
        visible={isLeaveVisible}
        onClose={() => setIsLeaveVisible(false)}
        onConfirm={leaveGroup}
        title="Leave group"
        subtitle="You will no longer see this group or its messages."
        confirmLabel="Leave"
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FFFFFF' },
  topNav: { paddingHorizontal: 10, paddingVertical: 10 },
  header: { paddingHorizontal: 16, paddingBottom: 20 },
  groupHeader: { alignItems: 'center', marginBottom: 20 },
  groupAvatarContainer: {
    width: 90,
    height: 90,
    borderRadius: 45,
    overflow: 'hidden',
    marginBottom: 12,
    backgroundColor: '#f0f0f0',
  },
  groupAvatar: { width: '100%', height: '100%' },
  groupAvatarPlaceholder: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  groupTitle: { fontSize: 22, fontWeight: '700', color: '#2C247A' },
  memberCount: { fontSize: 14, color: '#8E8E93', marginTop: 4 },
  actionButtons: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 30,
    marginTop: 10,
  },
  iconButton: { alignItems: 'center' },
  iconCircle: {
    width: 45,
    height: 45,
    borderRadius: 22.5,
    backgroundColor: '#F0EEFF',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 5,
  },
  iconLabel: { fontSize: 12, color: '#2C247A', fontWeight: '500' },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 22,
  },
  sectionTitle: { fontSize: 16, fontWeight: '600', color: '#1C1C1E' },
  resultCount: { fontSize: 14, color: '#8E8E93', fontWeight: '400' },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginVertical: 10,
    paddingHorizontal: 12,
    backgroundColor: '#F8F9FA',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  searchInput: { flex: 1, fontSize: 15, color: '#1C1C1E' },
  emptySearch: { alignItems: 'center', marginTop: '30%' },
  emptySearchText: { marginTop: 10, fontSize: 15, color: '#8E8E93' },
  listContainer: { paddingBottom: 20 },
  memberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 0.5,
    borderBottomColor: '#F0F0F0',
  },
  avatar: { width: 45, height: 45, borderRadius: 22.5, marginRight: 12 },
  memberName: { flex: 1, fontSize: 16, color: '#1C1C1E' },
  deleteButton: { padding: 8 },
});

export default FamilyGroupInfo;
