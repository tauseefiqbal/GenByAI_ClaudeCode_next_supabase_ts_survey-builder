"use client";

import { useEffect } from "react";
import { MessagePage } from "@/components/site/message-page";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => { console.error(error); }, [error]);
  return (
    <MessagePage title="This page didn't load" text="Something went wrong on our side. Nothing you saved was lost.">
      <Button onClick={() => window.location.reload()}>Try again</Button>
    </MessagePage>
  );
}
