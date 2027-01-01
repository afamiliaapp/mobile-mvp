/* eslint-env jest */
// Native modules do not exist in Jest, so replace them with simple stand-ins.
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock'),
);
jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);
jest.mock('react-native-splash-screen', () => ({ hide: jest.fn() }));
jest.mock('react-native-image-picker', () => ({
  launchCamera: jest.fn(),
  launchImageLibrary: jest.fn(),
}));
jest.mock('@react-native-camera-roll/camera-roll', () => ({
  CameraRoll: { saveAsset: jest.fn() },
}));
jest.mock('react-native-blob-util', () => ({
  fs: {
    dirs: { CacheDir: '/cache' },
    unlink: jest.fn(() => Promise.resolve()),
  },
  config: jest.fn(),
}));
jest.mock('react-native-sound', () => {
  const Sound = jest.fn();
  Sound.setCategory = jest.fn();
  return Sound;
});
jest.mock('react-native-webview', () => ({ WebView: 'WebView' }));
jest.mock('@react-native-community/datetimepicker', () => 'DateTimePicker');
jest.mock('@react-native-picker/picker', () => {
  const Picker = () => null;
  Picker.Item = () => null;
  return { Picker };
});
