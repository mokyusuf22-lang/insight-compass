import { useEffect, useRef } from 'react';
import Cal, { getCalApi } from '@calcom/embed-react';

// One namespace per embed, so the booking listener below only hears this calendar.
const NAMESPACE = 'discovery-call';

interface Props {
  /** Cal.com event path, e.g. "name/30min". */
  calLink: string;
  name?: string;
  email?: string;
  notes?: string;
  /** Called once Cal.com confirms the booking. */
  onBooked: () => void;
}

/** A Cal.com booking calendar shown inside the page, with the user's details pre-filled. */
export function CalendarEmbed({ calLink, name, email, notes, onBooked }: Props) {
  // Keep the latest callback without re-registering the listener on every render.
  const onBookedRef = useRef(onBooked);
  onBookedRef.current = onBooked;

  useEffect(() => {
    let cancelled = false;
    let fired = false;
    const handle = () => {
      if (cancelled || fired) return;
      fired = true;
      onBookedRef.current();
    };
    (async () => {
      const cal = await getCalApi({ namespace: NAMESPACE });
      if (cancelled) return;
      cal('ui', {
        theme: 'light',
        hideEventTypeDetails: false,
        layout: 'month_view',
        cssVarsPerTheme: { light: { 'cal-brand': '#D9591C' }, dark: { 'cal-brand': '#D9591C' } },
      });
      // Cal.com sends both the original and the V2 event; whichever arrives first moves the user on.
      cal('on', { action: 'bookingSuccessfulV2', callback: handle });
      cal('on', { action: 'bookingSuccessful', callback: handle });
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const config: Record<string, string> = { layout: 'month_view', theme: 'light' };
  if (name?.trim()) config.name = name.trim();
  if (email?.trim()) config.email = email.trim();
  if (notes?.trim()) config.notes = notes.trim();

  return (
    <div className="overflow-hidden rounded-[14px] border border-bm-line">
      <Cal
        namespace={NAMESPACE}
        calLink={calLink}
        config={config}
        style={{ width: '100%', minHeight: 620, overflow: 'auto' }}
      />
    </div>
  );
}
