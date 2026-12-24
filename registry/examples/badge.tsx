import { Badge } from "@/dropling/components/badge/badge";

export function InboxButton({ unread }: { unread: number }) {
  return (
    <Badge count={unread}>
      <button type="button" aria-label={unread ? `Inbox, ${unread} unread` : "Inbox"}>Inbox</button>
    </Badge>
  );
}
