import { Alert } from 'react-native';

/** Tell the user a change was not saved, using the app's usual alert. */
export function showSaveError(title: string, err: any) {
  // A 401 already signs the user out, so a second message adds nothing.
  if (err?.status === 401) return;

  let message = 'Please check your connection and try again.';
  if (err?.status) {
    const detail = err?.data?.detail;
    message =
      typeof detail === 'string' ? detail : 'Something went wrong. Try again.';
  }
  Alert.alert(title, message);
}
