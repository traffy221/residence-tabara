import Link from "next/link";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Logo } from "@/components/site/Logo";
import { isDemoAdminOpen, isDemoMode } from "@/lib/env";
import { signInAction } from "../actions";

export const metadata = { title: "Connexion" };

const ERRORS: Record<string, string> = {
  forbidden: "Ce compte n'a pas accès au tableau de bord.",
  config: "Supabase n'est pas configuré : tableau de bord indisponible en production.",
  link: "Lien de connexion invalide ou expiré.",
};

export default async function LoginPage({ searchParams }: PageProps<"/admin/login">) {
  const { error } = await searchParams;
  return (
    <div className="grid min-h-dvh place-items-center bg-(image:--ciel-jour) p-4">
      <div className="w-full max-w-sm bg-white p-8 sm:p-10">
        <Logo kind="complet" className="mx-auto h-36" />
        <h1 className="mt-8 text-3xl">Espace du gérant</h1>
        {typeof error === "string" && ERRORS[error] && (
          <p role="alert" className="mt-4 rounded-xs bg-red-50 px-3 py-2 text-sm text-red-800">{ERRORS[error]}</p>
        )}
        {isDemoMode ? (
          <p className="mt-4 text-sm text-ink-700">
            Mode démo : Supabase n&apos;est pas configuré.{" "}
            {isDemoAdminOpen && <Link href="/admin" className="font-semibold text-marine-600 underline">Ouvrir la démo</Link>}
          </p>
        ) : (
          <ActionForm action={signInAction} className="mt-6 space-y-4">
            <div>
              <label htmlFor="email" className="field-label">Email</label>
              <input id="email" name="email" type="email" required autoComplete="username" className="field" />
            </div>
            <div>
              <label htmlFor="password" className="field-label">Mot de passe</label>
              <input id="password" name="password" type="password" autoComplete="current-password" className="field" />
              <p className="mt-1 text-sm text-ink-500">Laissez vide pour recevoir un lien de connexion par email.</p>
            </div>
            <SubmitButton className="w-full">Se connecter</SubmitButton>
          </ActionForm>
        )}
      </div>
    </div>
  );
}
