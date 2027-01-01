import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { AppState } from 'react-native';
import { AuthContext } from '../App';
import * as featuresService from '../services/featuresService';

const UnreadContext = createContext({
  unread: 0,
  setUnread: (_count: number) => {},
  refreshUnread: () => {},
});

/** How many notifications the signed-in user has not read. */
export const UnreadProvider = ({ children }: { children: React.ReactNode }) => {
  const [unread, setUnread] = useState(0);
  const auth = useContext(AuthContext);
  const isAuthenticated = auth?.isAuthenticated;

  const refreshUnread = useCallback(() => {
    if (!isAuthenticated) return;
    featuresService
      .getUnreadCount()
      .then(res => setUnread(res.unread_count))
      .catch(() => {}); // the dot is only a hint
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isAuthenticated) setUnread(0);
    refreshUnread();
    const sub = AppState.addEventListener('change', state => {
      if (state === 'active') refreshUnread();
    });
    return () => sub.remove();
  }, [isAuthenticated, refreshUnread]);

  const value = useMemo(
    () => ({ unread, setUnread, refreshUnread }),
    [unread, refreshUnread],
  );
  return (
    <UnreadContext.Provider value={value}>{children}</UnreadContext.Provider>
  );
};

export const useUnread = () => useContext(UnreadContext);
