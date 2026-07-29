"use client";

import { useEffect, useId, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

const INITIAL = {
  fullName: "",
  phone: "",
  email: "",
  vehicleMakeModel: "",
  serviceRequired: "",
  message: "",
};

export default function EstimateModal({
  open,
  onClose,
  title,
  submitLabel,
}) {
  const { t } = useLanguage();
  const copy = t.navbar.estimate;
  const modalTitle = title || copy.title;
  const modalSubmit = submitLabel || copy.submit;
  const titleId = useId();
  const [form, setForm] = useState(INITIAL);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [serverError, setServerError] = useState("");
  const [prevOpen, setPrevOpen] = useState(open);

  if (open !== prevOpen) {
    setPrevOpen(open);
    setForm(INITIAL);
    setErrors({});
    setSubmitting(false);
    setSuccess(false);
    setServerError("");
  }

  useEffect(() => {
    if (!open) return;

    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  if (!open || typeof document === "undefined") return null;

  function updateField(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: "" }));
    setServerError("");
  }

  function validate() {
    const next = {};
    if (!form.fullName.trim()) next.fullName = copy.required;
    if (!form.phone.trim()) next.phone = copy.required;
    if (!form.email.trim()) next.email = copy.required;
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      next.email = copy.invalidEmail;
    }
    if (!form.vehicleMakeModel.trim()) next.vehicleMakeModel = copy.required;
    if (!form.serviceRequired.trim()) next.serviceRequired = copy.required;
    if (!form.message.trim()) next.message = copy.required;
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    setServerError("");

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "consultation",
          fullName: form.fullName.trim(),
          phone: form.phone.trim(),
          email: form.email.trim(),
          vehicleBrand: form.vehicleMakeModel.trim(),
          serviceRequired: form.serviceRequired.trim(),
          message: form.message.trim(),
          category: "Get Estimate",
        }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.ok) {
        setServerError(data?.error || copy.error);
        setSubmitting(false);
        return;
      }
      setForm(INITIAL);
      setErrors({});
      setSuccess(true);
      setSubmitting(false);
    } catch {
      setServerError(copy.error);
      setSubmitting(false);
    }
  }

  const fields = [
    {
      key: "fullName",
      type: "text",
      label: copy.fullName,
      autoComplete: "name",
    },
    {
      key: "phone",
      type: "tel",
      label: copy.phone,
      autoComplete: "tel",
    },
    {
      key: "email",
      type: "email",
      label: copy.email,
      autoComplete: "email",
    },
    {
      key: "vehicleMakeModel",
      type: "text",
      label: copy.vehicleMakeModel,
      autoComplete: "off",
    },
    {
      key: "serviceRequired",
      type: "text",
      label: copy.serviceRequired,
      autoComplete: "off",
    },
  ];

  return createPortal(
    <div
      className="fixed inset-0 z-[100000] flex items-center justify-center bg-black/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby={titleId}
      onClick={(event) => {
        if (event.target === event.currentTarget && !submitting) onClose();
      }}
    >
      <div className="relative max-h-[90vh] w-full max-w-[540px] overflow-y-auto rounded-none border border-[#E5E5E5] bg-white shadow-[0_30px_80px_rgba(0,0,0,0.28)]">
        <div className="relative flex items-center justify-between bg-[#F65F06] px-5 py-4 sm:px-6">
          <h2
            id={titleId}
            className="pe-10 text-[18px] font-bold tracking-[0.5px] text-white uppercase sm:text-[20px]"
          >
            {modalTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="absolute top-3 end-3 inline-flex h-9 w-9 items-center justify-center text-white transition-opacity hover:opacity-80 disabled:opacity-50"
            aria-label={copy.cancel}
          >
            <X className="h-5 w-5" strokeWidth={2.25} />
          </button>
        </div>

        {success ? (
          <div className="px-5 py-12 text-center sm:px-6">
            <p className="text-lg font-bold text-[#F65F06]">{copy.success}</p>
            <p className="mt-2 text-sm text-[#6B7280]">{copy.successHint}</p>
            <button
              type="button"
              onClick={onClose}
              className="mt-6 inline-flex h-11 items-center justify-center rounded-none border border-[#F65F06] bg-[#F65F06] px-5 text-sm font-bold tracking-[0.5px] text-white uppercase transition-colors duration-200 hover:border-[#E83E01] hover:bg-[#E83E01]"
            >
              {copy.close}
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            className="px-5 py-5 sm:px-6 sm:py-6"
            noValidate
          >
            <div className="flex flex-col gap-4">
              {fields.map((field) => (
                <label key={field.key} className="block">
                  <span className="text-sm font-semibold text-[#111111]">
                    {field.label}
                  </span>
                  <input
                    type={field.type}
                    name={field.key}
                    autoComplete={field.autoComplete}
                    value={form[field.key]}
                    onChange={(event) =>
                      updateField(field.key, event.target.value)
                    }
                    className="mt-1.5 w-full rounded-none border border-[#E5E5E5] bg-white px-3 py-2.5 text-[14px] text-[#111111] outline-none transition-colors focus:border-[#F65F06]"
                  />
                  {errors[field.key] ? (
                    <span className="mt-1 block text-xs text-[#F65F06]">
                      {errors[field.key]}
                    </span>
                  ) : null}
                </label>
              ))}

              <label className="block">
                <span className="text-sm font-semibold text-[#111111]">
                  {copy.message}
                </span>
                <textarea
                  name="message"
                  rows={4}
                  value={form.message}
                  onChange={(event) =>
                    updateField("message", event.target.value)
                  }
                  className="mt-1.5 w-full resize-y rounded-none border border-[#E5E5E5] bg-white px-3 py-2.5 text-[14px] text-[#111111] outline-none transition-colors focus:border-[#F65F06]"
                />
                {errors.message ? (
                  <span className="mt-1 block text-xs text-[#F65F06]">
                    {errors.message}
                  </span>
                ) : null}
              </label>
            </div>

            {serverError ? (
              <p className="mt-4 text-sm text-[#F65F06]">{serverError}</p>
            ) : null}

            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting}
                className="inline-flex h-11 items-center justify-center rounded-none border border-[#F65F06] bg-white px-5 text-sm font-bold tracking-[0.5px] text-[#F65F06] uppercase transition-colors duration-200 hover:bg-[#FFF5F0] disabled:opacity-50"
              >
                {copy.cancel}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex h-11 items-center justify-center rounded-none border border-[#F65F06] bg-[#F65F06] px-5 text-sm font-bold tracking-[0.5px] text-white uppercase transition-colors duration-200 hover:border-[#E83E01] hover:bg-[#E83E01] disabled:opacity-50"
              >
                {submitting ? copy.sending : modalSubmit}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>,
    document.body,
  );
}
