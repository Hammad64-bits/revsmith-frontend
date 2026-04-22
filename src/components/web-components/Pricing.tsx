'use client'
import React, { useState } from 'react';
import { Check, ArrowRight, Sparkles, Zap, Users } from 'lucide-react';
import { useRouter } from 'next/navigation';

interface PricingTier {
  name: string;
  price: number | string;
  yearlyPrice: number | string;
  descriptionMonthly: string;
  descriptionYearly: string;
  features: string[];
  popular?: boolean;
  cta: string;
  dark?: boolean;
}

const pricingTiers: PricingTier[] = [
  {
    name: 'Free Forever',
    price: 'Free',
    yearlyPrice: 0,
    descriptionMonthly: 'Get started for free',
    descriptionYearly: 'Get started for free',
    features: [
      '1 AI agent',
      '200 AI messages/month',
      '1 AI Action',
      'Train on 20 Links',
      'Train on 2MB of Data',
      'Deploy on 2 channels',
      '1 User'
    ],
    cta: 'Try Now'
  },
  {
    name: 'Starter',
    price: 30,
    yearlyPrice: 288,
    descriptionMonthly: '/month',
    descriptionYearly: '/year',
    features: [
      '1 AI agent',
      '2,000 AI messages/month',
      '5 AI Actions',
      'Train on 20 Links',
      'Train on 10MB of Data',
      'Deploy on 5 channels',
      '3 Users'
    ],
    
    cta: 'Subscribe'
  },
  {
    name: 'Scale',
    price: 100,
    yearlyPrice: 960,
    descriptionMonthly: '/month',
    descriptionYearly: '/year',
    features: [
      '2 AI agents',
      '8,000 AI messages/month',
      '5 AI Actions',
      'Train on 100 Links',
      'Train on 20MB of Data',
      'Deploy on 5 channels',
      '5 Users',
      'Sentiment and Contact reason Analysis'
    ],
    popular: true,
    cta: 'Subscribe'
  },
  {
    name: 'Premium',
    price: 300,
    yearlyPrice: 2880,
    descriptionMonthly: '/month',
    descriptionYearly: '/year',
    features: [
      '5 AI agents',
      '30,000 AI messages/month',
      '10 AI Actions',
      'Train on 500 Links',
      'Train on 40MB of Data',
      'Deploy on 5 channels',
      '10 Users',
      'Sentiment and Contact reason Analysis'
    ],
    cta: 'Subscribe'
  },
  {
    name: 'Enterprise',
    price: 'Custom',
    yearlyPrice: 'Custom',
    descriptionMonthly: 'Get started with Enterprise',
    descriptionYearly: 'Get started with Enterprise',
    features: [
      '5+ AI agents',
      'Unlimited AI messages/month',
      'Unlimited AI Actions',
      'Train on unlimited Links',
      'Custom Integration Requests',
      'Dedicated Account Manager',
      'Priority Support',
    ],
    cta: 'Talk to us',
    dark: true
  }
];

function Pricing() {
  const router = useRouter();
  const [isYearly, setIsYearly] = useState(false);

  return (
    <section className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-50" id='pricing'>
      {/* Header */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center mb-16">
          <div className="inline-flex items-center px-4 py-2 rounded-full bg-gradient-to-r from-orange-100 to-purple-100 text-orange-600 text-sm font-medium mb-6">
            <Sparkles className="w-4 h-4 mr-2" />
            Simple, transparent pricing
          </div>
         
          <h1 className="text-2xl md:text-3xl lg:text-5xl font-bold text-gray-900 mb-6 tracking-tight">
            Pricing
          </h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto leading-relaxed">
          Build your first AI customer support agent for free.
          </p>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto mb-12 leading-relaxed">
          Scale to unlimited conversations, channels, and enterprise features as you grow.
          </p>
         
          {/* Enhanced Billing Toggle */}
          <div className="inline-flex gap-2 items-center bg-white rounded-2xl p-1.5 shadow-lg border border-gray-100 backdrop-blur-sm">
            <button
              onClick={() => setIsYearly(false)}
              className={`px-8 py-3 rounded-xl text-sm font-semibold transition-all duration-300 relative overflow-hidden ${
                !isYearly
                  ? 'bg-gray-900 text-white shadow-lg transform scale-105'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              <span className="relative z-10">Monthly</span>
              {!isYearly && (
                <div className="absolute inset-0 bg-gradient-to-r from-gray-800 to-gray-900"></div>
              )}
            </button>
            <button
              onClick={() => setIsYearly(true)}
              className={`px-8 py-3 overflow-visible rounded-xl text-sm font-semibold transition-all duration-300 relative ${
                isYearly
                  ? 'bg-gray-900 text-white shadow-lg rounded-xl transform scale-105'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
            >
              <span className="relative z-10">Annual</span>
              {!isYearly && (
                <>
                  {/* <div className="absolute inset-0 bg-gradient-to-r from-gray-800 to-gray-900 rounded-xl"></div> */}
                  <span className="absolute -top-3 -right-4 bg-gradient-to-r from-orange-500 to-red-500 text-white text-xs px-2 py-1 rounded-full shadow-lg">
                    Save 20%
                  </span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Enhanced Pricing Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-0">
          {pricingTiers.map((tier, index) => (
            <div
              key={tier.name}
              className={`relative p-4 transition-all duration-200 ${tier.popular && 'border border-orange-500'} group ${
                tier.dark
                  ? 'bg-gradient-to-br from-gray-900 to-gray-800 text-white shadow-2xl border border-gray-700'
                  : 'bg-white border border-gray-200 hover:border-gray-300 shadow-lg hover:shadow-xl'
              }`}
              style={{
                animationDelay: `${index * 100}ms`
              }}
            >
              {tier.popular && (
                <div className="absolute -top-4 left-1/2 transform -translate-x-1/2 z-10">
                  <div className="inline-flex items-center px-4 py-2 rounded-full bg-gradient-to-r from-orange-500 to-red-500 text-white text-sm font-semibold shadow-lg">
                    <Zap className="w-4 h-4 mr-1 fill-current" />
                    Popular
                  </div>
                </div>
              )}
             
              {/* Subtle background pattern for non-dark cards */}
              {!tier.dark && (
                <div className="absolute inset-0 bg-gradient-to-br from-gray-50/50 to-transparent rounded-3xl opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
              )}
             
              <div className="relative z-10">
                <div className="mb-8">
                  <h3 className={`text-lg font-semibold mb-6 ${tier.dark ? 'text-gray-300' : 'text-gray-600'}`}>
                    {tier.name}
                  </h3>
                 
                  <div className="mb-8">
                    <div className="flex items-baseline">
                      {typeof tier.price === 'number' ? (
                        <>
                          <span className={`text-4xl font-bold ${tier.dark ? 'text-white' : 'text-gray-900'}`}>
                            ${isYearly ? tier.yearlyPrice : tier.price}
                          </span>
                          <span className={`ml-2 text-sm ${tier.dark ? 'text-gray-400' : 'text-gray-500'}`}>
                            {isYearly ? tier.descriptionYearly : tier.descriptionMonthly}
                          </span>
                        </>
                      ) : (
                        <span className={`text-4xl font-bold ${tier.dark ? 'text-white' : 'text-gray-900'}`}>
                          {tier.price}
                        </span>
                      )}
                    </div>
                  </div>
                 
                  {/* Enhanced Buttons */}
                  <button onClick={() => router.push('/sign-up')} className={`w-full py-4 px-6 rounded-2xl font-semibold transition-all duration-300 relative overflow-hidden group/btn ${
                    tier.dark
                      ? 'bg-white text-gray-900 hover:bg-gray-100 shadow-lg hover:shadow-xl hover:scale-105'
                      : tier.popular
                      ? 'bg-gradient-to-r from-gray-900 to-gray-800 text-white hover:from-gray-800 hover:to-gray-700 shadow-lg hover:shadow-xl hover:scale-105'
                      : 'bg-gray-100 text-gray-900 hover:bg-gray-200 border-2 border-transparent hover:border-gray-300 hover:scale-105'
                  }`}>
                    <span className="relative z-10 flex items-center justify-center">
                      {tier.cta}
                      <ArrowRight className="w-4 h-4 ml-2 transition-transform duration-300 group-hover/btn:translate-x-1" />
                    </span>
                   
                    {/* Button shine effect */}
                    <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover/btn:translate-x-full transition-transform duration-700"></div>
                  </button>
                </div>
               
                <div>
                  <h4 className={`text-sm font-semibold mb-6 ${tier.dark ? 'text-gray-300' : 'text-gray-600'}`}>
                    {tier.name === 'Starter' ? 'Starter plan includes:' :
                     tier.name === 'Scale' ? 'Everything on Starter plus:' :
                     tier.name === 'Premium' ? 'Everything on Scale plus:' :
                     tier.name === 'Enterprise' ? 'Everything on Premium plus:' :
                     'Free Plan Includes:'}
                  </h4>
                  <ul className="space-y-4">
                    {tier.features.map((feature, featureIndex) => (
                      <li
                        key={feature}
                        className="flex items-start opacity-0 animate-fade-in"
                        style={{
                          animationDelay: `${(index * 100) + (featureIndex * 50)}ms`,
                          animationFillMode: 'forwards'
                        }}
                      >
                        <div className={`w-6 h-6 rounded-full flex items-center justify-center mr-3 mt-0.5 flex-shrink-0 transition-colors duration-300 ${
                          tier.dark
                            ? 'bg-gray-700 '
                            : 'bg-gray-100 '
                        }`}>
                          <Check className={`w-3.5 h-3.5 transition-colors duration-300 ${
                            tier.dark
                              ? 'text-gray-300 group-hover:text-white'
                              : 'text-gray-600 group-hover:text-black'
                          }`} />
                        </div>
                        <span className={`text-sm font-medium leading-relaxed ${tier.dark ? 'text-white' : 'text-black'}`}>
                          {feature}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ))}
        </div>
       
        
      </div>
    </section>
  );
}

export default Pricing;
