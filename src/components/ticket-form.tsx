"use client";

import { useState } from "react";

import { getTicketEndpoint } from "@/lib/api";
import {
  CATEGORY_OPTIONS,
  PRIORITY_OPTIONS,
  PROPERTY_ADDRESS,
  UNIT_OPTIONS,
} from "@/lib/constants";
import type { TicketFormErrors } from "@/lib/tickets";

type SubmissionState = {
  ticketNumber: string;
  message: string;
  emailStatus: string;
};

const initialValues = {
  tenantName: "",
  tenantEmail: "",
  tenantPhone: "",
  propertyUnit: "",
  subject: "",
  category: "",
  priority: "",
  description: "",
  accessInstructions: "",
  permissionToEnter: "",
};

function InputMessage({
  message,
  tone = "muted",
}: {
  message?: string;
  tone?: "muted" | "error";
}) {
  if (!message) {
    return null;
  }

  return (
    <p className={tone === "error" ? "text-sm text-danger" : "text-sm text-muted"}>
      {message}
    </p>
  );
}

function Field({
  label,
  htmlFor,
  required,
  error,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  required?: boolean;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="flex flex-col gap-2" htmlFor={htmlFor}>
      <span className="text-sm font-medium text-slate-700">
        {label}
        {required ? <span className="text-danger"> *</span> : null}
      </span>
      {children}
      <InputMessage message={error || hint} tone={error ? "error" : "muted"} />
    </label>
  );
}

function getBaseInputClasses(hasError: boolean) {
  return [
    "w-full rounded-xl border bg-white px-4 py-3 text-[15px] text-slate-900 transition",
    "placeholder:text-slate-400",
    hasError ? "border-danger" : "border-border",
  ].join(" ");
}

export function TicketForm() {
  const [errors, setErrors] = useState<TicketFormErrors>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [submissionState, setSubmissionState] = useState<SubmissionState | null>(
    null
  );
  const [values, setValues] = useState(initialValues);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setErrors({});
    setRequestError(null);
    setSubmissionState(null);

    try {
      const form = event.currentTarget;
      const formData = new FormData(form);

      const response = await fetch(getTicketEndpoint(), {
        method: "POST",
        body: formData,
      });

      const result = (await response.json()) as {
        error?: string;
        fieldErrors?: TicketFormErrors;
        ticketNumber?: string;
        notification?: { delivered: boolean; reason: string | null };
        confirmation?: { delivered: boolean; reason: string | null };
      };

      if (!response.ok) {
        setErrors(result.fieldErrors || {});
        setRequestError(result.error || "Please review the form and try again.");
        return;
      }

      form.reset();
      setValues(initialValues);

      setSubmissionState({
        ticketNumber: result.ticketNumber || "",
        message: "Your maintenance request has been submitted.",
        emailStatus:
          result.notification?.delivered === true
            ? "A notification email was sent to management."
            : "The request was saved. Email delivery is not configured yet in this environment.",
      });
    } catch {
      setRequestError(
        "Unable to submit the request right now. Please try again in a moment."
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  function handleValueChange(
    event: React.ChangeEvent<
      HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
    >
  ) {
    const { name, value } = event.target;

    setValues((current) => ({
      ...current,
      [name]: value,
    }));
  }

  return (
    <div className="rounded-[28px] border border-border bg-card shadow-[0_16px_40px_rgba(16,24,40,0.08)]">
      <div className="border-b border-slate-200 px-6 py-5 sm:px-8">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
          Resident Portal
        </p>
        <h2 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
          Maintenance Request
        </h2>
        <p className="mt-2 text-base font-medium text-slate-700">{PROPERTY_ADDRESS}</p>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-muted">
          Submit a maintenance request for Unit A or Unit B and we&apos;ll follow
          up as soon as possible.
        </p>
      </div>

      {submissionState ? (
        <div className="border-b border-emerald-200 bg-emerald-50 px-6 py-5 sm:px-8">
          <p className="text-sm font-semibold text-success">
            {submissionState.message}
          </p>
          <p className="mt-1 text-sm text-slate-700">
            Reference number:{" "}
            <span className="font-semibold">{submissionState.ticketNumber}</span>
          </p>
          <p className="mt-1 text-sm text-slate-700">
            {submissionState.emailStatus}
          </p>
        </div>
      ) : null}

      {requestError ? (
        <div className="border-b border-rose-200 bg-rose-50 px-6 py-4 text-sm text-rose-700 sm:px-8">
          {requestError}
        </div>
      ) : null}

      <form className="px-6 py-6 sm:px-8" onSubmit={handleSubmit}>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field
            label="Tenant full name"
            htmlFor="tenantName"
            required
            error={errors.tenantName}
          >
            <input
              id="tenantName"
              name="tenantName"
              value={values.tenantName}
              onChange={handleValueChange}
              className={getBaseInputClasses(Boolean(errors.tenantName))}
              autoComplete="name"
              required
            />
          </Field>

          <Field
            label="Tenant email"
            htmlFor="tenantEmail"
            required
            error={errors.tenantEmail}
          >
            <input
              id="tenantEmail"
              name="tenantEmail"
              type="email"
              value={values.tenantEmail}
              onChange={handleValueChange}
              className={getBaseInputClasses(Boolean(errors.tenantEmail))}
              autoComplete="email"
              required
            />
          </Field>

          <Field
            label="Phone number"
            htmlFor="tenantPhone"
            required
            error={errors.tenantPhone}
          >
            <input
              id="tenantPhone"
              name="tenantPhone"
              type="tel"
              value={values.tenantPhone}
              onChange={handleValueChange}
              className={getBaseInputClasses(Boolean(errors.tenantPhone))}
              autoComplete="tel"
              required
            />
          </Field>

          <Field
            label="Unit"
            htmlFor="propertyUnit"
            required
            error={errors.propertyUnit}
          >
            <select
              id="propertyUnit"
              name="propertyUnit"
              value={values.propertyUnit}
              onChange={handleValueChange}
              className={getBaseInputClasses(Boolean(errors.propertyUnit))}
              required
            >
              <option value="">Select your unit</option>
              {UNIT_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </Field>

          <Field label="Subject" htmlFor="subject" required error={errors.subject}>
            <input
              id="subject"
              name="subject"
              value={values.subject}
              onChange={handleValueChange}
              className={getBaseInputClasses(Boolean(errors.subject))}
              required
            />
          </Field>

          <Field
            label="Category"
            htmlFor="category"
            required
            error={errors.category}
          >
            <select
              id="category"
              name="category"
              value={values.category}
              onChange={handleValueChange}
              className={getBaseInputClasses(Boolean(errors.category))}
              required
            >
              <option value="">Select a category</option>
              {CATEGORY_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </Field>

          <Field
            label="Priority"
            htmlFor="priority"
            required
            error={errors.priority}
          >
            <select
              id="priority"
              name="priority"
              value={values.priority}
              onChange={handleValueChange}
              className={getBaseInputClasses(Boolean(errors.priority))}
              required
            >
              <option value="">Select priority</option>
              {PRIORITY_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </Field>

          <Field
            label="Permission to enter"
            htmlFor="permissionToEnter"
            required
            error={errors.permissionToEnter}
          >
            <select
              id="permissionToEnter"
              name="permissionToEnter"
              value={values.permissionToEnter}
              onChange={handleValueChange}
              className={getBaseInputClasses(Boolean(errors.permissionToEnter))}
              required
            >
              <option value="">Select an option</option>
              <option value="yes">Yes, maintenance may enter</option>
              <option value="no">No, please contact me first</option>
            </select>
          </Field>
        </div>

        <div className="mt-5 grid gap-5">
          <Field
            label="Description / message"
            htmlFor="description"
            required
            error={errors.description}
          >
            <textarea
              id="description"
              name="description"
              value={values.description}
              onChange={handleValueChange}
              className={getBaseInputClasses(Boolean(errors.description))}
              rows={6}
              required
            />
          </Field>

          <Field
            label="Access instructions"
            htmlFor="accessInstructions"
            error={errors.accessInstructions}
            hint="Optional: gate code, pet instructions, or preferred entry details."
          >
            <textarea
              id="accessInstructions"
              name="accessInstructions"
              value={values.accessInstructions}
              onChange={handleValueChange}
              className={getBaseInputClasses(Boolean(errors.accessInstructions))}
              rows={4}
            />
          </Field>

          <Field
            label="Photo or file attachment"
            htmlFor="attachment"
            error={errors.attachment}
            hint="Optional. JPG, PNG, WEBP, or PDF up to 5 MB."
          >
            <input
              id="attachment"
              name="attachment"
              type="file"
              accept=".jpg,.jpeg,.png,.webp,.pdf"
              className={getBaseInputClasses(Boolean(errors.attachment))}
            />
          </Field>
        </div>

        <div className="mt-8 flex flex-col gap-3 border-t border-slate-200 pt-6 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm leading-6 text-muted">
            Emergency issues should still be reported by phone if immediate help
            is needed.
          </p>
          <button
            type="submit"
            disabled={isSubmitting}
            className="inline-flex min-w-40 items-center justify-center rounded-xl bg-accent px-5 py-3 text-sm font-semibold text-white transition hover:bg-[#284866] disabled:cursor-not-allowed disabled:opacity-70"
          >
            {isSubmitting ? "Submitting..." : "Submit request"}
          </button>
        </div>
      </form>
    </div>
  );
}
