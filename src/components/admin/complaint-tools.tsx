"use client";
import { useState } from "react";
import { Copy, Download } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ComplaintTools({ text, filename }: { text: string; filename: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex gap-2">
      <Button type="button" size="sm" variant="outline" onClick={() => navigator.clipboard.writeText(text).then(() => setCopied(true))}>
        <Copy /> {copied ? "Copied" : "Copy"}
      </Button>
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={() => {
          const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
          const a = document.createElement("a");
          a.href = url;
          a.download = filename;
          a.click();
          URL.revokeObjectURL(url);
        }}
      >
        <Download /> Download .txt
      </Button>
    </div>
  );
}
