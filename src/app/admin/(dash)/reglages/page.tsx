import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Field, PageTitle } from "@/components/admin/ui";
import { getAdminSettings } from "@/lib/data/admin";
import { saveSettingsAction } from "../../actions";

export const metadata = { title: "Réglages" };

export default async function SettingsPage() {
  const { bank, whatsapp, expiryHours } = await getAdminSettings();
  return (
    <>
      <PageTitle>Réglages</PageTitle>
      <ActionForm action={saveSettingsAction} className="max-w-3xl space-y-10">
        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-1 text-lg font-semibold">Compte bancaire</legend>
          <p className="text-ink-700 sm:col-span-2">Montré seulement au client qui a fait une demande, pour son virement.</p>
          <Field label="Titulaire du compte" name="holder" defaultValue={bank.holder} />
          <Field label="Banque" name="bank" defaultValue={bank.bank} />
          <Field label="IBAN" name="iban" defaultValue={bank.iban} autoComplete="off" />
          <Field label="RIB" name="rib" defaultValue={bank.rib} autoComplete="off" />
          <Field label="BIC / SWIFT" name="bic" defaultValue={bank.bic} autoComplete="off" />
          <Field label="Message pour le client (facultatif)" name="note" defaultValue={bank.note} />
        </fieldset>
        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-3 text-lg font-semibold">Contact et paiement</legend>
          <Field label="Numéro WhatsApp" name="whatsapp" type="tel" defaultValue={whatsapp} placeholder="221770000000" hint="Avec l'indicatif du pays, sans +." />
          <Field label="Délai pour payer (heures)" name="expiry_hours" type="number" min={1} max={240} required defaultValue={expiryHours} hint="Ensuite, la demande expire et les dates se libèrent." />
        </fieldset>
        <SubmitButton>Enregistrer les réglages</SubmitButton>
      </ActionForm>
    </>
  );
}
