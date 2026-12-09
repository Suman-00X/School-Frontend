import { useQuery } from "@tanstack/react-query";
import { api } from "@/common/api";
import { useAuth } from "@/common/auth";
import type { Schemas } from "@/common/api/contract";

/* Types generated from the API's OpenAPI document (npm run api:types) */

/* GET /transport/my-transport: one entry per child; stop.monthlyFee is what the stop is billed
   at a month (its fee slab's fee when it has one) */
export type MyTransport = Schemas["MyTransport"];

/* GET /hostel/my-hostel: one entry per child */
export type MyHostel = Schemas["MyHostel"];
export type HostelStay = MyHostel["upcoming"][number];

/* Both return every child of the caller at once: loaded once and kept while switching children */
export function useMyTransport() {
  const { can } = useAuth();
  return useQuery({
    queryKey: ["/transport/my-transport"],
    enabled: can("transport.myTransport.read"),
    staleTime: 5 * 60_000,
    queryFn: async ({ signal }) => (await api.get<MyTransport[]>("/transport/my-transport", undefined, { signal })).data
  });
}

export function useMyHostel() {
  const { can } = useAuth();
  return useQuery({
    queryKey: ["/hostel/my-hostel"],
    enabled: can("hostel.myHostel.read"),
    staleTime: 5 * 60_000,
    queryFn: async ({ signal }) => (await api.get<MyHostel[]>("/hostel/my-hostel", undefined, { signal })).data
  });
}
