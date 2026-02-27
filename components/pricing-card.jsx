'use client';

import { motion } from 'framer-motion';
import { Check } from 'lucide-react';
import { useAuth, useClerk } from '@clerk/nextjs';
import { useMutation } from 'convex/react';
import { api } from '@/convex/_generated/api';
import { useIntersectionObserver } from '@/hooks/use-intersection-observer';

export function PricingCard({
  plan,
  price,
  period,
  features,
  featured = false,
  planId,
  buttonText,
  delay = 0,
  isCurrentPlan,
  isLoading = false,
}) {
  const { userId } = useAuth();
  const { openSignUp } = useClerk();
  const { ref, isInView } = useIntersectionObserver({ threshold: 0.2 });
  const storeUser = useMutation(api.users.store);

  const handlePopup = async () => {
    if (isCurrentPlan) return;
    if (!userId) {
      return openSignUp();
    }

    try {
      if (window.Clerk && window.Clerk.__internal_openCheckout) {
        await window.Clerk.__internal_openCheckout({
          planId: planId,
          planPeriod: 'month',
          subscriberType: 'user',
        });

        // After successful checkout, update Convex database with 'pro' plan
        if (planId) {
          await storeUser({ plan: 'pro' });
          console.log('Updated Convex database with pro plan');
        }
      }
    } catch (error) {
      console.error('Checkout error:', error);
    }
  };

  return (
    <motion.div
      ref={ref}
      className={`relative p-6 sm:p-8 rounded-3xl backdrop-blur-lg border transition-all duration-300 ${
        featured
          ? 'bg-linear-to-b from-cyan-500/10 to-blue-500/5 border-cyan-500/30 md:scale-105'
          : 'bg-white/5 border-white/10 hover:border-white/20'
      }`}
      initial={{ opacity: 0, y: 30 }}
      animate={isInView ? { opacity: 1, y: 0 } : { opacity: 0, y: 30 }}
      transition={{ duration: 0.5, delay }}
      whileHover={{ y: featured ? 0 : -5 }}
      data-cursor-hover
    >
      {featured && (
        <div className="absolute -top-4 left-1/2 -translate-x-1/2 px-4 py-1 text-xs font-medium text-primary-foreground bg-linear-to-r from-cyan-500 to-blue-500 rounded-full">
          Most Popular
        </div>
      )}

      <div className="text-center mb-6">
        <h3 className="text-lg font-semibold text-foreground mb-2">{plan}</h3>
        <div className="flex items-baseline justify-center gap-1">
          <span className="text-4xl font-bold text-foreground">{price}</span>
          <span className="text-muted-foreground">/{period}</span>
        </div>
      </div>

      <ul className="space-y-3 mb-8">
        {features.map((feature) => (
          <li
            key={feature}
            className="flex items-start gap-3 text-sm text-muted-foreground"
          >
            <Check className="w-5 h-5 text-cyan-400 shrink-0 mt-0.5" />
            <span>{feature}</span>
          </li>
        ))}
      </ul>

      <button
        onClick={handlePopup}
        disabled={isCurrentPlan || isLoading}
        className={`w-full py-3 rounded-full font-medium transition-all cursor-pointer ${
          isLoading
            ? 'bg-white/5 text-muted-foreground cursor-wait border border-white/5 animate-pulse'
            : isCurrentPlan
              ? 'bg-white/5 text-muted-foreground cursor-not-allowed border border-white/5'
              : featured
                ? 'bg-linear-to-r from-cyan-500 to-blue-500 text-white hover:opacity-90'
                : 'bg-white/10 text-foreground hover:bg-white/20 border border-white/10'
        }`}
        data-cursor-hover
      >
        {isLoading ? 'Loading...' : isCurrentPlan ? 'Current Plan' : buttonText}
      </button>
    </motion.div>
  );
}
