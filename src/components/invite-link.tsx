"use client";

import { toast } from "sonner";
import { Button, Dialog, Input } from "@/components/ui";
import { copyText } from "@/lib/utils";

export function InviteLink({ link, emailed, onClose }: { link: string; emailed: boolean; onClose: () => void }) {
  return (
    <Dialog open onClose={onClose} title={emailed ? "Invite emailed" : "Invite ready"} description={emailed ? "You can also send this link yourself." : "No email went out. Send them this link yourself."} footer={<Button onClick={onClose}>Done</Button>}>
      <div className="flex gap-2"><Input readOnly value={link} aria-label="Invite link" onFocus={(e) => e.target.select()} /><Button variant="outline" onClick={async () => { await copyText(link); toast.success("Link copied"); }}>Copy</Button></div>
      <p className="mt-3 text-xs text-muted">Works once, for 14 days. Anyone with the link can join, so only send it to them.</p>
    </Dialog>
  );
}
