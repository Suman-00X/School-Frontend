import { useToast } from "@/common/ui";
import { downloadUrl, type StoredFile } from "../api/documents";

/* Open the signed link in a new tab. The tab opens before the request so pop-up blockers let it
   through; the link expires after 5 minutes, so it is fetched on every click. */
export function useDownload() {
  const toast = useToast();
  return async (f: StoredFile) => {
    const tab = window.open("", "_blank");
    try {
      const res = await downloadUrl(f.id);
      if (tab) {
        tab.opener = null;
        tab.location.href = res.data.url;
      } else window.location.assign(res.data.url);
    } catch (e) {
      tab?.close();
      toast.error(e);
    }
  };
}
