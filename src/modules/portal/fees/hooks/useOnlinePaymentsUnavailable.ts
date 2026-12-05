import { useQuery } from "@tanstack/react-query";

export const UNAVAILABLE_KEY = ["portal", "online-payments-unavailable"];

/* No online payments: the statement or invoice says the school has no gateway (onlinePayments
   false), or a Pay already met "not set up" this session. Pay buttons hide and point to the counter. */
export function useOnlinePaymentsUnavailable(answer?: { onlinePayments?: boolean } | null) {
  const q = useQuery({
    queryKey: UNAVAILABLE_KEY,
    queryFn: () => false,
    initialData: false,
    staleTime: Infinity,
    gcTime: Infinity
  });
  return q.data || answer?.onlinePayments === false;
}
