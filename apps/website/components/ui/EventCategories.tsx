// components/EventCategories.tsx
"use client";
import { Music, Code, Microscope, Theater, Mic2, PartyPopper, CalendarDays, Gamepad } from 'lucide-react';
import { useI18n } from '@/context/I18nContext';
const categories = [
    { icon: <Music size={28} />, key: "musicEvents", label: "Music Events" },
    { icon: <Code size={28} />, key: "coding", label: "Coding" },
    { icon: <Microscope size={28} />, key: "science", label: "Science" },
    { icon: <Theater size={28} />, key: "cultural", label: "Cultural" }
];

export default function EventCategories() {
  const { t } = useI18n();
    return (

        <section className="relative py-12 bg-gradient-to-br from-primary/5 to-blue-50 dark:to-blue-500/10">
            {/* Top Curve Divider */}
            <div className="absolute -top-[1px] start-0 end-0">
                <svg viewBox="0 0 1440 80" className="w-full h-20">
                    <path d="M0,32 C240,64 480,0 720,16 C960,32 1200,96 1440,64 L1440,0 L0,0 Z" className="fill-background" />
                </svg>
            </div>

            <div className="max-w-6xl mx-auto px-4 grid grid-cols-2 sm:grid-cols-4 gap-6 text-center">
                {categories.map((cat, index) => (
                    <div key={index} className="flex flex-col items-center text-primary hover:text-primary cursor-pointer transition-colors">
                        <div className="mb-2">{cat.icon}</div>
                        <p className="font-semibold">{t(`eventCategories.${cat.key}`, cat.label)}</p>
                    </div>
                ))}
            </div>

            <div className="container my-8 mx-auto">
                <div className={`w-full max-w-7xl mx-auto flex flex-wrap justify-center gap-2 sm:gap-4`}>
                    <div className="flex items-center bg-card/90 backdrop-blur-sm px-4 py-2 rounded-full border border-primary/15 shadow-sm">
                        <Music className="w-5 h-5 text-primary me-2" />
                        <span>{t('eventCategories.musicEvents', 'Music Events')}</span>
                    </div>
                    <div className="flex items-center bg-card/90 backdrop-blur-sm px-4 py-2 rounded-full border border-primary/15 shadow-sm">
                        <Mic2 className="w-5 h-5 text-primary me-2" />
                        <span>{t('eventCategories.conferences', 'Conferences')}</span>
                    </div>
                    <div className="flex items-center bg-card/90 backdrop-blur-sm px-4 py-2 rounded-full border border-pink-100 dark:border-pink-500/30 shadow-sm">
                        <CalendarDays className="w-5 h-5 text-pink-600 dark:text-pink-400 me-2" />
                        <span>{t('eventCategories.workshops', 'Workshops')}</span>
                    </div>
                    <div className="flex items-center bg-card/90 backdrop-blur-sm px-4 py-2 rounded-full border border-primary/15 shadow-sm">
                        <PartyPopper className="w-5 h-5 text-primary me-2" />
                        <span>{t('eventCategories.annualCelebration', 'Annual Celebration')}</span>
                    </div>
                    <div className="flex items-center bg-card/90 backdrop-blur-sm px-4 py-2 rounded-full border border-blue-100 dark:border-blue-500/30 shadow-sm">
                        <Gamepad className="w-5 h-5 text-blue-600 dark:text-blue-400 me-2" />
                        <span>{t('eventCategories.games', 'Games')}</span>
                    </div>
                </div>
            </div>

            {/* Bottom Curve Divider */}
            <div className="absolute -bottom-[1px] start-0 end-0">
                <svg viewBox="0 0 1440 80" className="w-full h-20 rotate-180">
                    <path d="M0,32 C240,64 480,0 720,16 C960,32 1200,96 1440,64 L1440,0 L0,0 Z" className="fill-background" />
                </svg>
            </div>
        </section>
    );
}