import { PermissionsAndroid, Platform } from 'react-native';
import { CameraRoll } from '@react-native-camera-roll/camera-roll';
import ReactNativeBlobUtil from 'react-native-blob-util';
import {
  ImagePickerResponse,
  launchCamera,
  launchImageLibrary,
} from 'react-native-image-picker';

export type PickedPhoto = { uri: string; fileName: string; type: string };

// Anything below 1 makes the phone convert formats such as HEIC to JPEG,
// which every phone can show.
const OPTIONS = { mediaType: 'photo', quality: 0.9 } as const;

/** Lets the user choose a photo; null when they cancel. */
export async function pickPhoto(): Promise<PickedPhoto | null> {
  return fromResult(
    await launchImageLibrary({ ...OPTIONS, selectionLimit: 1 }),
  );
}

/** Opens the phone's camera app; null when the user cancels. */
export async function takePhoto(): Promise<PickedPhoto | null> {
  return fromResult(await launchCamera(OPTIONS));
}

function fromResult(result: ImagePickerResponse): PickedPhoto | null {
  const asset = result.assets?.[0];
  if (result.didCancel || result.errorCode || !asset?.uri) return null;
  return {
    uri: asset.uri,
    fileName: asset.fileName || asset.uri.split('/').pop() || 'photo.jpg',
    type: asset.type || 'image/jpeg',
  };
}

/** Saves a photo to the phone's gallery. */
export async function savePhoto(uri: string) {
  if (Platform.OS === 'android' && Platform.Version < 29) {
    const answer = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.WRITE_EXTERNAL_STORAGE,
    );
    if (answer !== PermissionsAndroid.RESULTS.GRANTED) {
      throw new Error('Allow access to your photos to save this one.');
    }
  }
  if (!/^https?:/.test(uri)) {
    await CameraRoll.saveAsset(uri, { type: 'photo' });
    return;
  }

  // The gallery only takes files that are on the phone.
  const { fs, config } = ReactNativeBlobUtil;
  const path = `${fs.dirs.CacheDir}/${uri.split('/').pop()}`;
  try {
    const response = await config({ path }).fetch('GET', uri);
    if (response.info().status !== 200) {
      throw new Error('The photo could not be downloaded.');
    }
    await CameraRoll.saveAsset(`file://${path}`, { type: 'photo' });
  } finally {
    fs.unlink(path).catch(() => {});
  }
}
