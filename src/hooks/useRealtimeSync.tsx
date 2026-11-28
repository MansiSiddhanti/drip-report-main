import { useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";
import { queryKeys, type IrrigationEvent, type SensorReading } from "./useIrrigationData";
import type { Alert } from "./useAlerts";

function upsertById<T extends { id: string }>(list: T[] | undefined, item: T, max = Infinity): T[] {
  const prev = list ?? [];
  const exists = prev.some((x) => x.id === item.id);
  const next = exists ? prev.map((x) => (x.id === item.id ? { ...x, ...item } : x)) : [item, ...prev];
  return next.slice(0, max);
}

/** One realtime channel per signed-in user, feeding the shared query cache. Mount once. */
export const useRealtimeSync = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!user) return;
    const uid = user.id;
    const filter = `user_id=eq.${uid}`;

    const channel = supabase
      .channel(`farm-${uid}`)
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "sensor_readings", filter }, (payload) => {
        queryClient.setQueryData<SensorReading[]>(queryKeys.readings(uid), (prev) =>
          upsertById(prev, payload.new as SensorReading, 2000).sort((a, b) =>
            b.recorded_at.localeCompare(a.recorded_at),
          ),
        );
      })
      .on("postgres_changes", { event: "*", schema: "public", table: "irrigation_events", filter }, (payload) => {
        if (payload.eventType === "DELETE") {
          queryClient.invalidateQueries({ queryKey: queryKeys.events(uid) });
          return;
        }
        queryClient.setQueryData<IrrigationEvent[]>(queryKeys.events(uid), (prev) =>
          upsertById(prev, payload.new as IrrigationEvent),
        );
      })
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "alerts", filter }, (payload) => {
        queryClient.setQueryData<Alert[]>(queryKeys.alerts(uid), (prev) => upsertById(prev, payload.new as Alert, 30));
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, queryClient]);
};
