import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useModal } from '../components/ModalContext';
import { FrontendNavbar } from '../components/FrontendNavbar';
import HeroSection from './sections/HeroSection';
import FeaturesSection from './sections/FeaturesSection';
import PricingSection from './sections/PricingSection';
import FAQSection from './sections/FAQSection';

export default function LandingPage() {
  const navigate = useNavigate();
  const { openModal } = useModal();

  return (
    <div className="min-h-screen bg-white text-slate-900 font-sans antialiased selection:bg-[#008477]/15 selection:text-[#008477]">
      <FrontendNavbar />
      <HeroSection openModal={openModal} />
      <FeaturesSection navigate={navigate} />
      <PricingSection openModal={openModal} />
      <FAQSection navigate={navigate} openModal={openModal} />
    </div>
  );
}
