"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { motion } from "framer-motion";
import { CalendarCheck, CheckCircle, UserPlus } from "lucide-react";
import { useGoogleReCaptcha } from "react-google-recaptcha-v3";
import { cn } from "@/lib/utils";
import { trackLead } from "@/lib/analytics";

/*
 * Realtor Pool School sign-up form (/realtor-pool-school). Same pipeline
 * as GetQuoteForm and HolidayClaimForm: posts to /api/contact (which
 * verifies reCAPTCHA fail-open and forwards to the Formspree form
 * xbdkpwqr), same double-submit guard, and the same timeout handling as
 * HolidayClaimForm so the button can never stay on "Sending...".
 */

const SOURCE = "realtor-pool-school";

type FormType = "client-referral" | "realtor-signup";

/* Nothing may leave the button on "Sending..." indefinitely. */
const RECAPTCHA_TIMEOUT_MS = 5_000;
const REQUEST_TIMEOUT_MS = 20_000;

/* The request may have reached us before it timed out on this end, so do
 * not tell the realtor it failed outright. */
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

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface FormState {
  clientName: string;
  clientPhone: string;
  clientEmail: string;
  propertyAddress: string;
  city: string;
  moveInDate: string;
  notes: string;
  realtorName: string;
  realtorPhone: string;
  realtorEmail: string;
  brokerage: string;
  areas: string;
}

type ErrorKey =
  | "clientName"
  | "clientPhone"
  | "clientEmail"
  | "propertyAddress"
  | "city"
  | "realtorName"
  | "realtorPhone"
  | "realtorEmail"
  | "form";

type FormErrors = Partial<Record<ErrorKey, string>>;

const initialForm: FormState = {
  clientName: "",
  clientPhone: "",
  clientEmail: "",
  propertyAddress: "",
  city: "",
  moveInDate: "",
  notes: "",
  realtorName: "",
  realtorPhone: "",
  realtorEmail: "",
  brokerage: "",
  areas: "",
};

const inputBase = cn(
  "w-full min-w-0 rounded-xl border border-border-light bg-white px-4 py-3 text-sm text-navy placeholder:text-slate-light/60",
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

const OPTIONS: { value: FormType; label: string }[] = [
  { value: "client-referral", label: "Refer a client" },
  { value: "realtor-signup", label: "Sign me up as a partner" },
];

export function RealtorPoolSchoolForm() {
  const [formType, setFormType] = useState<FormType>("client-referral");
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

  const isReferral = formType === "client-referral";

  // Move focus to the confirmation so keyboard and screen-reader users
  // land on it once the form is replaced.
  useEffect(() => {
    if (submitted) successRef.current?.focus();
  }, [submitted]);

  function switchType(next: FormType) {
    if (next === formType || submitting) return;
    setFormType(next);
    // Errors belong to the fields of the option that was showing.
    setErrors({});
  }

  function updateField<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (key in errors || errors.form) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key as ErrorKey];
        delete next.form;
        return next;
      });
    }
  }

  function validate(): FormErrors {
    const errs: FormErrors = {};

    if (isReferral) {
      if (!form.clientName.trim()) errs.clientName = "Client name is required";
      if (!form.clientPhone.trim()) errs.clientPhone = "Client phone is required";
      if (form.clientEmail.trim() && !EMAIL_RE.test(form.clientEmail.trim())) {
        errs.clientEmail = "Please enter a valid email";
      }
      if (!form.propertyAddress.trim()) errs.propertyAddress = "Property address is required";
      if (!form.city) errs.city = "City is required";
    }

    if (!form.realtorName.trim()) errs.realtorName = "Your name is required";
    if (!form.realtorPhone.trim()) errs.realtorPhone = "Your phone number is required";
    if (!form.realtorEmail.trim()) {
      if (!isReferral) errs.realtorEmail = "Your email is required";
    } else if (!EMAIL_RE.test(form.realtorEmail.trim())) {
      errs.realtorEmail = "Please enter a valid email";
    }

    return errs;
  }

  function buildPayload(): Record<string, string> {
    const payload = buildFields();
    /* Formspree reply-to: the realtor if they gave an email, otherwise (for
     * a referral) the client; left out when there is neither. */
    const replyTo =
      form.realtorEmail.trim() || (isReferral ? form.clientEmail.trim() : "");
    return replyTo ? { _replyto: replyTo, ...payload } : payload;
  }

  function buildFields(): Record<string, string> {
    const realtorName = form.realtorName.trim();
    const realtor = {
      realtor_name: realtorName,
      realtor_phone: form.realtorPhone.trim(),
      realtor_email: form.realtorEmail.trim(),
      brokerage: form.brokerage.trim(),
    };

    if (isReferral) {
      const clientName = form.clientName.trim();
      return {
        _subject: `Realtor Pool School — ${clientName} (referred by ${realtorName})`,
        source: SOURCE,
        form_type: "client-referral",
        client_name: clientName,
        client_phone: form.clientPhone.trim(),
        client_email: form.clientEmail.trim(),
        property_address: form.propertyAddress.trim(),
        city: form.city,
        move_in_date: form.moveInDate,
        notes: form.notes.trim(),
        ...realtor,
      };
    }

    return {
      _subject: `Realtor Partner Sign-up — ${realtorName}`,
      source: SOURCE,
      form_type: "realtor-signup",
      ...realtor,
      areas: form.areas.trim(),
      notes: form.notes.trim(),
    };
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
            "[RealtorPoolSchoolForm] reCAPTCHA unavailable (no provider mounted) — submitting without a token"
          );
        }
      } catch (err) {
        console.error(
          "[RealtorPoolSchoolForm] reCAPTCHA execution failed — submitting without a token:",
          err
        );
      }

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

      try {
        const res = await fetch("/api/contact", {
          method: "POST",
          signal: controller.signal,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ...buildPayload(), recaptchaToken }),
        });

        if (res.ok) {
          // Show the confirmation first, so nothing after this line can
          // keep the realtor from seeing it.
          setSubmitted(true);
          if (!leadTrackedRef.current) {
            leadTrackedRef.current = true;
            try {
              trackLead({ source: "home_quote_form" });
            } catch (err) {
              console.error("[RealtorPoolSchoolForm] trackLead failed:", err);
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
            ? `[RealtorPoolSchoolForm] request to /api/contact timed out after ${REQUEST_TIMEOUT_MS}ms`
            : "[RealtorPoolSchoolForm] request to /api/contact failed:",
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
    [executeRecaptcha, form, formType]
  );

  const describedBy = (key: ErrorKey) => (errors[key] ? `rps-${key}-error` : undefined);

  if (submitted) {
    return (
      <div
        ref={successRef}
        role="status"
        tabIndex={-1}
        className="flex flex-col items-center justify-center rounded-2xl border border-border-light bg-surface px-6 py-16 text-center outline-none sm:px-8"
      >
        <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-hydra-100">
          <CheckCircle className="h-8 w-8 text-hydra-600" strokeWidth={2} aria-hidden="true" />
        </div>

        <p className="max-w-sm text-lg font-semibold leading-relaxed text-navy">
          Thanks! We&apos;ll reach out within 24 hours to get it scheduled.
        </p>
      </div>
    );
  }

  /* One text/tel/email field. Keeps the JSX below readable. */
  function textField(opts: {
    key: keyof FormState & ErrorKey;
    label: string;
    type?: "text" | "tel" | "email";
    autoComplete?: string;
    placeholder?: string;
    required?: boolean;
  }) {
    const { key, label, type = "text", autoComplete, placeholder, required } = opts;
    const id = `rps-${key}`;
    return (
      <div>
        <label htmlFor={id} className={labelClass}>
          {label} {required && <Required />}
        </label>
        <input
          id={id}
          type={type}
          autoComplete={autoComplete}
          placeholder={placeholder}
          value={form[key]}
          onChange={(e) => updateField(key, e.target.value)}
          aria-invalid={!!errors[key]}
          aria-describedby={describedBy(key)}
          className={cn(inputBase, errors[key] && inputError)}
        />
        <FieldError id={`rps-${key}-error`} message={errors[key]} />
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      {/* ---- Option toggle ---- */}
      <div
        role="group"
        aria-label="What would you like to do?"
        className="grid grid-cols-2 gap-1 rounded-xl border border-border-light bg-surface p-1"
      >
        {OPTIONS.map((opt) => {
          const active = formType === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              aria-pressed={active}
              disabled={submitting}
              onClick={() => switchType(opt.value)}
              className={cn(
                "rounded-lg px-3 py-2.5 text-center text-sm font-semibold leading-tight transition-all duration-200",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-hydra-500",
                active
                  ? "bg-white text-hydra-700 shadow-sm"
                  : "text-slate hover:text-navy"
              )}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {/* ---- Client (referral only) ---- */}
      {isReferral && (
        <fieldset className="space-y-5">
          <legend className="sr-only">Client details</legend>

          {textField({ key: "clientName", label: "Client name", autoComplete: "off", required: true })}

          <div className="grid gap-5 sm:grid-cols-2">
            {textField({ key: "clientPhone", label: "Client phone", type: "tel", autoComplete: "off", required: true })}
            {textField({ key: "clientEmail", label: "Client email", type: "email", autoComplete: "off" })}
          </div>

          {textField({ key: "propertyAddress", label: "Property address", autoComplete: "off", required: true })}

          <div className="grid gap-5 sm:grid-cols-2">
            <div>
              <label htmlFor="rps-city" className={labelClass}>
                City <Required />
              </label>
              <select
                id="rps-city"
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
              <FieldError id="rps-city-error" message={errors.city} />
            </div>

            <div>
              <label htmlFor="rps-moveInDate" className={labelClass}>
                Move-in / closing date
              </label>
              <input
                id="rps-moveInDate"
                type="date"
                value={form.moveInDate}
                onChange={(e) => updateField("moveInDate", e.target.value)}
                className={cn(inputBase, "min-h-[2.875rem] appearance-none")}
              />
            </div>
          </div>

          <div>
            <label htmlFor="rps-notes" className={labelClass}>
              Notes
            </label>
            <textarea
              id="rps-notes"
              rows={3}
              value={form.notes}
              onChange={(e) => updateField("notes", e.target.value)}
              className={cn(inputBase, "resize-none")}
            />
          </div>
        </fieldset>
      )}

      {/* ---- Realtor (both options) ---- */}
      <fieldset
        className={cn("space-y-5", isReferral && "border-t border-border-light pt-6")}
      >
        <legend className="sr-only">Your details</legend>

        {textField({ key: "realtorName", label: "Realtor name", autoComplete: "name", required: true })}

        <div className="grid gap-5 sm:grid-cols-2">
          {textField({ key: "realtorPhone", label: "Realtor phone", type: "tel", autoComplete: "tel", required: true })}
          {textField({
            key: "realtorEmail",
            label: "Realtor email",
            type: "email",
            autoComplete: "email",
            required: !isReferral,
          })}
        </div>

        <div>
          <label htmlFor="rps-brokerage" className={labelClass}>
            Brokerage
          </label>
          <input
            id="rps-brokerage"
            type="text"
            autoComplete="organization"
            value={form.brokerage}
            onChange={(e) => updateField("brokerage", e.target.value)}
            className={inputBase}
          />
        </div>

        {!isReferral && (
          <>
            <div>
              <label htmlFor="rps-areas" className={labelClass}>
                Areas you work
              </label>
              <input
                id="rps-areas"
                type="text"
                value={form.areas}
                onChange={(e) => updateField("areas", e.target.value)}
                className={inputBase}
              />
            </div>

            <div>
              <label htmlFor="rps-notes" className={labelClass}>
                Notes
              </label>
              <textarea
                id="rps-notes"
                rows={3}
                value={form.notes}
                onChange={(e) => updateField("notes", e.target.value)}
                className={cn(inputBase, "resize-none")}
              />
            </div>
          </>
        )}
      </fieldset>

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
            <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
            </svg>
            Sending...
          </>
        ) : isReferral ? (
          <>
            <CalendarCheck className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            Book Free Pool School
          </>
        ) : (
          <>
            <UserPlus className="h-4 w-4" strokeWidth={2} aria-hidden="true" />
            Sign Me Up
          </>
        )}
      </motion.button>

      <p className="text-center text-[11px] leading-snug text-slate-light/80">
        We will never send you any promotional content or marketing messages
        via email or text. Your info is only used to respond to your inquiry.
      </p>
    </form>
  );
}
