import { useAuth } from "@/common/auth";

/* The school's currency for money fields, from the profile's formats (every role has them);
   INR until the profile arrives */
export function useSchoolCurrency() {
  const { me } = useAuth();
  return me?.formats?.currency ?? "INR";
}
