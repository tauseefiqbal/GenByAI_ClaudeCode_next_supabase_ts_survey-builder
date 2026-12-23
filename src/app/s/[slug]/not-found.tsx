import { MessagePage } from "@/components/site/message-page";

export default function SurveyNotFound() {
  return <MessagePage title="This survey isn't available" text="It may have closed, or the link may be incomplete. Ask the person who sent it to you for a new link." />;
}
