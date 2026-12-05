import { useSearchParams } from "react-router-dom";
import type { TabItem } from "./Tabs";

/* The open tab kept in the URL (?tab=), so a refresh or shared link keeps it */
export function useTabParam(tabs: TabItem[], param = "tab"): [string, (id: string) => void] {
  const [params, setParams] = useSearchParams();
  const visible = tabs.filter(t => !t.hidden);
  const raw = params.get(param);
  const value = visible.some(t => t.id === raw) ? raw! : (visible[0]?.id ?? "");
  const set = (id: string) =>
    setParams(
      prev => {
        const next = new URLSearchParams(prev);
        if (id === visible[0]?.id) next.delete(param);
        else next.set(param, id);
        return next;
      },
      { replace: true }
    );
  return [value, set];
}
