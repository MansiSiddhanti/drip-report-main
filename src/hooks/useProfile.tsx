import { useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "./useAuth";
import { useToast } from "./use-toast";
import { queryKeys } from "./useIrrigationData";

export interface Profile {
  id: string;
  user_id: string;
  full_name: string | null;
  email: string | null;
  location: string | null;
  created_at: string;
  updated_at: string;
}

export const useProfile = () => {
  const { user } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: queryKeys.profile(user?.id),
    enabled: !!user,
    staleTime: 10 * 60_000,
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("*").eq("user_id", user!.id).maybeSingle();
      if (error) throw error;
      return (data ?? null) as Profile | null;
    },
  });

  const updateProfile = useCallback(
    async (updates: Partial<Pick<Profile, "full_name" | "email" | "location">>) => {
      if (!user) return false;
      try {
        const { data, error } = await supabase
          .from("profiles")
          .upsert({ user_id: user.id, ...updates }, { onConflict: "user_id" })
          .select()
          .single();
        if (error) throw error;
        queryClient.setQueryData(queryKeys.profile(user.id), data as Profile);
        toast({ title: "Profile updated", description: "Your profile has been saved." });
        return true;
      } catch (error) {
        console.error("Error updating profile:", error);
        toast({ title: "Could not update profile", description: "Please try again.", variant: "destructive" });
        return false;
      }
    },
    [user, queryClient, toast],
  );

  return { profile: query.data ?? null, loading: query.isLoading, updateProfile };
};
