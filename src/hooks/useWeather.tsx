import { useQuery } from "@tanstack/react-query";
import { getWeather } from "@/lib/api";
import { normaliseLocation } from "@/lib/farm";
import { useProfile } from "./useProfile";

/** Live weather for the farm location in the user's profile (cached 5 min). */
export const useWeather = () => {
  const { profile, loading: profileLoading } = useProfile();
  const city = normaliseLocation(profile?.location);
  const query = useQuery({
    queryKey: ["weather", city],
    queryFn: ({ signal }) => getWeather(city, signal),
    enabled: !profileLoading,
    staleTime: 5 * 60_000,
    refetchInterval: 10 * 60_000,
    retry: 1,
  });
  return { ...query, city, isLoading: query.isLoading || profileLoading };
};
