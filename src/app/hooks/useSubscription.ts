import { useState, useEffect } from 'react';

export interface SubscriptionData {
  plan: string;
  status: string;
  currentPeriodEnd: string;
}

export function useSubscription() {
  const [subscription, setSubscription] = useState<SubscriptionData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/subscription')
      .then(res => res.ok ? res.json() : null)
      .then(data => {
        setSubscription(data);
        setLoading(false);
      })
      .catch(() => {
        setSubscription({ plan: 'free', status: 'active', currentPeriodEnd: '' });
        setLoading(false);
      });
  }, []);

  return { subscription, loading };
}
