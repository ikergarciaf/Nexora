import { useEffect, useState } from 'react';

type Availability = { trial: boolean; proposals: boolean };

export function useCommercialAvailability(): Availability | null {
  const [availability, setAvailability] = useState<Availability | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/public/commercial-availability', { signal: controller.signal })
      .then(response => {
        if (!response.ok) throw new Error('Disponibilidad no disponible');
        return response.json();
      })
      .then(data => {
        if (!controller.signal.aborted) {
          setAvailability({ trial: data.trial === true, proposals: data.proposals === true });
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) setAvailability({ trial: false, proposals: false });
      });
    return () => controller.abort();
  }, []);

  return availability;
}
