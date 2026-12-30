// Public frontend configuration for static deployment.
// Verified Formspree endpoint for direct portfolio contact inquiries.
// Never store private API keys, SMTP passwords, or Groq keys in this file.

export const CONTACT_FORM_ENDPOINT = "https://formspree.io/f/xyejvgke";
export const CONTACT_FORM_PROVIDER = "Formspree";
export const CONTACT_REQUEST_TIMEOUT_MS = 15000;
