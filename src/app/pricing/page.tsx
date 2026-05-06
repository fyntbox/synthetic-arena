"use client";

import React, { useState } from 'react';
import { Header } from '../components/ui/Header';
import { Check, Zap, Sparkles, Building2 } from 'lucide-react';
import { useSubscription } from '../hooks/useSubscription';
import { useRouter } from 'next/navigation';

const PLANS = [
  {
    id: 'free',
    name: 'Free',
    agents: 10,
    price: '$0',
    description: 'Perfect for product discovery and exploring the platform.',
    features: ['Basic simulation', 'Up to 10 agents', 'Standard insights', 'Community support'],
    locked: ['Exports', 'Advanced design prompts', 'Priority generation'],
    icon: <Sparkles className="w-5 h-5" />
  },
  {
    id: 'starter',
    name: 'Starter',
    agents: 15,
    price: '$29',
    period: '/mo',
    description: 'Better insights and clustering for small projects.',
    features: ['Improved insights', 'Up to 15 agents', 'Better clustering', 'User flow + IA access', 'Advanced prompts'],
    locked: ['Exports', 'Priority generation'],
    icon: <Zap className="w-5 h-5 text-amber-500" />
  },
  {
    id: 'pro',
    name: 'Pro',
    agents: 25,
    price: '$99',
    period: '/mo',
    description: 'Full pipeline access for professional researchers.',
    features: ['Full pipeline access', 'Up to 25 agents', 'Design prompts', 'Export support', 'Better generation quality'],
    locked: ['Priority generation'],
    icon: <Building2 className="w-5 h-5 text-indigo-500" />,
    popular: true
  },
  {
    id: 'advanced',
    name: 'Advanced',
    agents: 50,
    price: '$249',
    period: '/mo',
    description: 'Maximum simulation depth for enterprise teams.',
    features: ['Maximum simulation depth', 'Up to 50 agents', 'Full access', 'Priority generation', 'Future collaboration support'],
    locked: [],
    icon: <Zap className="w-5 h-5 text-rose-500" />
  }
];

export default function PricingPage() {
  const { subscription, loading } = useSubscription();
  const router = useRouter();
  const [upgrading, setUpgrading] = useState<string | null>(null);

  const handleUpgrade = async (planId: string) => {
    setUpgrading(planId);
    try {
      const res = await fetch('/api/subscription/upgrade', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan: planId })
      });
      
      if (res.ok) {
        // Force reload to update state
        window.location.href = '/';
      } else {
        if (res.status === 401) {
          router.push('/');
        } else {
          console.error("Failed to upgrade");
        }
      }
    } catch (err) {
      console.error(err);
    } finally {
      setUpgrading(null);
    }
  };

  const currentPlanId = subscription?.plan || 'free';

  return (
    <main className="min-h-screen bg-mesh pt-24 pb-20 px-6 font-sans">
      <Header />
      
      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <h1 className="text-4xl font-bold text-(--color-text) mb-4">Pricing built for depth</h1>
          <p className="text-lg text-(--color-text-secondary) max-w-2xl mx-auto">
            Pricing is based on Simulation Depth. More agents mean more behavioral diversity, deeper insights, and better simulation quality.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {PLANS.map((plan) => {
            const isCurrent = currentPlanId === plan.id;
            
            return (
              <div 
                key={plan.id} 
                className={`relative flex flex-col bg-(--color-card-bg) border rounded-2xl p-6 transition-transform hover:-translate-y-1 ${
                  plan.popular 
                    ? 'border-indigo-500/50 shadow-xl shadow-indigo-500/10' 
                    : 'border-(--color-border)'
                }`}
              >
                {plan.popular && (
                  <div className="absolute -top-3 inset-x-0 flex justify-center">
                    <span className="bg-indigo-500 text-white text-xs font-bold px-3 py-1 rounded-full">
                      Most Popular
                    </span>
                  </div>
                )}
                
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 rounded-lg bg-(--color-surface) border border-(--color-border) flex items-center justify-center">
                    {plan.icon}
                  </div>
                  <h3 className="text-xl font-bold text-(--color-text)">{plan.name}</h3>
                </div>
                
                <div className="mb-4">
                  <span className="text-3xl font-bold text-(--color-text)">{plan.price}</span>
                  {plan.period && <span className="text-(--color-text-muted)">{plan.period}</span>}
                </div>
                
                <p className="text-sm text-(--color-text-secondary) mb-6 min-h-[40px]">
                  {plan.description}
                </p>
                
                <button
                  disabled={isCurrent || upgrading === plan.id || loading}
                  onClick={() => handleUpgrade(plan.id)}
                  className={`w-full py-3 rounded-lg font-semibold mb-8 transition-colors ${
                    isCurrent 
                      ? 'bg-(--color-surface) text-(--color-text-muted) border border-(--color-border) cursor-not-allowed'
                      : plan.popular
                        ? 'bg-indigo-500 text-white hover:bg-indigo-600'
                        : 'bg-(--color-primary) text-(--color-bg) hover:opacity-90'
                  }`}
                >
                  {loading ? '...' : isCurrent ? 'Current Plan' : upgrading === plan.id ? 'Upgrading...' : plan.price === '$0' ? 'Free' : 'Upgrade Now'}
                </button>
                
                <div className="flex flex-col gap-3 flex-1">
                  <div className="text-sm font-semibold mb-2 text-(--color-text)">Includes:</div>
                  {plan.features.map((feature, i) => (
                    <div key={i} className="flex items-start gap-3">
                      <Check className="w-4 h-4 text-green-500 shrink-0 mt-0.5" />
                      <span className="text-sm text-(--color-text-secondary)">{feature}</span>
                    </div>
                  ))}
                  
                  {plan.locked.length > 0 && (
                    <>
                      <div className="text-sm font-semibold mt-4 mb-2 text-(--color-text-muted)">Not included:</div>
                      {plan.locked.map((feature, i) => (
                        <div key={i} className="flex items-start gap-3 opacity-50">
                          <div className="w-4 h-4 flex items-center justify-center shrink-0 mt-0.5">
                            <span className="block w-1.5 h-1.5 rounded-full bg-(--color-text-muted)"></span>
                          </div>
                          <span className="text-sm text-(--color-text-muted)">{feature}</span>
                        </div>
                      ))}
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </main>
  );
}
