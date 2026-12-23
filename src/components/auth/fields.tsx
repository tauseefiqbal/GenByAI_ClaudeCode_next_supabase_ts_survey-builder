"use client";

import { useId, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";

type Props = React.ComponentProps<"input"> & { label: string; error?: string; hint?: string };

export function TextField({ label, error, hint, className, children, ...props }: Props) {
  const id = useId();
  const note = error ?? hint;
  return (
    <div className="grid gap-1.5">
      <Label htmlFor={id}>{label}</Label>
      <div className="relative">
        <Input id={id} className={className} aria-invalid={Boolean(error)} aria-describedby={note ? `${id}-note` : undefined} {...props} />
        {children}
      </div>
      {note && <p id={`${id}-note`} className={cn("text-sm", error ? "text-destructive" : "text-muted-foreground")}>{note}</p>}
    </div>
  );
}

export function PasswordField(props: Props) {
  const [visible, setVisible] = useState(false);
  return (
    <TextField {...props} type={visible ? "text" : "password"} className="pr-11">
      <button
        type="button"
        onClick={() => setVisible((value) => !value)}
        aria-label={visible ? "Hide password" : "Show password"}
        className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-lg text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50"
      >
        {visible ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
      </button>
    </TextField>
  );
}

export function FormError({ children }: { children?: string }) {
  return children ? (
    <p role="alert" className="rounded-lg bg-destructive/8 px-3 py-2 text-sm text-destructive">{children}</p>
  ) : null;
}
