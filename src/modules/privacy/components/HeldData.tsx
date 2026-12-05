import { useState } from "react";
import { Download } from "lucide-react";
import { Button, Card, ErrorState, JsonView, SkeletonBlock, useToast } from "@/common/ui";
import { downloadHeldData, useHeldData } from "../api/privacy";

/* AUD-122: the data the school holds (about me, or about my child), to read here or download as
   JSON or as a readable page */
export function HeldData({ path, fileName, title }: { path: string; fileName: string; title: string }) {
  const toast = useToast();
  const data = useHeldData(path);
  const [busy, setBusy] = useState<"json" | "html" | null>(null);
  const download = async (format: "json" | "html") => {
    setBusy(format);
    try {
      await downloadHeldData(path, format, fileName);
    } catch (e) {
      toast.error(e);
    } finally {
      setBusy(null);
    }
  };
  return (
    <Card
      title={title}
      subtitle="Everything the school's app holds, with who it is shared with. Staff-only notes are not included."
      actions={
        <>
          <Button size="sm" icon={<Download />} loading={busy === "html"} onClick={() => void download("html")}>
            Readable copy
          </Button>
          <Button size="sm" icon={<Download />} loading={busy === "json"} onClick={() => void download("json")}>
            JSON
          </Button>
        </>
      }
    >
      {data.error ? (
        <ErrorState error={data.error} onRetry={() => void data.refetch()} />
      ) : data.data ? (
        <JsonView value={data.data} />
      ) : (
        <SkeletonBlock lines={8} />
      )}
    </Card>
  );
}
