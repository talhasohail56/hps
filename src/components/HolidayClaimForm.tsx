"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { Gift, CheckCircle } from "lucide-react";
import { useGoogleReCaptcha } from "react-google-recaptcha-v3";
import { cn } from "@/lib/utils";
import { trackLead } from "@/lib/analytics";

/*
 * Holiday Special claim form. Same setup as GetQuoteForm: posts to
 * /api/contact (which verifies reCAPTCHA fail-open and forwards to the
 * Formspree form xbdkpwqr), same double-submit guard, same message style.
 */

/** id of the first field — the "Claim This Offer" button focuses it. */
export const CLAIM_FIRST_FIELD_ID = "claim-name";

const OFFER = "Holiday Special – months 2 & 3 free";
const SOURCE_PAGE = "/holiday-special";

/* Nothing may leave the button on "Sending..." indefinitely. */
const RECAPTCHA_TIMEOUT_MS = 5_000;
const REQUEST_TIMEOUT_MS = 20_000;

/* The request may have reached us before it timed out on this end, so do
 * not tell the customer it failed outright. */
const TIMEOUT_MESSAGE =
  "This is taking longer than expected. Your request may still have reached us — please call (214) 233-6803 to confirm before submitting again.";

/** Rejects if `promise` has not settled within `ms`. */
function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`timed out after ${ms}ms`)), ms);
    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (err) => {
        clearTimeout(timer);
        reject(err);
      }
    );
  });
}

const CITIES = [
  "Frisco",
  "Plano",
  "McKinney",
  "Allen",
  "Murphy",
  "Prosper",
  "Parker",
  "The Colony",
  "Other",
];
const POOL_SIZES = ["0–10,000 gal", "10,000–20,000 gal", "20,000+ gal", "Not sure"];
const PLANS = ["Chemical Only", "Bi-weekly", "Weekly", "Premium Care", "Not sure"];

interface FormState {
  name: string;
  phone: string;
  email: string;
  address: string;
  city: string;
  poolSize: string;
  plan: string;
  notes: string;
}

type FormErrors = Partial<Record<"name" | "phone" | "email" | "address" | "city" | "form", string>>;

const initialForm: FormState = {
  name: "",
  phone: "",
  email: "",
  address: "",
  city: "",
  poolSize: "",
  plan: "",
  notes: "",
};

const inputBase = cn(
  "w-full rounded-xl border border-border-light bg-white px-4 py-3 text-sm text-navy placeholder:text-slate-light/60",
  "outline-none transition-all duration-200",
  "focus:border-hydra-400 focus:ring-2 focus:ring-hydra-200"
);

const inputError = "border-red-400 focus:border-red-400 focus:ring-red-200";

const labelClass = "mb-1.5 block text-sm font-medium text-navy";

function Required() {
  return <span className="text-red-500">*</span>;
}

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  return (
    <p id={id} className="mt-1 text-xs text-red-500">
      {message}
    </p>
  );
}

export function HolidayClaimForm() {
  const [form, setForm] = useState<FormState>(initialForm);
  const [errors, setErrors] = useState<FormErrors>({});
  const [submitting, setSubmitting] = useState(false);

  /* Checked and set synchronously so a same-tick double click can only
   * send one request (and fire one generate_lead) — see GetQuoteForm. */
  const inFlightRef = useRef(false);
  /* generate_lead fires at most once, even if this component re-renders. */
  const leadTrackedRef = useRef(false);
  const [submitted, setSubmitted] = useState(false);
  const successRef = useRef<HTMLDivElement>(null);
  const { executeRecaptcha } = useGoogleReCaptcha();

  // Move focus to the confirmation so keyboard and screen-reader users
  // land on it once the form is replaced.
  useEffect(() => {
    if (submitted) successRef.current?.focus();
  }, [submitted]);

  function updateField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (key in errors || errors.form) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key as keyof FormErrors];
        delete next.form;
        return next;
      });
    }
  }

  function validate(): FormErrors {
    const errs: FormErrors = {};
    if (!form.name.trim()) errs.name = "Name is required";
    if (!form.phone.trim()) errs.phone = "Phone number is required";
    if (!form.email.trim()) {
      errs.email = "Email is required";
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) {
      errs.email = "Please enter a valid email";
    }
    if (!form.address.trim()) errs.address = "Service address is required";
    if (!form.city) errs.city = "City is required";
    return errs;
  }

  const handleSubmit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (inFlightRef.current) return;
      const validationErrors = validate();
      if (Object.keys(validationErrors).length > 0) {
        setErrors(validationErrors);
        return;
      }

      inFlightRef.current = true;
      setSubmitting(true);

      /* Spam verification is best-effort: without it we still submit, and
       * the server accepts the lead unverified (fail-open). It is capped
       * at RECAPTCHA_TIMEOUT_MS so a blocked Google script cannot stall
       * the submission. */
      let recaptchaToken: string | undefined;
      try {
        if (executeRecaptcha) {
          recaptchaToken = await withTimeout(
            executeRecaptcha("form_submit"),
            RECAPTCHA_TIMEOUT_MS
          );
        } else {
          console.error(
            "[HolidayClaimForm] reCAPTCHA unavailable (no provider mounted) — submitting without a token"
          );
        }
      } catch (err) {
        console.error(
          "[HolidayClaimForm] reCAPTCHA execution failed — submitting without a token:",
          err
        );
      }

      const name = form.name.trim();

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

      try {
        const res = await fetch("/api/contact", {
          method: "POST",
          signal: controller.signal,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            _subject: `Holiday Special Claim — ${name}`,
            name,
            phone: form.phone.trim(),
            email: form.email.trim(),
            address: form.address.trim(),
            city: form.city,
            pool_size: form.poolSize,
            plan: form.plan,
            notes: form.notes.trim(),
            offer: OFFER,
            source_page: SOURCE_PAGE,
            recaptchaToken,
          }),
        });

        if (res.ok) {
          // Show the confirmation first, so nothing after this line can
          // keep the customer from seeing it.
          setSubmitted(true);
          if (!leadTrackedRef.current) {
            leadTrackedRef.current = true;
            try {
              trackLead({ source: "home_quote_form" });
            } catch (err) {
              console.error("[HolidayClaimForm] trackLead failed:", err);
            }
          }
        } else {
          inFlightRef.current = false;
          const data = await res.json().catch(() => null);
          setErrors({
            form:
              data?.error ||
              `Server error (${res.status}). Please try again, or call (214) 233-6803.`,
          });
        }
      } catch (err) {
        const timedOut = controller.signal.aborted;
        console.error(
          timedOut
            ? `[HolidayClaimForm] request to /api/contact timed out after ${REQUEST_TIMEOUT_MS}ms`
            : "[HolidayClaimForm] request to /api/contact failed:",
          err
        );
        inFlightRef.current = false;
        setErrors({
          form: timedOut
            ? TIMEOUT_MESSAGE
            : "Could not reach our server. Please check your connection and try again, or call (214) 233-6803.",
        });
      } finally {
        clearTimeout(timer);
        // On success the ref stays latched so the form cannot send again.
        setSubmitting(false);
      }
    },
    [executeRecaptcha, form]
  );

  const describedBy = (key: keyof FormErrors) =>
    errors[key] ? `claim-${key}-error` : undefined;

  /* The confirmation replaces the form directly. It used to wait for the
   * form's exit animation, and the outgoing form kept showing "Sending..."
   * until that animation finished. */
  if (submitted) {
    return (
      <div
        ref={successRef}
        role="status"
        tabIndex={-1}
        className="flex flex-col items-center justify-center rounded-2xl border border-border-light bg-surface px-8 py-16 text-center outline-none"
      >
        <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-hydra-100">
          <CheckCircle className="h-8 w-8 text-hydra-600" strokeWidth={2} aria-hidden="true" />
        </div>

        <p className="max-w-sm text-lg font-semibold leading-relaxed text-navy">
          Thanks! We&apos;ll call you within 24 hours to get you set up.
        </p>
      </div>
    );
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-5"
    >
      <div>
        <label htmlFor={CLAIM_FIRST_FIELD_ID} className={labelClass}>
          Full name <Required />
        </label>
        <input
          id={CLAIM_FIRST_FIELD_ID}
          type="text"
          autoComplete="name"
          placeholder="John Doe"
          value={form.name}
          onChange={(e) => updateField("name", e.target.value)}
          aria-invalid={!!errors.name}
          aria-describedby={describedBy("name")}
          className={cn(inputBase, errors.name && inputError)}
        />
        <FieldError id="claim-name-error" message={errors.name} />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="claim-phone" className={labelClass}>
            Phone <Required />
          </label>
          <input
            id="claim-phone"
            type="tel"
            autoComplete="tel"
            placeholder="(469) 555-0142"
            value={form.phone}
            onChange={(e) => updateField("phone", e.target.value)}
            aria-invalid={!!errors.phone}
            aria-describedby={describedBy("phone")}
            className={cn(inputBase, errors.phone && inputError)}
          />
          <FieldError id="claim-phone-error" message={errors.phone} />
        </div>

        <div>
          <label htmlFor="claim-email" className={labelClass}>
            Email <Required />
          </label>
          <input
            id="claim-email"
            type="email"
            autoComplete="email"
            placeholder="john@example.com"
            value={form.email}
            onChange={(e) => updateField("email", e.target.value)}
            aria-invalid={!!errors.email}
            aria-describedby={describedBy("email")}
            className={cn(inputBase, errors.email && inputError)}
          />
          <FieldError id="claim-email-error" message={errors.email} />
        </div>
      </div>

      <div>
        <label htmlFor="claim-address" className={labelClass}>
          Service address <Required />
        </label>
        <input
          id="claim-address"
          type="text"
          autoComplete="street-address"
          value={form.address}
          onChange={(e) => updateField("address", e.target.value)}
          aria-invalid={!!errors.address}
          aria-describedby={describedBy("address")}
          className={cn(inputBase, errors.address && inputError)}
        />
        <FieldError id="claim-address-error" message={errors.address} />
      </div>

      <div>
        <label htmlFor="claim-city" className={labelClass}>
          City <Required />
        </label>
        <select
          id="claim-city"
          value={form.city}
          onChange={(e) => updateField("city", e.target.value)}
          aria-invalid={!!errors.city}
          aria-describedby={describedBy("city")}
          className={cn(inputBase, errors.city && inputError)}
        >
          <option value="" disabled>
            Select a city
          </option>
          {CITIES.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <FieldError id="claim-city-error" message={errors.city} />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="claim-pool-size" className={labelClass}>
            Pool size
          </label>
          <select
            id="claim-pool-size"
            value={form.poolSize}
            onChange={(e) => updateField("poolSize", e.target.value)}
            className={inputBase}
          >
            <option value="">Select pool size</option>
            {POOL_SIZES.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="claim-plan" className={labelClass}>
            Plan interested in
          </label>
          <select
            id="claim-plan"
            value={form.plan}
            onChange={(e) => updateField("plan", e.target.value)}
            className={inputBase}
          >
            <option value="">Select a plan</option>
            {PLANS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label htmlFor="claim-notes" className={labelClass}>
          Notes
        </label>
        <textarea
          id="claim-notes"
          rows={4}
          value={form.notes}
          onChange={(e) => updateField("notes", e.target.value)}
          className={cn(inputBase, "resize-none")}
        />
      </div>

      {errors.form && (
        <p role="alert" className="text-xs text-red-500">
          {errors.form}
        </p>
      )}

      <motion.button
        type="submit"
        disabled={submitting}
        whileHover={{ scale: 1.01, y: -1 }}
        whileTap={{ scale: 0.98 }}
        className={cn(
          "inline-flex w-full items-center justify-center gap-2.5 rounded-xl bg-hydra-500 px-7 py-3.5 text-sm font-semibold text-white shadow-lg shadow-hydra-500/25",
          "transition-all duration-200 ease-out",
          "hover:shadow-xl hover:shadow-hydra-500/30",
          "focus-visible:ring-2 focus-visible:ring-hydra-500 focus-visible:ring-offset-2",
          "disabled:cursor-not-allowed disabled:opacity-70"
        )}
      >
        {submitting ? (
          <>
            <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            Sending...
          </>
        ) : (
          <>
            <Gift className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            Claim My 2 Free Months
          </>
        )}
      </motion.button>

      <p className="text-[11px] leading-snug text-slate-light/80 text-center">
        We will never send you any promotional content or marketing messages
        via email or text. Your info is only used to respond to your inquiry.
      </p>
    </form>
  );
}
