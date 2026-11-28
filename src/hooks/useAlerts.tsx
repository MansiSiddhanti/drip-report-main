import { useCallback, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";
import { queryKeys } from "./useIrrigationData";

export interface Alert {
  id: string;
  alert_type: "warning" | "info" | "critical";
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export const useAlerts = () => {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const key = queryKeys.alerts(user?.id);

  const query = useQuery({
    queryKey: key,
    enabled: !!user,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("alerts")
        .select("*")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false })
        .limit(30);
      if (error) throw error;
      return (data ?? []) as Alert[];
    },
  });

  const alerts = useMemo(() => query.data ?? [], [query.data]);
  const unreadCount = useMemo(() => alerts.filter((a) => !a.is_read).length, [alerts]);

  const markAsRead = useCallback(
    async (alertIds: string | string[]) => {
      if (!user) return;
      const ids = Array.isArray(alertIds) ? alertIds : [alertIds];
      if (ids.length === 0) return;
      const { error } = await supabase.from("alerts").update({ is_read: true }).in("id", ids);
      if (error) {
        console.error("Error marking alert as read:", error);
        return;
      }
      queryClient.setQueryData<Alert[]>(queryKeys.alerts(user.id), (prev = []) =>
        prev.map((a) => (ids.includes(a.id) ? { ...a, is_read: true } : a)),
      );
    },
    [user, queryClient],
  );

  const markAllAsRead = useCallback(
    () => markAsRead(alerts.filter((a) => !a.is_read).map((a) => a.id)),
    [alerts, markAsRead],
  );

  const createAlert = useCallback(
    async (alertType: Alert["alert_type"], title: string, message: string) => {
      if (!user) return;
      const { data, error } = await supabase
        .from("alerts")
        .insert({ user_id: user.id, alert_type: alertType, title, message })
        .select()
        .single();
      if (error) {
        console.error("Error creating alert:", error);
        return;
      }
      queryClient.setQueryData<Alert[]>(queryKeys.alerts(user.id), (prev = []) =>
        prev.some((a) => a.id === data.id) ? prev : [data as Alert, ...prev].slice(0, 30),
      );
    },
    [user, queryClient],
  );

  return { alerts, unreadCount, loading: query.isLoading, markAsRead, markAllAsRead, createAlert };
};
