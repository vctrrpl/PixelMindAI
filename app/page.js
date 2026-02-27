import { CTASection } from '@/components/cta-section';
import { FeaturesSection } from '@/components/features-section';
import { FloatingShapes } from '@/components/floating-shapes';
import { HeroSection } from '@/components/hero-section';
import { PricingSection } from '@/components/pricing-section';

import { StatsSection } from '@/components/stats-section';

export default function Home() {
  return (
    <div>
      <FloatingShapes />
      <HeroSection />
      <StatsSection />
      <FeaturesSection />
      <PricingSection />
      <CTASection />
    </div>
  );
}
