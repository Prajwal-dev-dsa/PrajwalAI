// Direct hosted contact form submission handler (Formspree AJAX Fetch API).
// Handles validation, whitespace normalization, duplicate-submit prevention,
// timeouts, offline/rate-limit errors, and preserves inputs on failed attempts.

import { CONTACT_FORM_ENDPOINT, CONTACT_REQUEST_TIMEOUT_MS } from "../config.js";

export const CONTACT_MAX_NAME_LENGTH = 120;
export const CONTACT_MAX_EMAIL_LENGTH = 254;
export const CONTACT_MIN_MESSAGE_LENGTH = 10;
export const CONTACT_MAX_MESSAGE_LENGTH = 4000;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function normalizeContactFields({ name, email, message, honeypot = "" }) {
  return {
    name: String(name || "").trim().replace(/\s+/g, " "),
    email: String(email || "").trim(),
    message: String(message || "").trim(),
    honeypot: String(honeypot || "").trim(),
  };
}

export function validateContactFields(fields) {
  if (!fields.name) {
    return "Please enter your name.";
  }
  if (fields.name.length > CONTACT_MAX_NAME_LENGTH) {
    return `Name must be ${CONTACT_MAX_NAME_LENGTH} characters or fewer.`;
  }
  if (!fields.email || !EMAIL_RE.test(fields.email) || fields.email.length > CONTACT_MAX_EMAIL_LENGTH) {
    return "Please enter a valid email address.";
  }
  if (!fields.message) {
    return "Please enter a message.";
  }
  if (fields.message.length < CONTACT_MIN_MESSAGE_LENGTH) {
    return `Please write at least ${CONTACT_MIN_MESSAGE_LENGTH} characters in your message.`;
  }
  if (fields.message.length > CONTACT_MAX_MESSAGE_LENGTH) {
    return `Message must be ${CONTACT_MAX_MESSAGE_LENGTH} characters or fewer.`;
  }
  return null;
}

export function isValidFormspreeEndpoint(endpoint) {
  const value = String(endpoint || "").trim();
  return /^https:\/\/formspree\.io\/f\/[a-zA-Z0-9]+$/.test(value);
}

export async function submitContactForm(
  rawFields,
  { endpoint = CONTACT_FORM_ENDPOINT, fetchImpl = window.fetch.bind(window), timeoutMs = CONTACT_REQUEST_TIMEOUT_MS } = {}
) {
  const fields = normalizeContactFields(rawFields);

  if (fields.honeypot) {
    return {
      ok: false,
      code: "spam_blocked",
      message: "Submission could not be processed.",
    };
  }

  const validationError = validateContactFields(fields);
  if (validationError) {
    return {
      ok: false,
      code: "validation_error",
      message: validationError,
    };
  }

  if (!isValidFormspreeEndpoint(endpoint)) {
    return {
      ok: false,
      code: "not_configured",
      message:
        "Contact delivery endpoint is not configured yet. Please configure a Formspree form endpoint in frontend/js/config.js or email Prajwal directly.",
    };
  }

  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return {
      ok: false,
      code: "offline",
      message: "You appear to be offline. Your message has been kept—please try again when connected.",
    };
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort("timeout"), timeoutMs);

  try {
    const formData = new FormData();
    formData.append("name", fields.name);
    formData.append("email", fields.email);
    formData.append("message", fields.message);
    formData.append("_subject", `Portfolio Inquiry from ${fields.name}`);
    formData.append("_gotcha", fields.honeypot);

    const response = await fetchImpl(endpoint, {
      method: "POST",
      body: formData,
      headers: {
        Accept: "application/json",
      },
      signal: controller.signal,
    });

    let payload = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }

    if (response.ok) {
      return {
        ok: true,
        code: "accepted",
        message: "Message sent. Thank you—your inquiry was accepted for delivery to Prajwal.",
      };
    }

    if (response.status === 429) {
      return {
        ok: false,
        code: "rate_limited",
        message: "Too many submissions right now. Please wait a bit before trying again or email Prajwal directly.",
      };
    }

    const providerErrors = Array.isArray(payload?.errors)
      ? payload.errors.map((err) => err?.message).filter(Boolean).join(" ")
      : "";

    return {
      ok: false,
      code: "provider_rejected",
      message: providerErrors || "The form service could not accept your message right now. Your text has been preserved.",
    };
  } catch (error) {
    if (error?.name === "AbortError") {
      return {
        ok: false,
        code: "timeout",
        message: "The request timed out. Your message has been preserved—please try again.",
      };
    }
    return {
      ok: false,
      code: "network_error",
      message: "Network error while sending your message. Your text has been preserved—please try again or email directly.",
    };
  } finally {
    clearTimeout(timeoutId);
  }
}
