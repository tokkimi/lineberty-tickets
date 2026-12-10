import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { LbShell } from "@/components/lineberty-chrome";
import { ExpertForm } from "@/routes/lineberty/index";

export const Route = createFileRoute("/lineberty/contact")({
  component: Contact,
  head: () => ({ meta: [{ title: "Contact - Lineberty" }] }),
});

function Contact() {
  const [sent, setSent] = useState(false);
  return (
    <LbShell>
      <ExpertForm sent={sent} onSent={() => setSent(true)} />
      <p className="px-4 py-8 text-center text-[15px]">61 Boulevard Haussmann, 75008 Paris</p>
    </LbShell>
  );
}
