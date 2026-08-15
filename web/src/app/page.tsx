"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Navbar, Hero } from "@/components/landing/hero";
import { GovHeader, ImpactSection, ServicesSection } from "@/components/landing/gov";
import { TrustBadges } from "@/components/landing/visualization";
import {
  FeaturesSection,
  HowItWorksSection,
  FreeForAllSection,
  CtaSection,
  Footer,
} from "@/components/landing/sections";
import { useAuth } from "@/lib/auth-context";

export default function LandingPage() {
  const { session } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (session) router.replace("/dashboard");
  }, [session, router]);

  return (
    <div className="min-h-screen bg-background">
      <GovHeader />
      <Navbar />
      <main id="main">
        <Hero />
        <ImpactSection />
        <ServicesSection />
        <TrustBadges />
        <FeaturesSection />
        <HowItWorksSection />
        <FreeForAllSection />
        <CtaSection />
      </main>
      <Footer />
    </div>
  );
}
