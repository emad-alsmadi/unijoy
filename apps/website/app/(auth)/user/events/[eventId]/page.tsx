'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { useToast } from '@/hooks/use-toast';
import { motion } from 'framer-motion';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import {
  CalendarDays,
  MapPin,
  Clock3,
  Users2,
  Download,
  DollarSign,
  Layers3,
  ImageIcon,
} from 'lucide-react';
import Image from 'next/image';
import { useAuth } from '@/context/AuthContext';

import { EventCategory } from '@/types';
import dynamic from 'next/dynamic';
import { fetchEvent } from '@/lib/api/events';
import { useI18n } from '@/context/I18nContext';
import { EventDetailsSkeleton } from '@/components/skeletons';
const NotFound = dynamic(() => import('@/components/ui/NotFound'));
const EventDetails = dynamic(() => import('@/components/ui/eventDetials'));

export default function EventDetailsPage() {
  const params = useParams();
  const { token, userRole } = useAuth();
  const { t } = useI18n();

  const [loading, setLoading] = useState(false);
  const { toast } = useToast();
  const [event, setEvent] = useState<EventCategory | null>();
  const eventId = params.eventId as string;

  useEffect(() => {
    if (token) {
      fetchEvent(setLoading, token, eventId, undefined, toast).then((data) => {
        setEvent(data);
      });
    }
  }, [token, eventId]);

  if (loading) {
    return <EventDetailsSkeleton />;
  }

  return (
    <>
      {event ? (
        <EventDetails
          event={event}
          userRole={userRole}
        />
      ) : (
        <NotFound message={t('events.eventNotFound', 'Event not found')} />
      )}
    </>
  );
}
