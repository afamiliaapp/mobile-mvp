import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { AuthContext } from '../App';
import * as familyService from '../services/familyService';
import { showSaveError } from '../utils/showSaveError';

export type FamilyPerson = { userId: number; name: string };

interface FamilyContextType {
  members: familyService.FamilyMemberItem[];
  /** Everyone in the family, for member pickers. */
  people: FamilyPerson[];
  /** Everyone except the signed-in user. */
  others: FamilyPerson[];
  /** A member's current name; the fallback is for people who have left. */
  nameOf: (userId?: number | null, fallback?: string) => string;
  isManager: boolean;
  /** Managers, mothers and fathers; the API decides the same way. */
  isParent: boolean;
  spaceName: string;
  renameSpace: (name: string) => Promise<void>;
  refreshFamily: () => Promise<void>;
}

export const memberName = (m: familyService.FamilyMemberItem) =>
  m.display_name ||
  m.user?.name ||
  `${m.user?.firstname || ''} ${m.user?.surname || ''}`.trim() ||
  m.user?.email ||
  'Member';

const FamilyContext = createContext<FamilyContextType | undefined>(undefined);

export const FamilyProvider = ({ children }: { children: React.ReactNode }) => {
  const [members, setMembers] = useState<familyService.FamilyMemberItem[]>([]);
  const [spaceName, setSpaceName] = useState('');
  const auth = useContext(AuthContext);
  const isAuthenticated = auth?.isAuthenticated;
  const myId = auth?.profile?.id;

  const refreshFamily = useCallback(async () => {
    try {
      const space = await familyService.getSpace();
      setMembers(space.members);
      setSpaceName(space.name);
    } catch (e) {
      console.error('Failed to load family', e);
    }
  }, []);

  useEffect(() => {
    if (isAuthenticated) {
      refreshFamily();
    } else {
      setMembers([]);
      setSpaceName('');
    }
  }, [isAuthenticated, refreshFamily]);

  const renameSpace = async (name: string) => {
    const previous = spaceName;
    setSpaceName(name);
    try {
      const saved = await familyService.renameSpace(name);
      setSpaceName(saved.name);
    } catch (e) {
      setSpaceName(previous);
      showSaveError('Name Not Saved', e);
    }
  };

  const people = useMemo(
    () => members.map(m => ({ userId: m.user_id, name: memberName(m) })),
    [members],
  );

  const nameOf = useCallback(
    (userId?: number | null, fallback = '') =>
      people.find(p => p.userId === userId)?.name || fallback,
    [people],
  );

  return (
    <FamilyContext.Provider
      value={{
        members,
        people,
        others: people.filter(p => p.userId !== myId),
        nameOf,
        isManager: members.some(m => m.user_id === myId && m.role === 'manager'),
        isParent: members.some(
          m =>
            m.user_id === myId &&
            /(^|\s)(manager|parent|father|mother)$/i.test(m.role.trim()),
        ),
        spaceName,
        renameSpace,
        refreshFamily,
      }}
    >
      {children}
    </FamilyContext.Provider>
  );
};

export const useFamily = () => {
  const ctx = useContext(FamilyContext);
  if (!ctx) throw new Error('useFamily must be used within FamilyProvider');
  return ctx;
};
