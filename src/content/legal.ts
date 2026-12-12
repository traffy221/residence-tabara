/**
 * Textes légaux PROVISOIRES — à faire valider par le propriétaire (contexte §9 et §11-7).
 * Les éléments entre [crochets] sont à compléter.
 */
import type { Locale } from "@/lib/types";

export type LegalPage = "legal" | "terms" | "privacy";
type Section = { title: string; body: string };

export const legalContent: Record<LegalPage, Record<Locale, Section[]>> = {
  legal: {
    fr: [
      { title: "Éditeur du site", body: "Résidence Tabara — M. Oumar Drame, [adresse postale], Sénégal. Contact : [email], [téléphone]." },
      { title: "Hébergement", body: "Site hébergé par [hébergeur, ex. Vercel Inc.]. Base de données : Supabase." },
      { title: "Réalisation", body: "Papa Daouda Ndiaye (Traffy), développeur freelance, Thiès." },
      { title: "Propriété intellectuelle", body: "Les textes et photographies de ce site sont la propriété de Résidence Tabara ou utilisés avec l'autorisation de leurs auteurs." },
    ],
    en: [
      { title: "Publisher", body: "Résidence Tabara — Mr Oumar Drame, [postal address], Senegal. Contact: [email], [phone]." },
      { title: "Hosting", body: "Website hosted by [host, e.g. Vercel Inc.]. Database: Supabase." },
      { title: "Development", body: "Papa Daouda Ndiaye (Traffy), freelance developer, Thiès." },
      { title: "Intellectual property", body: "The texts and photographs on this website belong to Résidence Tabara or are used with their authors' permission." },
    ],
  },
  terms: {
    fr: [
      { title: "Demande de réservation", body: "La réservation effectuée sur ce site est une demande. Elle est enregistrée immédiatement et les dates sont bloquées pendant [48] heures en attente du paiement." },
      { title: "Paiement", body: "Le paiement s'effectue par virement bancaire, en indiquant la référence de réservation. La réservation est confirmée par email dès réception du virement. Sans paiement dans le délai indiqué, la demande expire automatiquement." },
      { title: "Annulation", body: "[Politique d'annulation à définir avec le propriétaire : délais, montants remboursés.]" },
      { title: "Séjour", body: "Arrivée et départ aux horaires indiqués sur la page de chaque établissement. [Caution éventuelle à préciser.] Les règles de la maison (non-fumeur, animaux, fêtes) s'appliquent." },
    ],
    en: [
      { title: "Booking request", body: "A booking made on this website is a request. It is recorded immediately and the dates are held for [48] hours pending payment." },
      { title: "Payment", body: "Payment is made by bank transfer, quoting the booking reference. The booking is confirmed by email once the transfer is received. Without payment within the stated time, the request expires automatically." },
      { title: "Cancellation", body: "[Cancellation policy to be defined with the owner: deadlines, refunded amounts.]" },
      { title: "Stay", body: "Check-in and check-out at the times shown on each property page. [Security deposit, if any, to be specified.] House rules (no smoking, pets, parties) apply." },
    ],
  },
  privacy: {
    fr: [
      { title: "Données collectées", body: "Pour traiter votre réservation : nom, email, téléphone/WhatsApp, nombre de personnes, dates et message éventuel. Aucune donnée bancaire n'est collectée sur ce site." },
      { title: "Finalité et durée", body: "Ces données servent uniquement à gérer votre séjour et à vous contacter à son sujet. Elles sont conservées [3 ans] après le séjour puis supprimées." },
      { title: "Destinataires", body: "Le propriétaire de Résidence Tabara. Prestataires techniques : Supabase (base de données), Resend (emails), [hébergeur]." },
      { title: "Vos droits", body: "Vous pouvez demander l'accès, la rectification ou la suppression de vos données en écrivant à [email]." },
      { title: "Cookies", body: "Le site n'utilise que des cookies techniques nécessaires (langue, session du gérant). Aucun cookie publicitaire." },
    ],
    en: [
      { title: "Data collected", body: "To process your booking: name, email, phone/WhatsApp, number of guests, dates and optional message. No bank data is collected on this website." },
      { title: "Purpose and retention", body: "This data is used only to manage your stay and contact you about it. It is kept for [3 years] after the stay and then deleted." },
      { title: "Recipients", body: "The owner of Résidence Tabara. Technical providers: Supabase (database), Resend (emails), [host]." },
      { title: "Your rights", body: "You can request access to, correction or deletion of your data by writing to [email]." },
      { title: "Cookies", body: "The website only uses necessary technical cookies (language, manager session). No advertising cookies." },
    ],
  },
};
