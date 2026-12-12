"use client";

import { Loader2 } from "lucide-react";
import { useActionState, useEffect, useRef, type ReactNode } from "react";
import { useFormStatus } from "react-dom";
import type { ActionState } from "@/app/admin/actions";
import { cn } from "@/lib/format";

export function ActionForm({
  action,
  children,
  className,
  resetOnSuccess,
}: {
  action: (state: ActionState, fd: FormData) => Promise<ActionState>;
  children: ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
}) {
  const [state, formAction] = useActionState(action, {});
  const ref = useRef<HTMLFormElement>(null);
  const clearing = useRef(false);
  useEffect(() => {
    if (!state.ok || !resetOnSuccess) return;
    clearing.current = true;
    ref.current?.reset();
    clearing.current = false;
  }, [state, resetOnSuccess]);

  return (
    <form
      ref={ref}
      action={formAction}
      className={className}
      // React vide le formulaire après chaque envoi : on garde la saisie (erreur à corriger, choix des listes).
      onReset={(e) => {
        if (!clearing.current) e.preventDefault();
      }}
    >
      {children}
      {(state.error || state.message) && (
        <p
          role={state.error ? "alert" : "status"}
          className={cn("col-span-full mt-3 rounded-xs px-3 py-2 text-sm", state.error ? "bg-red-50 text-red-800" : "bg-atlantic-500/10 text-atlantic-700")}
        >
          {state.error ?? state.message}
        </p>
      )}
    </form>
  );
}

export function SubmitButton({ children, className, variant = "primary", name, value, confirm, disabled }: {
  children: ReactNode;
  className?: string;
  variant?: "primary" | "secondary" | "danger";
  name?: string;
  value?: string;
  confirm?: string;
  disabled?: boolean;
}) {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      name={name}
      value={value}
      disabled={pending || disabled}
      onClick={(e) => {
        if (confirm && !window.confirm(confirm)) e.preventDefault();
      }}
      className={cn(
        variant === "primary" && "btn-primary",
        variant === "secondary" && "btn-secondary",
        variant === "danger" && "btn border border-red-300 bg-white text-red-700 hover:bg-red-50",
        "px-5 py-2.5",
        className,
      )}
    >
      {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}
