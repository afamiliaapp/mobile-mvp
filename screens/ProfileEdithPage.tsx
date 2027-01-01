import {
  Image,
  StyleSheet,
  View,
  TouchableOpacity,
  Alert,
  Text,
  TextInput,
  Modal,
  FlatList,
  ScrollView,
} from 'react-native';
import React, { useState } from 'react';
import { pickPhoto, takePhoto } from '../utils/photos';

import EditProfileBar from '../components/EditProfileBar';
import BackButton from '../components/BackButton';
import { toIsoDate } from '../utils/dates';
import Ionicons from 'react-native-vector-icons/Ionicons';
import PasswordInput from '../components/PasswordInput';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useNavigation } from '@react-navigation/native';
import { useContext } from 'react';
import { AuthContext } from '../App';
import * as authService from '../services/authService';
import { profileProgress } from '../utils/profileProgress';

// Example country list (expand as needed)
const countries = [
  { name: 'Nigeria', code: 'NG', callingCode: '234', flag: '🇳🇬' },
  { name: 'Ghana', code: 'GH', callingCode: '233', flag: '🇬🇭' },
  { name: 'United States', code: 'US', callingCode: '1', flag: '🇺🇸' },
  { name: 'United Kingdom', code: 'GB', callingCode: '44', flag: '🇬🇧' },
];

const languages = [
  {
    code: 'en',
    country: 'United States',
    label: 'English',
    flag: require('../assets/flags/US.png'),
  },
  {
    code: 'fr',
    country: 'France',
    label: 'French',
    flag: require('../assets/flags/FR.png'),
  },
  {
    code: 'es',
    country: 'Spain',
    label: 'Spanish',
    flag: require('../assets/flags/ES.png'),
  },
  {
    code: 'it',
    country: 'Italy',
    label: 'Italian',
    flag: require('../assets/flags/IT.png'),
  },
  {
    code: 'cn',
    country: 'China',
    label: 'Chinese',
    flag: require('../assets/flags/CN.png'),
  },
  {
    code: 'de',
    country: 'Germany',
    label: 'German',
    flag: require('../assets/flags/DE.png'),
  },
  {
    code: 'ru',
    country: 'Russia',
    label: 'Russian',
    flag: require('../assets/flags/RU.png'),
  },
];

export default function ProfileEdithPage() {
  const { profile, updateProfile, refreshProfile } = useContext(AuthContext);
  const initialCountry =
    countries.find(c => `+${c.callingCode}` === profile?.country_code) || countries[0];
  const initialLang =
    languages.find(l => l.code === profile?.preferred_language) || null;

  const [selectedCountry, setSelectedCountry] = useState(initialCountry);
  const [phone, setPhone] = useState(profile?.phone_number || '');
  const [modalVisible, setModalVisible] = useState(false);

  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState(initialLang);

  const [date, setDate] = useState(profile?.date_of_birth || '');
  const [isoBirthDate, setIsoBirthDate] = useState(profile?.date_of_birth || '');
  const [showPicker, setShowPicker] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [currentPassword, setCurrentPassword] = useState('');
  const progress = profileProgress(profile);
  const [saving, setSaving] = useState(false);

  const navigation = useNavigation();
  const [selectedImage, setSelectedImage] = useState<string | null>(profile?.image || null);
  const [selectedImageAsset, setSelectedImageAsset] = useState<{
    uri: string;
    name?: string;
    type?: string;
  } | null>(null);

  // 3. Initialize name from existing profile
  const [name, setName] = useState(profile?.name || '');

  // 4. Add the handleSave function inside the component
  const handleSave = async () => {
    if (newPassword && newPassword.length < 6) {
      Alert.alert('Password', 'Use at least 6 characters.');
      return;
    }
    if (newPassword && !currentPassword) {
      Alert.alert('Password', 'Enter your current password to change it.');
      return;
    }
    setSaving(true);
    try {
      const trimmed = name.trim();
      const parts = trimmed.split(' ');
      const firstname = parts[0] || profile?.firstname || '';
      const surname = parts.slice(1).join(' ') || profile?.surname || '';

      await authService.updateProfile({
        firstname,
        surname,
        phone_number: phone.trim() || undefined,
        country_code: `+${selectedCountry.callingCode}`,
        preferred_language: selectedLanguage?.code || undefined,
        date_of_birth: isoBirthDate || undefined,
      });

      if (selectedImageAsset) {
        await authService.uploadAvatar(selectedImageAsset);
      }

      if (newPassword) {
        await authService.changePassword(currentPassword, newPassword);
      }

      if (refreshProfile) {
        await refreshProfile();
      } else {
        updateProfile({ name: trimmed, image: selectedImage });
      }
      navigation.goBack();
    } catch (err: any) {
      Alert.alert('Update Failed', err?.message || 'Unable to save profile');
    } finally {
      setSaving(false);
    }
  };

  const onChange = (event, selectedDate) => {
    setShowPicker(false);

    if (selectedDate) {
      const d = selectedDate;

      // Format date (DD/MM/YYYY)
      const formatted =
        d.getDate().toString().padStart(2, '0') +
        '/' +
        (d.getMonth() + 1).toString().padStart(2, '0') +
        '/' +
        d.getFullYear();

      setDate(formatted);
      setIsoBirthDate(toIsoDate(d));
    }
  };

  const openPickerOptions = () => {
    Alert.alert(
      'Upload Photo',
      'Choose an option',
      [
        { text: 'Camera', onPress: () => choose(takePhoto) },
        { text: 'Gallery', onPress: () => choose(pickPhoto) },
        { text: 'Cancel', style: 'cancel' },
      ],
      { cancelable: true },
    );
  };

  const choose = async (getPhoto: typeof pickPhoto) => {
    const photo = await getPhoto();
    if (!photo) return;
    setSelectedImage(photo.uri);
    setSelectedImageAsset({
      uri: photo.uri,
      name: photo.fileName,
      type: photo.type,
    });
  };

  return (
    <View style={styles.container}>
      <EditProfileBar />
      <BackButton />

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.imagebox}>
          <View style={styles.imagepickerbox}>
            <TouchableOpacity
              style={styles.imagepickerbox}
              onPress={openPickerOptions}
              activeOpacity={0.8}
            >
              {/* Background Image */}
              {selectedImage && (
                <Image
                  source={{ uri: selectedImage }}
                  style={styles.backgroundImage}
                />
              )}
              {/* Camera Icon Overlay */}
              <View style={styles.cameraOverlay}>
                <Image
                  source={require('../assets/camera-add-03.png')}
                  style={styles.cameraIcon}
                />
              </View>
            </TouchableOpacity>
          </View>
          {profile?.email_verified && (
            <View style={styles.profileverify}>
              <Text>Verified</Text>
            </View>
          )}

          <Text style={styles.progress}>
            Progress ({progress.done}/{progress.total})
          </Text>
        </View>

        {/* 89 more for the current password field */}
        <View style={[styles.formbox, newPassword ? { height: 627 } : null]}>
          {/**FULL NAME  INPUT */}
          <View style={styles.inputbox1}>
            <Text style={styles.inputtext1}>Full name</Text>

            <TextInput
              placeholder="Enter full name"
              value={name}
              onChangeText={setName} // 👈 add this
              style={{
                height: 46,
                borderWidth: 1,
                borderColor: '#E2E8F9',
                borderRadius: 10,
                paddingHorizontal: 14,
              }}
            />
          </View>

          {/**EMAIL INPUT */}
          <View style={styles.inputbox1}>
            <Text style={styles.inputtext1}>Email</Text>

            <TextInput
              placeholder="Enter Email"
              value={profile?.email || ''}
              editable={false}
              style={{
                height: 46,
                borderWidth: 1,
                borderColor: '#E2E8F9',
                borderRadius: 10,
                paddingHorizontal: 14,
              }}
            />
          </View>

          {/**PHONE NUMBER INPUT */}

          <View style={styles.inputbox2}>
            <Text style={styles.inputtext2}>Phone Number</Text>

            <View style={styles.inputContainer}>
              {/* Country flag dropdown */}
              <TouchableOpacity
                style={styles.countryBox}
                onPress={() => setModalVisible(true)}
              >
                <Text style={styles.flag}>{selectedCountry.flag}</Text>
                <Text style={styles.callingCode}>
                  +{selectedCountry.callingCode}
                </Text>
              </TouchableOpacity>

              {/* Phone number input */}
              <TextInput
                placeholder="812 345 6789"
                keyboardType="phone-pad"
                value={phone}
                onChangeText={setPhone}
                style={styles.input}
              />
            </View>

            {/* Modal for selecting country */}
            <Modal
              visible={modalVisible}
              animationType="slide"
              transparent
              onRequestClose={() => setModalVisible(false)}
            >
              <View style={styles.modalOverlay}>
                <View style={styles.modalBox}>
                  <Text style={styles.modalTitle}>Select Country</Text>
                  <FlatList
                    data={countries}
                    keyExtractor={item => item.code}
                    renderItem={({ item }) => (
                      <TouchableOpacity
                        style={styles.countryRow}
                        onPress={() => {
                          setSelectedCountry(item);
                          setModalVisible(false);
                        }}
                      >
                        <Text style={styles.flag}>{item.flag}</Text>
                        <Text style={styles.countryName}>{item.name}</Text>
                        <Text style={styles.countryCode}>
                          +{item.callingCode}
                        </Text>
                      </TouchableOpacity>
                    )}
                  />
                </View>
              </View>
            </Modal>
          </View>

          {/**LANGUAGE INPUT */}

          <View style={styles.inputbox1}>
            <Text style={styles.inputtext1}>Language preference</Text>
            {/* INPUT BOX */}
            <TouchableOpacity
              style={styles.inputWrapper}
              onPress={() => setShowDropdown(true)}
              activeOpacity={0.8}
            >
              <Text
                style={[
                  styles.langinput,
                  { color: selectedLanguage ? '#000' : '#999' },
                ]}
              >
                {selectedLanguage
                  ? selectedLanguage.label
                  : 'Choose a language'}
              </Text>

              <Ionicons
                name="chevron-down"
                size={20}
                color="#7A7A7A"
                style={styles.icon}
              />
            </TouchableOpacity>

            {/* DROPDOWN MODAL */}
            <Modal transparent visible={showDropdown} animationType="fade">
              <View style={styles.overlay}>
                {/* Tap outside to close */}
                <TouchableOpacity
                  style={{ flex: 1 }}
                  activeOpacity={1}
                  onPress={() => setShowDropdown(false)}
                />

                {/* Actual dropdown NOT touch-blocked */}
                <View style={styles.dropdownBox}>
                  <FlatList
                    data={languages}
                    keyExtractor={item => item.code}
                    renderItem={({ item }) => (
                      <TouchableOpacity
                        style={[
                          styles.dropdownItem,
                          selectedLanguage?.code === item.code && {
                            borderWidth: 1,
                            borderColor: '#2C247A',
                            borderRadius: 10,
                            backgroundColor: '#F7F6FF',
                          },
                        ]}
                        onPress={() => {
                          setSelectedLanguage(item);
                          setShowDropdown(false);
                        }}
                      >
                        <Image
                          source={item.flag}
                          style={styles.flag2}
                        />
                        <Text style={styles.langText}>{item.label}</Text>

                        <View style={styles.radioOuter}>
                          {selectedLanguage?.code === item.code && (
                            <View style={styles.radioInner} />
                          )}
                        </View>
                      </TouchableOpacity>
                    )}
                  />
                </View>
              </View>
            </Modal>
          </View>

          {/** BIRTHDAY INPUT */}
          <View style={styles.inputbox1}>
            <Text style={styles.inputtext1}>Birthday</Text>

            {/* TAP WHOLE FIELD TO OPEN PICKER */}
            <TouchableOpacity
              style={styles.birthinputContainer}
              onPress={() => setShowPicker(true)}
              activeOpacity={0.7}
            >
              <TextInput
                placeholder="Choose birthday"
                value={date}
                editable={false} // disable typing
                style={styles.birthinput}
              />

              <Ionicons
                name="calendar-outline"
                size={20}
                color="#888"
                style={styles.calendarIcon}
              />
            </TouchableOpacity>

            {showPicker && (
              <DateTimePicker
                mode="date"
                display="calendar"
                value={new Date()}
                onChange={onChange}
              />
            )}
          </View>

          {/**ENTER PASSWORD INPUT */}
          <View>
            <PasswordInput
              label="Create Password"
              onChange={setNewPassword}
            />
          </View>

          {/** ASKED FOR ONLY WHEN THE PASSWORD CHANGES */}
          {newPassword ? (
            <View style={styles.inputbox1}>
              <Text style={styles.inputtext1}>Current password</Text>

              <TextInput
                placeholder="Enter current password"
                secureTextEntry
                autoCapitalize="none"
                value={currentPassword}
                onChangeText={setCurrentPassword}
                style={{
                  height: 46,
                  borderWidth: 1,
                  borderColor: '#E2E8F9',
                  borderRadius: 10,
                  paddingHorizontal: 14,
                }}
              />
            </View>
          ) : null}
        </View>

        <TouchableOpacity
          style={styles.savebox}
          onPress={handleSave}
          disabled={saving}
        >
          <Text style={styles.savetext}>{saving ? 'Saving...' : 'Save'}</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 20,
  },

  imagebox: {
    height: 200,
    alignItems: 'center',
    paddingTop: 10,
  },

  imagepickerbox: {
    height: 108,
    width: 108,
    borderRadius: 54,
    borderWidth: 1,
    borderColor: '#ccc',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
    position: 'relative', // 🔥 REQUIRED
  },

  imagepickerbox2: {
    height: 108,
    width: 108,
    borderRadius: 54,
    borderWidth: 1,
    backgroundColor: '#FFE7CC',
  },

  backgroundImage: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
    position: 'absolute', // 🔥 LAYER 1
    top: 0,
    left: 0,
  },

  cameraOverlay: {
    position: 'absolute', // 🔥 LAYER 2
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(0,0,0,0.35)',
    width: '100%',
    height: '100%',
    zIndex: 2,
  },

  cameraIcon: {
    width: 22,
    height: 20,
    tintColor: '#666',
  },

  profileverify: {
    marginTop: 15,
    backgroundColor: '#F2F8F9',
    width: 60,
    alignItems: 'center',
    borderRadius: 2,
    marginVertical: 6,
  },

  progress: {
    color: '#999999',
  },
  //FORM STYLING

  formbox: {
    height: 538,

    marginTop: 40,
  },

  inputbox1: {
    height: 69,
    marginBottom: 20,
  },
  inputtext1: {
    marginBottom: 5,
    fontSize: 12,
    color: '#6C7278',
    fontWeight: '500',
  },

  inputbox2: {
    marginBottom: 20,
  },
  inputtext2: {
    marginBottom: 5,
    fontWeight: '500',
    color: '#6C7278',
    fontSize: 12,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F9',
    borderRadius: 10,
    height: 46,
    paddingHorizontal: 10,
  },
  countryBox: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 10,
  },
  flag: {
    fontSize: 20,
    marginRight: 4,
  },
  callingCode: {
    fontSize: 16,
  },
  input: {
    flex: 1,
    height: '100%',
    fontSize: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
  },
  modalBox: {
    backgroundColor: '#fff',
    marginHorizontal: 30,
    borderRadius: 12,
    padding: 16,
    maxHeight: '70%',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 12,
    textAlign: 'center',
  },
  countryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
  },
  countryName: {
    flex: 1,
    fontSize: 16,
    marginLeft: 10,
  },
  countryCode: {
    fontSize: 16,
  },

  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F9',
    borderRadius: 10,
    height: 46,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },

  langinput: {
    flex: 1, // take available space
    height: '100%',
    fontSize: 14,
  },

  icon: {
    marginLeft: 10,
  },

  // DROPDOWN
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.2)',
    justifyContent: 'center',
  },
  dropdownBox: {
    backgroundColor: '#fff',
    borderRadius: 12,
    paddingVertical: 15,
    paddingHorizontal: 10,
    elevation: 3,
    width: '100%',
  },
  dropdownItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 15,
    borderRadius: 10, // <--- add this
    marginVertical: 4, // spacing between items
  },
  flag2: {
    width: 28,
    height: 20,
    marginRight: 10,
    borderRadius: 4,
  },
  langText: {
    fontSize: 16,
    color: '#333',
  },

  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#2C247A',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 'auto', // push it to the right
  },

  radioInner: {
    width: 12,
    height: 12,
    borderRadius: 12,
    backgroundColor: '#2C247A',
  },

  birthinputContainer: {
    position: 'relative',
    justifyContent: 'center',
  },
  birthinput: {
    height: 46,
    borderWidth: 1,
    borderColor: '#E2E8F9',
    borderRadius: 10,
    paddingHorizontal: 14,
    paddingRight: 40, // space for icon
    justifyContent: 'center',
  },
  calendarIcon: {
    position: 'absolute',
    right: 12,
  },

  savebox: {
    height: 48,
    backgroundColor: '#2C247A',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 10,
    marginVertical: 35,
  },
  savetext: { fontSize: 16, color: '#fff', fontWeight: '600' },
});
