"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { contactTopics, type ContactTopic } from "@/lib/contact-topics";

export function ContactForm({ topic }: { topic: ContactTopic }) {
  const { language } = useLanguage();
  const ne = language === "ne";
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "invalid" | "busy" | "error">("idle");
  const [errors, setErrors] = useState<string[]>([]);
  const fieldHelp = {
    name: ne ? "२ देखि १०० अक्षरमा नाम लेख्नुहोस्।" : "Enter a name between 2 and 100 characters.",
    email: ne ? "मान्य इमेल ठेगाना लेख्नुहोस्।" : "Enter a valid email address.",
    topic: ne ? "सूचीबाट विषय छान्नुहोस्।" : "Choose a topic from the list.",
    message: ne ? "१० देखि २००० अक्षरमा सन्देश लेख्नुहोस्।" : "Enter a message between 10 and 2,000 characters.",
  };

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (status === "submitting") return;
    const form = event.currentTarget;
    setStatus("submitting");
    setErrors([]);

    try {
      const response = await fetch("/api/v1/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      if (response.status === 429) {
        setStatus("busy");
        return;
      }
      const body = await response.json();
      if (response.ok && body.success) {
        form.reset();
        setStatus("success");
      } else if (response.status === 400 || response.status === 413) {
        setErrors(Object.keys(body.errors || {}));
        setStatus("invalid");
      } else setStatus("error");
    } catch {
      setStatus("error");
    }
  }

  return (
    <form onSubmit={submit} className="utility-panel grid min-w-0 gap-5 p-4 sm:p-6" aria-busy={status === "submitting"}>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="grid min-w-0 gap-2 text-sm font-semibold">
          {ne ? "नाम" : "Name"}
          <input className="site-field" name="name" autoComplete="name" required minLength={2} maxLength={100} aria-invalid={errors.includes("name")} aria-describedby={errors.includes("name") ? "contact-name-error" : undefined} />
          {errors.includes("name") && <span id="contact-name-error" className="text-accent">{fieldHelp.name}</span>}
        </label>
        <label className="grid min-w-0 gap-2 text-sm font-semibold">
          {ne ? "इमेल" : "Email address"}
          <input className="site-field" type="email" name="email" autoComplete="email" required maxLength={254} aria-invalid={errors.includes("email")} aria-describedby={errors.includes("email") ? "contact-email-error" : undefined} />
          {errors.includes("email") && <span id="contact-email-error" className="text-accent">{fieldHelp.email}</span>}
        </label>
      </div>
      <label className="grid gap-2 text-sm font-semibold">
        {ne ? "विषय" : "Topic"}
        <select className="site-field" name="topic" defaultValue={topic} aria-invalid={errors.includes("topic")} aria-describedby={errors.includes("topic") ? "contact-topic-error" : undefined}>
          {Object.entries(contactTopics).map(([value, label]) => <option key={value} value={value}>{label[language]}</option>)}
        </select>
        {errors.includes("topic") && <span id="contact-topic-error" className="text-accent">{fieldHelp.topic}</span>}
      </label>
      <label className="grid gap-2 text-sm font-semibold">
        {ne ? "सन्देश" : "Message"}
        <textarea className="site-field" name="message" rows={6} required minLength={10} maxLength={2000} aria-invalid={errors.includes("message")} aria-describedby={errors.includes("message") ? "contact-message-error" : undefined} />
        {errors.includes("message") && <span id="contact-message-error" className="text-accent">{fieldHelp.message}</span>}
      </label>
      <div hidden aria-hidden="true"><input name="website" tabIndex={-1} autoComplete="off" aria-label="Website" /></div>
      <p className="text-sm leading-7 text-muted">
        {ne ? "सन्देशको जवाफ दिन तपाईंको इमेल प्रयोग गर्न सकिन्छ। " : "We may use your email address to reply. "}
        <Link href="/privacy-policy" className="text-primary underline underline-offset-4">{ne ? "गोपनीयता नीति" : "Privacy policy"}</Link>
      </p>
      <div className="flex flex-wrap items-center gap-3">
        <button className="btn-primary" type="submit" disabled={status === "submitting"}>
          {status === "submitting" ? (ne ? "पठाउँदै…" : "Sending…") : (ne ? "सन्देश पठाउनुहोस्" : "Send message")}
        </button>
        <p role="status" className="min-w-0 text-sm font-semibold">
          {status === "success" && (ne ? "तपाईंको सन्देश प्राप्त भयो। धन्यवाद।" : "Your message was received. Thank you.")}
          {status === "invalid" && (ne ? "फारमका विवरण सच्याएर फेरि प्रयास गर्नुहोस्।" : "Check the form fields and try again.")}
          {status === "busy" && (ne ? "धेरै अनुरोध भए। केही बेरपछि फेरि प्रयास गर्नुहोस्।" : "Too many submissions. Please try again shortly.")}
          {status === "error" && (ne ? "सन्देश सुरक्षित भएन। फेरि प्रयास गर्नुहोस्।" : "We couldn’t save your message. Please try again.")}
        </p>
      </div>
    </form>
  );
}
