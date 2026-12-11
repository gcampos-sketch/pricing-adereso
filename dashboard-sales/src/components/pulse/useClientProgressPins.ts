import { useState } from 'react';
import { useAccountEmail } from '@/components/AuthGate';

type Pin = `project:${string}` | `company:${string}`;

export function useClientProgressPins() {
  const account = useAccountEmail();
  const key = account ? 'client-progress-pins/v1:' + account.toLowerCase() : null;
  const [pins, setPins] = useState<Pin[]>(() => {
    try {
      const saved: unknown = key ? JSON.parse(localStorage.getItem(key) ?? '[]') : [];
      return Array.isArray(saved) ? [...new Set(saved.filter((value): value is Pin =>
        typeof value === 'string' && /^(project|company):\d+$/.test(value)))] : [];
    } catch { return []; }
  });

  function toggle(pin: Pin) {
    const next = pins.includes(pin) ? pins.filter(item => item !== pin) : [...pins, pin];
    setPins(next);
    try { if (key) localStorage.setItem(key, JSON.stringify(next)); } catch { /* Pins remain available for this session. */ }
  }

  return { pinned: (pin: Pin) => pins.includes(pin), toggle };
}
