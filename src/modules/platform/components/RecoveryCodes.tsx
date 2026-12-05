import { useState } from "react";
import { Check, Copy, Download } from "lucide-react";
import { Button } from "@/common/ui";

/* Ten one-time recovery codes, shown once: copy or download them before leaving the page */
export function RecoveryCodes({ codes }: { codes: string[] }) {
  const [copied, setCopied] = useState(false);
  const text = codes.join("\n");
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard blocked: the codes stay selectable */
    }
  };
  const download = () => {
    const url = URL.createObjectURL(
      new Blob([`Admin console recovery codes (each works once)\n\n${text}\n`], { type: "text/plain" })
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "admin-console-recovery-codes.txt";
    a.click();
    URL.revokeObjectURL(url);
  };
  return (
    <div className="stack-sm">
      <ul className="recovery-codes" aria-label="Recovery codes">
        {codes.map(code => (
          <li key={code} className="mono">
            {code}
          </li>
        ))}
      </ul>
      <div className="row">
        <Button size="sm" icon={copied ? <Check size={14} /> : <Copy size={14} />} onClick={() => void copy()}>
          {copied ? "Copied" : "Copy"}
        </Button>
        <Button size="sm" icon={<Download size={14} />} onClick={download}>
          Download
        </Button>
      </div>
    </div>
  );
}
