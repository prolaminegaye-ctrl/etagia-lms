// Public enquiries only. Authentication and transactional mail use their own configuration.
export const PUBLIC_CONTACT_EMAIL = 'info@edpedago.com'

export function publicContactHref(subject?: string): string {
  return `mailto:${PUBLIC_CONTACT_EMAIL}${subject ? `?subject=${encodeURIComponent(subject)}` : ''}`
}
