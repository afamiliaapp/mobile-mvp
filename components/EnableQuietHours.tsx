import {
  Alert,
  Image,
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import React, { useState } from 'react';
import DateTimePicker from '@react-native-community/datetimepicker';
import ThemedText from './ThemedText';
import * as settingsService from '../services/settingsService';
import { showSaveError } from '../utils/showSaveError';

const toClock = (d: Date) =>
  `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(
    2,
    '0',
  )}`;

const toDate = (clock: string) => {
  const d = new Date();
  const [hours, minutes] = clock.split(':').map(Number);
  d.setHours(hours, minutes, 0, 0);
  return d;
};

type Props = {
  settings: settingsService.UserSettings | null;
  onSaved: (settings: settingsService.UserSettings) => void;
};

export default function EnableQuietHours({ settings, onSaved }: Props) {
  const [ShowModalQuietHour, setShowModalQuietHour] = useState(false);
  const [start, setStart] = useState<string | null>(null);
  const [end, setEnd] = useState<string | null>(null);
  const [picking, setPicking] = useState<'start' | 'end' | null>(null);
  const [saving, setSaving] = useState(false);

  const open = () => {
    setStart(settings?.quiet_start ?? null);
    setEnd(settings?.quiet_end ?? null);
    setShowModalQuietHour(true);
  };

  const save = async (quiet_start: string | null, quiet_end: string | null) => {
    setSaving(true);
    try {
      onSaved(
        await settingsService.saveMySettings({
          quiet_start,
          quiet_end,
          utc_offset_minutes: -new Date().getTimezoneOffset(),
        }),
      );
      setShowModalQuietHour(false);
    } catch (e) {
      showSaveError('Quiet Hours Not Saved', e);
    } finally {
      setSaving(false);
    }
  };

  const handleSave = () => {
    if (!start || !end || start === end) {
      Alert.alert('Quiet Hours', 'Choose a start time and a different end time.');
      return;
    }
    save(start, end);
  };

  return (
    <View>
      <View style={styles.settingsbox3}>
        <ThemedText style={styles.subtitletxt}>Enable Quiet Hours</ThemedText>

        <TouchableOpacity
          onPress={open}
          disabled={!settings}
        >
          <Image
            style={styles.editImg}
            source={require('../assets/pencil-edit-01 (2).png')}
          />
        </TouchableOpacity>

        {/* MODAL for DELETE  */}
        <Modal transparent animationType="slide" visible={ShowModalQuietHour}>
          <View style={styles.modalOverlay}>
            <View style={styles.modalDelBox2}>
              <ScrollView>
                <View style={styles.modalTitleBox2}>
                  <Text style={styles.modalTitle}>Enable quiet hour</Text>
                </View>

                <View style={styles.timeselectorbox}>
                  <Text style={styles.timeselectorTitle}>Start Time</Text>

                  <TouchableOpacity
                    style={styles.timeselectbox}
                    onPress={() => setPicking('start')}
                  >
                    <Text style={styles.timeselectorTitle2}>
                      {start || 'Select start time'}
                    </Text>

                    <Image source={require('../assets/clock-01.png')} />
                  </TouchableOpacity>
                </View>

                <View>
                  <Text style={styles.timeselectorTitle}>End Time</Text>

                  <TouchableOpacity
                    style={styles.timeselectbox}
                    onPress={() => setPicking('end')}
                  >
                    <Text style={styles.timeselectorTitle2}>
                      {end || 'Select end time'}
                    </Text>

                    <Image source={require('../assets/clock-01.png')} />
                  </TouchableOpacity>
                </View>

                {picking && (
                  <DateTimePicker
                    mode="time"
                    is24Hour={true}
                    value={toDate(
                      (picking === 'start' ? start : end) || '22:00',
                    )}
                    onChange={(event, time) => {
                      const which = picking;
                      setPicking(null);
                      if (event.type === 'dismissed' || !time) return;
                      (which === 'start' ? setStart : setEnd)(toClock(time));
                    }}
                  />
                )}

                <TouchableOpacity
                  style={styles.savebox}
                  onPress={handleSave}
                  disabled={saving}
                >
                  <Text style={styles.saveboxtxt}>
                    {saving ? 'Saving...' : 'Save'}
                  </Text>
                </TouchableOpacity>

                {settings?.quiet_start && (
                  <TouchableOpacity
                    onPress={() => save(null, null)}
                    disabled={saving}
                  >
                    <Text style={styles.cancelText}>Turn off quiet hours</Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity onPress={() => setShowModalQuietHour(false)}>
                  <Text style={styles.cancelText}>Cancel</Text>
                </TouchableOpacity>
              </ScrollView>
            </View>
          </View>
        </Modal>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  settingsbox3: {
    flex: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },

  subtitletxt: {
    fontSize: 12,
    fontWeight: 500,

    marginVertical: 15,
  },

  editImg: {
    height: 22,
    width: 22,
    marginRight: 12,
  },

  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalBox: {
    width: '100%',
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 16,
    height: '98%',
    marginTop: '100%',
  },
  modalBox2: {
    width: '100%',
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 16,
    height: '58%',
    marginTop: '100%',
  },

  modalDelBox2: {
    width: '100%',
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 16,
    paddingHorizontal: 20,
    height: '58%',
    marginTop: '100%',
  },

  modalTitleBox: {
    flex: 0,
    justifyContent: 'space-between',
    flexDirection: 'row',
    marginVertical: 20,
  },
  modalTitleBox2: {
    flex: 0,
    justifyContent: 'space-between',
    flexDirection: 'column',
    marginVertical: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 10,
    color: '#1B1C1E',
  },

  timeselectbox: {
    height: 46,
    borderWidth: 1,
    borderColor: '#E2E8F9',
    flex: 0,
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderRadius: 10,
    padding: 10,
    alignItems: 'center',
    marginTop: 5,
  },

  timeselectorTitle: {
    fontSize: 12,
    color: '#6C7278',
  },

  timeselectorTitle2: {
    fontSize: 14,
    color: '#1B1C1E',
  },

  timeselectorbox: {
    marginBottom: 30,
  },

  savebox: {
    height: 52,
    backgroundColor: '#2C247A',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    marginTop: 40,
  },
  saveboxtxt: {
    color: '#fff',
    fontSize: 16,
  },
  cancelText: {
    textAlign: 'center',
    color: '#999',
    marginTop: 20,
  },
});
