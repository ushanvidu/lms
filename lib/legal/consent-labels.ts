/** Consent checkboxes in the dashboard editors (client-safe; the printable form is lib/legal/consent.ts). */
export const CONSENT_CHECKBOX = {
  result: "I have the student's written consent (and a parent's or guardian's if the student is under 18) to show this result and photo on my site.",
  resultHint: "Without it the photo is never shown. Print the consent form for them to sign, and keep the signed copy.",
  testimonial: "I have their written permission (and a parent's or guardian's if they are under 18) to show this on my site.",
  testimonialHint: "Testimonials without permission stay hidden.",
} as const;
