'use client';

import { useI18n } from '@/context/I18nContext';﻿// components/ReviewsSection.tsx 
const reviews = [{ name: "Sara Ahmed", university: "NSU", review: "One of the best organized tech events I’ve attended! Loved the speakers and the energy." }, { name: "Tariq Hasan", university: "IUB", review: "Great chance to meet fellow developers and showcase our hackathon project." }, { name: "Rima Chowdhury", university: "BRAC", review: "A colorful event full of talent and culture. Waiting for the next one!" }];

export default function ReviewsSection() {
  const { t } = useI18n();
    return (

        <section className="relative bg-background py-16">
            <div className="absolute inset-x-0 -top-[1px]">
                <svg viewBox="0 0 1440 80" className="w-full h-20">
                    <path d="M0,32 C240,64 480,0 720,16 C960,32 1200,96 1440,64 L1440,0 L0,0 Z" className="fill-background" />
                </svg>
            </div>
            <div className="max-w-6xl mx-auto px-4 text-center">
                <h2 className="text-3xl md:text-4xl font-extrabold tracking-tight text-foreground mb-10">{t('reviews.whatStudentsSay', 'What Students Say')}</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
                    {reviews.map((r, idx) => (
                        <div key={idx} className="bg-gradient-to-br from-primary/5 to-primary/5 p-6 rounded-2xl shadow-sm border border-primary/15">
                            <p className="text-foreground italic mb-4">“{r.review}”</p>
                            <h4 className="text-primary font-bold">{r.name}</h4>
                            <span className="text-sm text-muted-foreground">{r.university}</span>
                        </div>
                    ))}
                </div>
            </div>
        </section>
    );
}