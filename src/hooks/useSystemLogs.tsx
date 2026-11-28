import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { Json } from "@/integrations/supabase/types";
import { useAuth } from "./useAuth";
import { queryKeys } from "./useIrrigationData";

export interface SystemLog {
  id: string;
  decision_type: string;
  description: string;
  details: Json | null;
  created_at: string;
}

export const useSystemLogs = () => {
  const { user } = useAuth();
  const query = useQuery({
    queryKey: queryKeys.logs(user?.id),
    enabled: !!user,
    staleTime: 60_000,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("system_decision_logs")
        .select("*")
        .eq("user_id", user!.id)
        .order("created_at", { ascending: false })
        .limit(100);
      if (error) throw error;
      return (data ?? []) as SystemLog[];
    },
  });
  return { logs: query.data ?? [], loading: query.isLoading };
};
