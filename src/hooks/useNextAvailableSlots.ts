import { getNextAvailableSlots } from "@/src/api/appointments/availability";
import { useEffect, useState } from "react";

export function useNextAvailableSlots(doctorIds: string[]) {
  const [slots, setSlots] = useState<Record<string, string>>({});
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  // a stable key, so a new array with the same ids doesn't refetch
  const key = doctorIds.join(",");

  useEffect(() => {
    const ids = key ? key.split(",") : [];
    if (ids.length === 0) {
      setSlots({});
      setError(null);
      setLoading(false);
      return;
    }

    let active = true;
    setSlots({});
    setError(null);
    setLoading(true);

    getNextAvailableSlots(ids)
      .then((result) => {
        if (active) setSlots(result);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : "Failed to load availability");
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [key]);

  return { slots, error, loading };
}