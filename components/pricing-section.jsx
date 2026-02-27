'use client';

import { motion } from 'framer-motion';
import { useIntersectionObserver } from '@/hooks/use-intersection-observer';
import { useQuery } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { PricingCard } from './pricing-card';

const plans = [
  {
    plan: 'Starter',
    price: '$0',
    period: 'month',
    features: [
      '3 projects maximum',
      '20 exports per month',
      'Basic crop & resize',
      'Color adjustments',
      'Text tools',
    ],
    buttonText: 'Get Started Free',
  },
  {
    id: 'pro',
    plan: 'Pro',
    price: '$12',
    period: 'month',
    features: [
      'Unlimited projects',
      'Unlimited exports',
      'All editing tools',
      'AI background remover',
      'AI image extender',
      'AI retouch, upscale & more',
    ],
    featured: true,
    planId: 'cplan_38N2IWUUQ75HoYaty3p3i9sBi6Y',
    buttonText: 'Start Pro Trial',
  },
];

export function PricingSection() {
  const { ref, isInView } = useIntersectionObserver({ threshold: 0.1 });
  const user = useQuery(api.users.getCurrentUser);

  // If user is undefined, it's loading. If null, it's not logged in.
  const isLoading = user === undefined;
  const currentPlan = isLoading ? undefined : user?.plan || 'free';
  const isAuthenticated = !!user;

  return (
    <section
      id="pricing"
      className="relative pt-12 pb-24 sm:pt-16 sm:pb-32 px-6 md:px-8"
    >
      <div className="max-w-6xl mx-auto">
        <motion.div
          ref={ref}
          className="text-center mb-16"
          initial={{ opacity: 0, y: 20 }}
          animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
          transition={{ duration: 0.5 }}
        >
          <span className="inline-block px-4 py-1.5 mb-4 text-xs font-medium tracking-wider text-cyan-400 uppercase bg-cyan-400/10 rounded-full border border-cyan-400/20">
            Pricing
          </span>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-bold text-foreground mb-4 text-balance">
            Simple, Transparent Pricing
          </h2>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto text-pretty">
            Choose the plan that fits your creative needs. Upgrade or downgrade
            anytime.
          </p>
        </motion.div>

        <div className="grid md:grid-cols-2 gap-8 md:gap-10 items-start max-w-4xl mx-auto">
          {plans.map((plan, index) => (
            <PricingCard
              key={plan.plan}
              {...plan}
              delay={index * 0.1}
              isLoading={isLoading}
              isCurrentPlan={
                isAuthenticated &&
                (plan.id === currentPlan ||
                  (plan.plan === 'Starter' && currentPlan === 'free'))
              }
            />
          ))}
        </div>
      </div>
    </section>
  );
}
