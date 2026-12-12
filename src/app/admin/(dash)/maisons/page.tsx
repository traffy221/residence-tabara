import { ArrowLeft, ArrowRight, ChevronDown, ExternalLink, Trash2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { ActionForm, SubmitButton } from "@/components/admin/ActionForm";
import { Empty, Field, PageTitle, Section, Tabs, TextArea } from "@/components/admin/ui";
import { AMENITY_KEYS, amenityIcon } from "@/components/site/amenity-icons";
import { plural } from "@/lib/admin";
import { requireAdmin } from "@/lib/data/admin";
import { getCatalog, getMedia, mediaUrl } from "@/lib/data/catalog";
import { isDemoMode } from "@/lib/env";
import { cn, t } from "@/lib/format";
import type { Media, Property, Unit } from "@/lib/types";
import fr from "../../../../../messages/fr.json";
import {
  deleteMediaAction,
  moveMediaAction,
  savePropertyAmenitiesAction,
  savePropertyInfoAction,
  savePropertyTextsAction,
  saveUnitAction,
  uploadMediaAction,
} from "../../actions";

export const metadata = { title: "Maisons" };

const TABS = { photos: "Photos", textes: "Textes", chambres: "Chambres", equipements: "Équipements", infos: "Adresse et horaires" } as const;
type Tab = keyof typeof TABS;

export default async function HousesPage({ searchParams }: PageProps<"/admin/maisons">) {
  await requireAdmin();
  const sp = await searchParams;
  const [catalog, media] = await Promise.all([getCatalog(), getMedia()]);
  const p = catalog.properties.find((x) => x.slug === sp.maison) ?? catalog.properties[0];
  const tab: Tab = typeof sp.onglet === "string" && sp.onglet in TABS ? (sp.onglet as Tab) : "photos";
  const href = (slug: string, o: Tab) => `/admin/maisons?maison=${slug}&onglet=${o}`;

  return (
    <>
      <PageTitle
        intro="Ce que les clients voient sur le site."
        actions={p.is_published && <a href={`/${p.slug}`} target="_blank" className="btn-secondary bg-white px-5 py-2.5"><ExternalLink className="size-4" aria-hidden /> Voir la page {p.city}</a>}
      >
        Maisons
      </PageTitle>
      <nav aria-label="Choisir une maison" className="mb-4 flex gap-2">
        {catalog.properties.map((x) => (
          <Link
            key={x.id}
            href={href(x.slug, tab)}
            aria-current={x.id === p.id ? "page" : undefined}
            className={cn("rounded-xs border px-5 py-2.5", x.id === p.id ? "border-marine-500 bg-marine-500 font-medium text-white" : "border-ink-900/20 bg-white hover:border-ink-900")}
          >
            {x.city}
          </Link>
        ))}
      </nav>
      <Tabs label={`Modifier ${p.city}`} items={(Object.keys(TABS) as Tab[]).map((o) => ({ href: href(p.slug, o), label: TABS[o], active: o === tab }))} />
      {/* `key` : repartir de formulaires neufs en changeant de maison ou d'onglet. */}
      <div key={`${p.id}-${tab}`}>
        {tab === "photos" && <Photos property={p} photos={media.filter((m) => m.property_id === p.id)} />}
        {tab === "textes" && <Texts property={p} />}
        {tab === "chambres" && <Rooms units={catalog.units.filter((u) => u.property_id === p.id)} />}
        {tab === "equipements" && <Amenities property={p} />}
        {tab === "infos" && <Infos property={p} />}
      </div>
    </>
  );
}

function Photos({ property: p, photos }: { property: Property; photos: Media[] }) {
  const icon = "grid size-10 place-items-center hover:bg-lin-100 disabled:opacity-30";
  return (
    <div className="space-y-8">
      {photos.length ? (
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">
          {photos.map((m, i) => (
            <li key={m.id} className="card">
              <div className="relative aspect-[4/3] bg-lin-200">
                <Image src={mediaUrl(m.storage_path)} alt={t(m.alt, "fr")} fill sizes="(min-width: 1280px) 250px, 50vw" className="object-cover" />
                {i === 0 && <span className="absolute top-2 left-2 rounded-xs bg-nuit-900 px-2 py-0.5 text-sm text-white">Couverture</span>}
              </div>
              <div className="flex items-center">
                <form action={moveMediaAction}>
                  <input type="hidden" name="id" value={m.id} />
                  <input type="hidden" name="dir" value="up" />
                  <button disabled={i === 0} className={icon} aria-label="Placer avant"><ArrowLeft className="size-4" aria-hidden /></button>
                </form>
                <form action={moveMediaAction}>
                  <input type="hidden" name="id" value={m.id} />
                  <input type="hidden" name="dir" value="down" />
                  <button disabled={i === photos.length - 1} className={icon} aria-label="Placer après"><ArrowRight className="size-4" aria-hidden /></button>
                </form>
                <form action={deleteMediaAction} className="ml-auto">
                  <input type="hidden" name="id" value={m.id} />
                  <SubmitButton variant="danger" confirm="Supprimer cette photo ?" className="size-10 border-0 p-0"><Trash2 className="size-4" aria-hidden /><span className="sr-only">Supprimer la photo</span></SubmitButton>
                </form>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <Empty>Aucune photo pour {p.city}. La première ajoutée servira de couverture.</Empty>
      )}
      <Section title="Ajouter une photo">
        {isDemoMode ? (
          <p className="text-ink-700">L&apos;envoi de photos n&apos;est pas possible en mode démo.</p>
        ) : (
          <ActionForm action={uploadMediaAction} resetOnSuccess className="grid max-w-3xl gap-4 sm:grid-cols-2">
            <input type="hidden" name="property_id" value={p.id} />
            <Field label="Photo" name="file" type="file" accept="image/jpeg,image/png,image/webp,image/avif" required hint="De préférence horizontale, 1600 pixels de large ou plus, 4 Mo au maximum." className="sm:col-span-2" />
            <Field label="Ce qu'on voit (français)" name="alt_fr" placeholder="La piscine et la terrasse" />
            <Field label="Ce qu'on voit (anglais)" name="alt_en" placeholder="The pool and terrace" />
            <div><SubmitButton>Ajouter la photo</SubmitButton></div>
          </ActionForm>
        )}
      </Section>
    </div>
  );
}

function Texts({ property: p }: { property: Property }) {
  return (
    <ActionForm action={savePropertyTextsAction} className="space-y-6">
      <input type="hidden" name="id" value={p.id} />
      <div className="grid gap-10 lg:grid-cols-2">
        {(["fr", "en"] as const).map((l) => (
          <fieldset key={l} className="min-w-0 space-y-4">
            <legend className="mb-3 text-lg font-semibold">{l === "fr" ? "Français" : "Anglais"}</legend>
            <Field label="Phrase d'accroche" name={`${l}_tagline`} defaultValue={p.content[l]?.tagline} />
            <TextArea label="Description" name={`${l}_description`} rows={9} defaultValue={p.content[l]?.description} />
            <Field label="Règles de la maison" name={`${l}_rules`} defaultValue={p.content[l]?.rules} />
            <Field label="Non compris dans le prix" name={`${l}_extras`} defaultValue={p.content[l]?.extras} />
            <TextArea label="À proximité" name={`${l}_nearby`} rows={6} defaultValue={p.content[l]?.nearby} hint={`Un lieu par ligne, par exemple : ${l === "fr" ? "Golf de Saly | 9 min à pied" : "Saly golf course | 9 min walk"}`} />
          </fieldset>
        ))}
      </div>
      <SubmitButton>Enregistrer les textes</SubmitButton>
    </ActionForm>
  );
}

function Rooms({ units }: { units: Unit[] }) {
  return (
    <div className="card divide-y divide-ink-900/10">
      {units.map((u) => {
        const id = (k: string) => `${k}-${u.id}`;
        return (
          <details key={u.id} className="group">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 hover:bg-lin-50 [&::-webkit-details-marker]:hidden">
              <span>
                <span className="font-semibold">{t(u.name, "fr")}</span>
                <span className="block text-ink-700">{[plural(u.max_guests, "personne"), t(u.bed_info, "fr"), !u.is_active && "fermée sur le site"].filter(Boolean).join(", ")}</span>
              </span>
              <ChevronDown className="size-5 shrink-0 text-ink-500 group-open:rotate-180" strokeWidth={1.6} aria-hidden />
            </summary>
            <ActionForm action={saveUnitAction} className="grid gap-4 px-5 pt-2 pb-6 sm:grid-cols-2">
              <input type="hidden" name="id" value={u.id} />
              <Field label="Nom (français)" id={id("nf")} name="name_fr" defaultValue={u.name.fr} required />
              <Field label="Nom (anglais)" id={id("ne")} name="name_en" defaultValue={u.name.en} />
              <Field label="Lits (français)" id={id("bf")} name="bed_fr" defaultValue={u.bed_info.fr} />
              <Field label="Lits (anglais)" id={id("be")} name="bed_en" defaultValue={u.bed_info.en} />
              <Field label="Confort (français)" id={id("df")} name="desc_fr" defaultValue={u.description.fr} />
              <Field label="Confort (anglais)" id={id("de")} name="desc_en" defaultValue={u.description.en} />
              <Field label="Personnes au maximum" id={id("max")} name="max_guests" type="number" min={1} required defaultValue={u.max_guests} />
              <label className="flex items-center gap-3 sm:pt-6"><input type="checkbox" name="is_active" defaultChecked={u.is_active} className="size-4 accent-marine-500" /> Ouverte à la réservation sur le site</label>
              <div className="sm:col-span-2"><SubmitButton>Enregistrer</SubmitButton></div>
            </ActionForm>
          </details>
        );
      })}
    </div>
  );
}

function Amenities({ property: p }: { property: Property }) {
  const labels = fr.amenities as Record<string, string>;
  // L'ordre enregistré est celui du site : les premiers sont repris sur l'accueil.
  const keys = [...p.amenities, ...AMENITY_KEYS.filter((k) => !p.amenities.includes(k))];
  return (
    <ActionForm action={savePropertyAmenitiesAction} className="space-y-6">
      <input type="hidden" name="id" value={p.id} />
      <fieldset>
        <legend className="mb-4 text-ink-700">Cochez ce que la maison propose.</legend>
        <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {keys.map((k) => {
            const Icon = amenityIcon(k);
            return (
              <label key={k} className="flex cursor-pointer items-center gap-3 rounded-xs border border-ink-900/15 bg-white px-4 py-3 has-checked:border-marine-500">
                <Icon className="size-5 shrink-0 text-terre-500" strokeWidth={1.5} aria-hidden />
                <span className="flex-1">{labels[k] ?? k}</span>
                <input type="checkbox" name="amenities" value={k} defaultChecked={p.amenities.includes(k)} className="size-4 accent-marine-500" />
              </label>
            );
          })}
        </div>
      </fieldset>
      <SubmitButton>Enregistrer les équipements</SubmitButton>
    </ActionForm>
  );
}

function Infos({ property: p }: { property: Property }) {
  const time = (v: string | null) => v?.slice(0, 5);
  return (
    <ActionForm action={savePropertyInfoAction} className="max-w-3xl space-y-10">
      <input type="hidden" name="id" value={p.id} />
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-3 text-lg font-semibold">Adresse</legend>
        <Field label="Nom de la maison" name="name" defaultValue={p.name} required className="sm:col-span-2" />
        <Field label="Adresse" name="address" defaultValue={p.address} />
        <Field label="Code postal" name="postal_code" defaultValue={p.postal_code} />
        <Field label="Latitude" name="lat" defaultValue={p.lat} inputMode="decimal" hint="Dans Google Maps, clic droit sur la maison." />
        <Field label="Longitude" name="lng" defaultValue={p.lng} inputMode="decimal" />
      </fieldset>
      <fieldset className="grid grid-cols-2 gap-4">
        <legend className="mb-3 text-lg font-semibold">Horaires</legend>
        <Field label="Arrivée à partir de" name="check_in_from" type="time" defaultValue={time(p.check_in_from)} />
        <Field label="Arrivée jusqu'à" name="check_in_until" type="time" defaultValue={time(p.check_in_until)} />
        <Field label="Départ à partir de" name="check_out_from" type="time" defaultValue={time(p.check_out_from)} />
        <Field label="Départ jusqu'à" name="check_out_until" type="time" defaultValue={time(p.check_out_until)} />
      </fieldset>
      <fieldset className="grid gap-4 sm:grid-cols-2">
        <legend className="mb-3 text-lg font-semibold">Contact de cette maison</legend>
        <Field label="WhatsApp" name="whatsapp" type="tel" defaultValue={p.whatsapp} hint="Laissez vide pour garder celui des réglages." />
        <Field label="Email" name="email" type="email" defaultValue={p.email} />
        <label className="flex items-center gap-3 sm:col-span-2"><input type="checkbox" name="is_published" defaultChecked={p.is_published} className="size-4 accent-marine-500" /> Montrer cette maison sur le site</label>
      </fieldset>
      <SubmitButton>Enregistrer</SubmitButton>
    </ActionForm>
  );
}
