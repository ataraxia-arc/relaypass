import * as Dialog from "@radix-ui/react-dialog";
import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

const variants = {
  solid: "bg-porcelain text-obsidian hover:opacity-90",
  mint: "bg-mint text-obsidian hover:opacity-90",
  ghost: "bg-transparent text-porcelain hover:bg-raised",
  line: "border border-line bg-transparent text-porcelain hover:border-secondary",
} as const;

export function Button({
  variant = "solid",
  className,
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof variants }) {
  return (
    <button
      className={cn(
        "inline-flex h-11 items-center justify-center gap-2 rounded-md px-4 text-sm font-medium transition-opacity duration-200 disabled:cursor-not-allowed disabled:opacity-40",
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}

export function TextInput(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={cn(
        "h-11 w-full rounded-md border border-line bg-obsidian px-3 text-base text-porcelain placeholder:text-secondary",
        props.className,
      )}
    />
  );
}

export function TextArea(props: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={cn(
        "min-h-28 w-full rounded-md border border-line bg-obsidian px-3 py-2 text-base text-porcelain placeholder:text-secondary",
        props.className,
      )}
    />
  );
}

export function Select(props: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={cn("h-11 rounded-md border border-line bg-surface px-3 text-base text-porcelain", props.className)}
    />
  );
}

export function Notice({
  title,
  children,
  tone = "neutral",
}: {
  title: string;
  children?: ReactNode;
  tone?: "neutral" | "warn" | "bad";
}) {
  const toneClass = tone === "bad" ? "border-pink" : tone === "warn" ? "border-orchid" : "border-line";
  return (
    <div className={cn("rounded-md border bg-surface px-4 py-3", toneClass)}>
      <p className="font-medium text-porcelain">{title}</p>
      {children ? <div className="mt-1 text-sm text-secondary">{children}</div> : null}
    </div>
  );
}

export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  onConfirm,
  onOpenChange,
}: {
  open: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  onConfirm: () => void;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-obsidian/80" />
        <Dialog.Content className="fixed top-1/2 left-1/2 z-50 w-[min(28rem,calc(100%-2rem))] -translate-x-1/2 -translate-y-1/2 rounded-lg border border-line bg-surface p-6">
          <Dialog.Title className="font-display text-2xl text-porcelain">{title}</Dialog.Title>
          <Dialog.Description className="mt-2 text-sm text-secondary">{body}</Dialog.Description>
          <div className="mt-6 flex justify-end gap-3">
            <Dialog.Close asChild>
              <Button variant="line">Cancel</Button>
            </Dialog.Close>
            <Button
              variant="mint"
              onClick={() => {
                onConfirm();
                onOpenChange(false);
              }}
            >
              {confirmLabel}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
