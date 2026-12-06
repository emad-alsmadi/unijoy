'use client';
import { useToast } from "@/hooks/use-toast";
import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import EventCard from './EventCard';
import { EventCategory } from '@/types';
import { get } from '@/lib/api/base';
import { useI18n } from '@/context/I18nContext';


const PastEvents = () => {
  const { t } = useI18n();

    const [events, setEvents] = useState<EventCategory[]>([]);
    const [loading, setLoading] = useState<boolean>(false);
    const { toast } = useToast();


    useEffect(() => {
        const fetchEvents = async () => {
            setLoading(true);

            try {
                // Shared API client: goes through the same-origin /api/backend proxy in the browser.
                const data = await get<{ events?: EventCategory[] }>('/events?type=past');
                setEvents(data?.events || []);
            } catch (error: any) {
                // Handle connection errors or unexpected errors.
                toast({
                    title: t('common.error', 'Error'),
                    description: error?.message || t('common.unexpectedError', 'An unexpected error occurred.'),
                    className: "bg-red-600 text-white border-0",
                });
                return;
            } finally {
                setLoading(false);
            }
        };

        fetchEvents();
    }, []);

    return (
        <section className="py-12 bg-muted/60">
            <div className="container mx-auto px-4">
                {/* The title and filter buttons  */}
                <div className="flex flex-col md:flex-row justify-between items-center mb-8">
                    <h2 className="text-2xl font-bold text-foreground mb-4 md:mb-0">{t('pastEvents.pastEvents', 'Past Events')}</h2>
                </div>

                {/* Loading or error states */}
                {/* {loading && <p className="text-center text-muted-foreground">Loading events...</p>}
                {error && <p className="text-center text-red-500">{error}</p>} */}

                {/* Card Network */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
                    {/* {!loading &&
                        !error && */}
                    <AnimatePresence>
                        {events.slice(0, 6).map((event) => (
                            <motion.div
                                key={event._id as string}
                                variants={{
                                    hidden: { opacity: 0, y: 20 },
                                    visible: { opacity: 1, y: 0 }
                                }}
                                whileHover={{
                                    y: -5,
                                    transition: { type: 'spring', stiffness: 300 }
                                }}
                                className="relative group"
                            >
                                <EventCard event={event} />
                            </motion.div>
                        ))}
                    </AnimatePresence>
                </div>

                {/* زر عرض الكل */}
                <div className="text-center">
                    <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        className="bg-primary text-primary-foreground px-6 py-3 rounded-full text-sm font-medium"
                    >
                        <Link href="/events">{t('common.seeAllEvents', 'See All Events')}</Link>
                    </motion.button>
                </div>
            </div>
        </section >
    );
};

export default PastEvents;