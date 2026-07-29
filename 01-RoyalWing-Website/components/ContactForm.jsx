"use client";

import { useState } from "react";
import { Send } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";
import PremiumButton from "./PremiumButton";

const INITIAL = {
  name: "",
  email: "",
  phone: "",
  message: "",
};

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

export default function ContactForm({ className = "" }) {
  const { t } = useLanguage();
  const c = t.contact;
  const [form, setForm] = useState(INITIAL);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [statusType, setStatusType] = useState("");

  function updateField(key, value) {
    setForm((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: "" }));
    if (statusMessage) {
      setStatusMessage("");
      setStatusType("");
    }
  }

  function validate() {
    const next = {};
    if (!form.name.trim()) next.name = c.required;
    if (!form.email.trim()) next.email = c.required;
    else if (!isValidEmail(form.email.trim())) next.email = c.invalidEmail;
    if (!form.phone.trim()) next.phone = c.required;
    if (!form.message.trim()) next.message = c.required;
    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    setStatusMessage("");
    setStatusType("");

    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "contact",
          fullName: form.name.trim(),
          name: form.name.trim(),
          phone: form.phone.trim(),
          email: form.email.trim(),
          message: form.message.trim(),
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok || !data?.ok) {
        setStatusType("error");
        setStatusMessage(data?.error || c.error);
        setSubmitting(false);
        return;
      }

      setForm(INITIAL);
      setErrors({});
      setStatusType("success");
      setStatusMessage(c.success);
      setSubmitting(false);
    } catch {
      setStatusType("error");
      setStatusMessage(c.error);
      setSubmitting(false);
    }
  }

  const inputClass =
    "mt-0.5 w-full border-0 border-b border-black bg-transparent py-1.5 text-[14px] text-[#111111] outline-none focus:border-[#F65F06]";
  const errorClass = "mt-1 block text-xs text-[#F65F06]";

  return (
    <form
      className={`mt-5 flex flex-1 flex-col ${className}`.trim()}
      onSubmit={handleSubmit}
      noValidate
    >
      <label className="block">
        <span className="text-sm text-[#9CA3AF]">{c.name}</span>
        <input
          type="text"
          name="name"
          autoComplete="name"
          value={form.name}
          onChange={(e) => updateField("name", e.target.value)}
          className={inputClass}
          aria-invalid={Boolean(errors.name)}
        />
        {errors.name ? <span className={errorClass}>{errors.name}</span> : null}
      </label>

      <label className="mt-4 block">
        <span className="text-sm text-[#9CA3AF]">{c.emailField}</span>
        <input
          type="email"
          name="email"
          autoComplete="email"
          value={form.email}
          onChange={(e) => updateField("email", e.target.value)}
          className={inputClass}
          aria-invalid={Boolean(errors.email)}
        />
        {errors.email ? (
          <span className={errorClass}>{errors.email}</span>
        ) : null}
      </label>

      <label className="mt-4 block">
        <span className="text-sm text-[#9CA3AF]">{c.phoneField}</span>
        <input
          type="tel"
          name="phone"
          autoComplete="tel"
          value={form.phone}
          onChange={(e) => updateField("phone", e.target.value)}
          className={inputClass}
          aria-invalid={Boolean(errors.phone)}
        />
        {errors.phone ? (
          <span className={errorClass}>{errors.phone}</span>
        ) : null}
      </label>

      <label className="mt-4 block">
        <span className="text-sm text-[#9CA3AF]">{c.message}</span>
        <textarea
          name="message"
          rows={1}
          value={form.message}
          onChange={(e) => updateField("message", e.target.value)}
          className={`${inputClass} resize-none`}
          aria-invalid={Boolean(errors.message)}
        />
        {errors.message ? (
          <span className={errorClass}>{errors.message}</span>
        ) : null}
      </label>

      {statusMessage ? (
        <p
          role="status"
          className={`mt-4 text-sm ${
            statusType === "success" ? "text-emerald-700" : "text-[#F65F06]"
          }`}
        >
          {statusMessage}
        </p>
      ) : null}

      <div className="mt-auto pt-6">
        <PremiumButton
          type="submit"
          variant="primary"
          icon={Send}
          className="h-[44px] min-w-[130px] px-8 text-sm font-bold tracking-[1px] uppercase"
          ariaLabel={c.sendAria}
          disabled={submitting}
        >
          {submitting ? c.sending : c.send}
        </PremiumButton>
      </div>
    </form>
  );
}
