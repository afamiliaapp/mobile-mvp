import { useContext, useEffect, useRef } from 'react';
import { Alert, Linking } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthContext } from '../App';
import { useBudgets } from '../context/BudgetContext';
import { useChores } from '../context/ChoreContext';
import { useEvents } from '../context/Eventscontext';
import { useFamily } from '../context/FamilyContext';
import { useMeals } from '../context/MealContext';
import { ApiError } from '../services/api';
import * as familyService from '../services/familyService';
import { showSaveError } from '../utils/showSaveError';

// A link may be opened before signing up, so it is kept until it is answered.
const LINK_KEY = '@pending_invite_link';

export const inviteTokenFrom = (url?: string | null) =>
  /^afamilia:\/\/invite\/([\w-]+)\/?$/.exec(url || '')?.[1] || null;

const wasRefused = (e: unknown) => e instanceof ApiError && e.status < 500;

type Invitation = {
  spaceName: string;
  inviterName?: string | null;
  join: (leaveCurrent: boolean) => Promise<unknown>;
  decline: () => Promise<unknown>;
};

const ask = (title: string, message: string, yes: string, no: string) =>
  new Promise<'yes' | 'no' | 'later'>(resolve =>
    Alert.alert(
      title,
      message,
      [
        { text: 'Later', onPress: () => resolve('later') },
        { text: no, style: 'destructive', onPress: () => resolve('no') },
        { text: yes, onPress: () => resolve('yes') },
      ],
      { cancelable: true, onDismiss: () => resolve('later') },
    ),
  );

/** Asks the signed-in user about invitations. It draws nothing itself. */
export default function FamilyInvitations() {
  const { isAuthenticated } = useContext(AuthContext);
  const { refreshFamily } = useFamily();
  const { refreshBudgets } = useBudgets();
  const { refreshChores } = useChores();
  const { refreshEvents } = useEvents();
  const { refreshMeals } = useMeals();
  const busy = useRef(false);

  const linkInvitation = async (): Promise<Invitation | null> => {
    const token = await AsyncStorage.getItem(LINK_KEY);
    if (!token) return null;
    const forget = () => AsyncStorage.removeItem(LINK_KEY);
    try {
      const link = await familyService.inspectInviteLink(token);
      return {
        spaceName: link.space_name,
        inviterName: link.inviter_name,
        join: async leave => {
          try {
            await familyService.joinWithLink(token, leave);
          } catch (e) {
            if (wasRefused(e)) await forget();
            throw e;
          }
          await forget();
        },
        decline: forget,
      };
    } catch (e) {
      // Keep the link if we are offline or the server is having trouble.
      if (wasRefused(e)) {
        await forget();
        showSaveError('Invite Link Not Opened', e);
      }
      return null;
    }
  };

  const emailInvitations = async (): Promise<Invitation[]> =>
    (await familyService.getMyInvites()).map(invite => ({
      spaceName: invite.space_name || 'a family space',
      inviterName: invite.inviter_name,
      join: leave => familyService.acceptInvite(invite.id, leave),
      decline: () => familyService.declineInvite(invite.id),
    }));

  const currentSpaceName = async () => {
    try {
      return (await familyService.getSpace()).name;
    } catch (e) {
      if (e instanceof ApiError && e.status === 404) return null;
      throw e;
    }
  };

  const check = async () => {
    if (busy.current) return;
    busy.current = true;
    try {
      const link = await linkInvitation();
      const invitations = [...(link ? [link] : []), ...(await emailInvitations())];
      for (const invitation of invitations) {
        const current = await currentSpaceName();
        const from = invitation.inviterName || 'A family manager';
        const answer = await ask(
          'Family Invitation',
          `${from} invited you to join "${invitation.spaceName}".` +
            (current
              ? ` You will leave "${current}", and what is saved there will not move with you.`
              : ''),
          'Join',
          'Decline',
        );
        try {
          if (answer === 'yes') {
            await invitation.join(!!current);
            await Promise.all([
              refreshFamily(),
              refreshBudgets(),
              refreshChores(),
              refreshEvents(),
              refreshMeals(),
            ]);
            break;
          }
          if (answer === 'no') await invitation.decline();
        } catch (e) {
          showSaveError('Invitation Not Answered', e);
        }
      }
    } catch (e) {
      console.error('Failed to check invitations', e);
    } finally {
      busy.current = false;
    }
  };

  const latest = useRef({ check, isAuthenticated });
  latest.current = { check, isAuthenticated };

  useEffect(() => {
    const open = async (url?: string | null) => {
      const token = inviteTokenFrom(url);
      if (!token) return;
      await AsyncStorage.setItem(LINK_KEY, token);
      if (latest.current.isAuthenticated) latest.current.check();
    };
    Linking.getInitialURL().then(open).catch(() => {});
    const subscription = Linking.addEventListener('url', e => open(e.url));
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (isAuthenticated) latest.current.check();
  }, [isAuthenticated]);

  return null;
}
