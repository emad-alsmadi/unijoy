"use client";
import Image from "next/image";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";

import dynamic from "next/dynamic";
const SearchFilter = dynamic(() => import("@/components/ui/SearchFilter"), {
  loading: () => <div className="w-full h-14" />,
});
const Slider = dynamic(() => import("../home/Slider"), {
  ssr: false,
  loading: () => <div className="h-[400px]" />,
});
import { Stars, MoveRight, Ticket, GraduationCap, Users, Calendar, Sparkles } from "lucide-react";
import ImgSrc from "@/public/bg-home.png";
import { useAuth } from "@/context/AuthContext";
import { useI18n } from "@/context/I18nContext";

export const HeroSection =()=> {
    const { userRole } = useAuth();
    const { t } = useI18n();
    return (
        <section className="relative h-auto min-h-screen md:h-[80vh] overflow-hidden">
            {/* Animated Background Elements */}
            <div className="absolute inset-0">
                <motion.div
                    animate={{
                        rotate: [0, 360],
                        scale: [1, 1.2, 1],
                    }}
                    transition={{
                        duration: 20,
                        repeat: Infinity,
                        ease: "linear",
                    }}
                    className="absolute -start-[10%] -top-[10%] w-[40%] h-[40%] rounded-full bg-gradient-to-r from-purple-600/30 to-blue-600/30 blur-xl"
                />

                <motion.div
                    animate={{
                        rotate: [360, 0],
                        scale: [1, 1.3, 1],
                    }}
                    transition={{
                        duration: 25,
                        repeat: Infinity,
                        ease: "linear",
                    }}
                    className="absolute -end-[15%] -bottom-[15%] w-[50%] h-[50%] rounded-full bg-gradient-to-r from-purple-600/30 to-pink-600/30 blur-xl"
                />

            </div>

            {/* Background Image with Gradient Overlay */}
            <div className="absolute inset-0 z-0">
                <Image
                    src={ImgSrc}
                    alt={t('hero.alt', 'Concert Background')}
                    fill
                    className="object-cover"
                    priority
                />

                <div className="absolute inset-0 bg-gradient-to-br from-purple-900/70 via-indigo-900/50 to-blue-900/40" />
                {/* Subtle animated blobs */}
                <motion.div
                    initial={{ opacity: 0.3, scale: 0.9 }}
                    animate={{ opacity: 0.5, scale: 1 }}
                    transition={{ duration: 6, repeat: Infinity, repeatType: "mirror" }}
                    className="absolute start-1/3 top-10 w-64 h-64 rounded-full bg-primary/20 blur-3xl"
                />
                <motion.div
                    initial={{ opacity: 0.2, scale: 1 }}
                    animate={{ opacity: 0.4, scale: 1.1 }}
                    transition={{ duration: 8, repeat: Infinity, repeatType: "mirror" }}
                    className="absolute end-10 bottom-10 w-72 h-72 rounded-full bg-primary/20 blur-3xl"
                />
            </div>

            {/* Main Content Container */}
            <div className="relative z-10 container mx-auto px-4 h-full flex flex-col md:flex-row items-center pt-24 md:pt-0 pb-32 md:pb-0">
                {/* Text Content - Left Side */}
                <AnimatePresence>
                    <motion.div
                        initial={{ opacity: 0, x: -50 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ duration: 0.8 }}
                        className="w-full md:w-1/2 lg:w-2/3 xl:w-1/2 py-12 md:py-24"
                    >
                        <div className="space-y-4 md:space-y-6">
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ delay: 0.3 }}
                                className="flex items-center gap-2 text-blue-200"
                            >
                                <Stars className="h-5 w-5 md:h-6 md:w-6" />
                                <span className="text-xs md:text-sm font-semibold tracking-wide">
                                    {t('hero.premium', 'PREMIUM EVENT EXPERIENCE')}
                                </span>
                            </motion.div>

                            <motion.h1
                                initial={{ y: 20, opacity: 0 }}
                                animate={{ y: 0, opacity: 1 }}
                                transition={{ delay: 0.5 }}

                                className="text-3xl sm:text-5xl md:text-6xl lg:text-7xl font-extrabold text-white leading-[1.1] tracking-tight"
                            >
                                {t('hero.title', 'Create Unforgettable')}
                                <span className="bg-gradient-to-r from-purple-300 via-indigo-300 to-blue-300 bg-clip-text text-transparent">
                                    {" "}{t('hero.universityEvents', 'University Events')}
                                </span>
                            </motion.h1>

                            <motion.p
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ delay: 0.7 }}

                                className="text-base sm:text-lg md:text-xl text-indigo-100/90 max-w-2xl"
                            >
                                {t('hero.description', 'Discover, host, and celebrate campus life. From concerts and hackathons to cultural nights — UniJoy brings your university together.')}
                            </motion.p>

                            {/* CTA Buttons */}
                            <motion.div
                                initial={{ opacity: 0 }}
                                animate={{ opacity: 1 }}
                                transition={{ delay: 0.9 }}
                                className="flex flex-col sm:flex-row gap-3 sm:gap-4 my-6 md:mt-8"
                            >
                                <Link
                                    href="/events"

                                    className="flex items-center justify-center px-2 py-3 sm:px-8 sm:py-4 bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-700 hover:to-indigo-600 rounded-full text-white transition-all duration-300 group text-sm sm:text-base shadow-lg shadow-purple-900/20"
                                >
                                    <Ticket className="h-4 w-4 sm:h-5 sm:w-5 me-2" />
                                    {t('hero.explore', 'Explore Events')}
                                    <MoveRight className="rtl:-scale-x-100 h-4 w-4 sm:h-5 sm:w-5 ms-2 group-hover:translate-x-1 rtl:group-hover:-translate-x-1 transition-transform" />
                                </Link>
                                {userRole === "host" ?
                                    <Link
                                        href="/host/events/create"

                                        className="flex items-center justify-center px-2 py-3 sm:px-8 sm:py-4 bg-white/10 hover:bg-white/15 border border-white/30 rounded-full text-white backdrop-blur-md transition-all duration-300 group text-sm sm:text-base"
                                    >                                        
                                        {t('hero.create', 'Create Event')}
                                    </Link> :<></>}
                            </motion.div>
                        </div>
                    </motion.div>
                </AnimatePresence>

                {/* Slider - Right Side (Hidden on mobile) */}
                <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ delay: 1.5 }}
                    className="hidden md:block absolute end-0 -bottom-20 w-full md:w-1/2 lg:w-1/3 xl:w-1/2 border-transparent h-1/2 md:h-full z-0"
                >
                    <Slider />
                </motion.div>
            </div>

            {/* Search Filter - Positioned differently on mobile vs desktop */}
            <motion.div
                initial={{ opacity: 0, y: 50 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 1.2 }}
                className="absolute -bottom-5 lg:bottom-0 my-10  start-0 end-0 z-20 px-4"
            >
                <div className="container mx-auto">
                    <SearchFilter className="w-full max-w-4xl mx-auto bg-card/90 backdrop-blur-sm shadow-xl rounded-full" />
                </div>
            </motion.div>


            {/* Curved Bottom Divider */}
            <div className="absolute bottom-0 start-0 end-0 z-[5] pointer-events-none">
                <svg viewBox="0 0 1440 150" xmlns="http://www.w3.org/2000/svg" className="w-full h-[120px] md:h-[150px]">
                    <path d="M0,96 C240,144 480,0 720,24 C960,48 1200,168 1440,120 L1440,180 L0,180 Z" fill="url(#grad)" opacity="0.9" />
                    <defs>
                        <linearGradient id="grad" x1="0" x2="1" y1="0" y2="1">
                            <stop offset="0%" stopColor="#6d28d9" />
                            <stop offset="50%" stopColor="#4f46e5" />
                            <stop offset="100%" stopColor="#2563eb" />
                        </linearGradient>
                    </defs>
                </svg>
            </div>
        </section>
    );
}