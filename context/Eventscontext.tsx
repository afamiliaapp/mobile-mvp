import React, { createContext, useContext, useEffect, useState } from 'react';
import { AuthContext } from '../App';
import * as domainService from '../services/domainService';
import { showSaveError } from '../utils/showSaveError';

export type Event = {
  id?: number | string;
  name: string;
  description: string;
  date: string;
  rawDate?: string;
  time: string;
  endTime?: string;
  category: string;
};

type EventsContextType = {
  events: Event[];
  setEvents: React.Dispatch<React.SetStateAction<Event[]>>;
  refreshEvents: () => Promise<void>;
  createEventItem: (payload: {
    name: string;
    description: string;
    isoDate: string;
    displayDate: string;
    time: string;
    endTime?: string;
    category: string;
  }) => Promise<void>;
  updateEventItem: (
    event: Event,
    updates: { name: string; description: string; category: string },
  ) => Promise<void>;
  deleteEventItem: (event: Event) => Promise<void>;
};

const formatIsoToDisplay = (isoDate: string) => {
  if (!isoDate || !isoDate.includes('-')) return isoDate;
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

const mapBackendEvent = (e: any): Event => ({
  id: e.id,
  name: e.name,
  description: e.description || '',
  date: formatIsoToDisplay(e.date),
  rawDate: e.date,
  time: e.time || '',
  endTime: e.end_time || '',
  category: e.category,
});

const EventsContext = createContext<EventsContextType | undefined>(undefined);

export function EventsProvider({ children }: { children: React.ReactNode }) {
  const [events, setEvents] = useState<Event[]>([]);
  const auth = useContext(AuthContext);
  const isAuthenticated = auth?.isAuthenticated;

  const refreshEvents = async () => {
    try {
      const list = await domainService.getEvents();
      setEvents(list.map(mapBackendEvent));
    } catch (e) {
      console.error('Failed to load events', e);
    }
  };

  useEffect(() => {
    if (isAuthenticated) {
      refreshEvents();
    } else {
      setEvents([]);
    }
  }, [isAuthenticated]);

  const createEventItem = async (payload: {
    name: string;
    description: string;
    isoDate: string;
    displayDate: string;
    time: string;
    endTime?: string;
    category: string;
  }) => {
    const tempId = `temp-${Date.now()}`;
    const optimistic: Event = {
      id: tempId,
      name: payload.name,
      description: payload.description,
      date: payload.displayDate,
      rawDate: payload.isoDate,
      time: payload.time,
      endTime: payload.endTime,
      category: payload.category,
    };
    setEvents(prev => [...prev, optimistic]);
    try {
      const created = await domainService.createEvent({
        name: payload.name,
        description: payload.description,
        date: payload.isoDate,
        time: payload.time,
        end_time: payload.endTime,
        category: payload.category,
      });
      setEvents(prev =>
        prev.map(ev => (ev.id === tempId ? mapBackendEvent(created) : ev)),
      );
    } catch (e) {
      setEvents(prev => prev.filter(ev => ev.id !== tempId));
      showSaveError('Event Not Saved', e);
    }
  };

  const updateEventItem = async (
    event: Event,
    updates: { name: string; description: string; category: string },
  ) => {
    setEvents(prev =>
      prev.map(ev => (ev === event || (event.id && ev.id === event.id) ? { ...ev, ...updates } : ev)),
    );
    if (event.id && !String(event.id).startsWith('temp-')) {
      try {
        await domainService.updateEvent(event.id, updates);
      } catch (e) {
        setEvents(prev => prev.map(ev => (ev.id === event.id ? event : ev)));
        showSaveError('Event Not Updated', e);
      }
    }
  };

  const deleteEventItem = async (event: Event) => {
    const previous = events;
    setEvents(prev =>
      prev.filter(ev => !(ev === event || (event.id && ev.id === event.id))),
    );
    if (event.id && !String(event.id).startsWith('temp-')) {
      try {
        await domainService.deleteEvent(event.id);
      } catch (e) {
        setEvents(previous);
        showSaveError('Event Not Deleted', e);
      }
    }
  };

  return (
    <EventsContext.Provider
      value={{
        events,
        setEvents,
        refreshEvents,
        createEventItem,
        updateEventItem,
        deleteEventItem,
      }}
    >
      {children}
    </EventsContext.Provider>
  );
}

export function useEvents() {
  const context = useContext(EventsContext);
  if (!context) throw new Error('useEvents must be used within EventsProvider');
  return context;
}
