import { Logo } from "./logo";

export function MessagePage({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-1 flex-col bg-muted">
      <header className="px-5 py-5 sm:px-8"><Logo /></header>
      <main className="mx-auto grid max-w-lg flex-1 content-center justify-items-start gap-4 px-5 pb-32">
        <h1 className="text-4xl font-semibold tracking-tight">{title}</h1>
        <p className="text-lg text-muted-foreground">{text}</p>
        {children}
      </main>
    </div>
  );
}
