// 'use client'
// import Navbar from "@/components/navbar";
import React from 'react';
import Header from '@/components/web-components/Header';
import Hero from '@/components/web-components/Hero';
import Features from '@/components/web-components/Features';
import HowItWorks from '@/components/web-components/HowItWorks';
import Bento from '@/components/web-components/Bento';
import Footer from '@/components/web-components/Footer';
import FinalSection from '@/components/web-components/FinalSection';
import Pricing from '@/components/web-components/Pricing';
import ConditionalChatWidget from '@/components/revsmithChatWidget';

export default async function Home() {

  return (
    <>
     <div className="min-h-screen bg-white font-inter relative">
     <Header />
     <Hero />
     <Features />
     <HowItWorks />
     <Bento/>
     <Pricing/>
     <FinalSection/>
     <Footer />
     <ConditionalChatWidget />
   </div>
    </>
  );
}
