"use client";

import { MailX } from "lucide-react";
import { useParams } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";
import { Button, Card, EmptyState } from "@/components/ui";
import { openApi } from "@/lib/api";

/** A button instead of doing it on load, so email scanners that open links don't unsubscribe people. */
export default function UnsubscribePage() {
  const { token } = useParams<{ token: string }>();
  const [done, setDone] = useState(false);
  return (
    <Card>
      {done ? <EmptyState icon={MailX} title="You are unsubscribed" description="You won't get marketing email from this business. Quotes and invoices you ask for still come through." /> : (
        <EmptyState icon={MailX} title="Stop these emails?" description="You will still get quotes and invoices you ask for." action={<Button onClick={() => openApi(`unsubscribe/${token}`, {}).then(() => setDone(true)).catch((e) => toast.error((e as Error).message))}>Unsubscribe</Button>} />
      )}
    </Card>
  );
}
