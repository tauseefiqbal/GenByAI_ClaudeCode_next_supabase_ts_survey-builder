import Link from "next/link";
import { MessagePage } from "@/components/site/message-page";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <MessagePage title="Page not found" text="The address may be wrong, or the page may have been deleted.">
      <Button asChild><Link href="/">Go to the home page</Link></Button>
    </MessagePage>
  );
}
