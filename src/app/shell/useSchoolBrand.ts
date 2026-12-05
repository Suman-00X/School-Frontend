import { useQuery } from "@tanstack/react-query";
import { api } from "@/common/api";
import { useAuth } from "@/common/auth";

/* The school's name, code and logo for the rail and the browser tab */
export function useSchoolBrand() {
  const { can, session } = useAuth();
  /* Settings are readable by staff roles only; everyone else gets the name from sign-in */
  const settings = useQuery({
    queryKey: ["/administration/settings"],
    enabled: can("administration.settings.read"),
    staleTime: 30 * 60_000,
    queryFn: async () => (await api.get<{ name: string; logoUrl: string | null }>("/administration/settings")).data
  });
  return {
    name: settings.data?.name ?? session?.school.name ?? "",
    code: session?.school.code ?? "",
    logoUrl: settings.data?.logoUrl ?? null
  };
}
