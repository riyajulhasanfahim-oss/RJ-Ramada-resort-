import React, { useState } from 'react';
import {
  Phone,
  MessageCircle,
  Mail,
  MapPin,
  Clock,
  Send,
  CheckCircle2,
} from 'lucide-react';
import { useResort } from '../context/ResortConfigContext';
import { buildWhatsAppLink } from '../config/resortConfig';

interface InquiryFormState {
  name: string;
  phone: string;
  email: string;
  topic: string;
  message: string;
}

export function ContactPage() {
  const { settings } = useResort();
  const [form, setForm] = useState<InquiryFormState>({
    name: '',
    phone: '',
    email: '',
    topic: 'Room Availability',
    message: '',
  });
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const whatsappUrl = buildWhatsAppLink(
    `Hello ${settings.brandName}, I have a question about staying in Cox's Bazar.`,
    settings.whatsappNumber
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.phone.trim() || !form.message.trim()) {
      setError('Please enter your name, phone number, and message.');
      return;
    }
    if (form.email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    setError(null);
    setSubmitted(true);
  };

  return (
    <div className="pb-16">
      {/* Header */}
      <section className="bg-[#0A2240] py-14 sm:py-20 text-white">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold tracking-wider text-[#F5B922]">
            Direct Guest Desk
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-5xl font-semibold tracking-tight text-white">
            Contact {settings.brandName}
          </h1>
          <p className="mt-3 max-w-2xl text-sm sm:text-base leading-relaxed text-slate-300">
            Reach our reservation desk by phone, WhatsApp, or message for room inquiries, family
            arrangements, and arrival assistance in {settings.location}.
          </p>
        </div>
      </section>

      {/* Main Content */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Contact Channels */}
          <div className="space-y-5 lg:col-span-5">
            {/* Phone Card */}
            <div className="rounded-2xl border border-slate-200/85 bg-white p-6">
              <div className="flex items-start gap-4">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#0A2240] text-[#F5B922] shrink-0">
                  <Phone className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-lg font-semibold text-[#0A2240]">
                    Phone Reservations
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Speak directly with our front desk for immediate assistance.
                  </p>
                  <a
                    href={settings.phoneHref}
                    className="mt-3 inline-flex min-h-[40px] items-center text-base font-bold text-[#0A2240] underline decoration-[#F5B922] decoration-2 underline-offset-4 hover:text-[#1B4578] tabular-nums"
                  >
                    {settings.phoneDisplay}
                  </a>
                </div>
              </div>
            </div>

            {/* WhatsApp Card */}
            <div className="rounded-2xl border border-slate-200/85 bg-white p-6">
              <div className="flex items-start gap-4">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#16A34A] text-white shrink-0">
                  <MessageCircle className="h-5 w-5" />
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className="font-display text-lg font-semibold text-[#0A2240]">
                    WhatsApp Support
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Message us anytime to confirm dates, request extra bedding, or ask about room
                    availability.
                  </p>
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-3.5 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#16A34A] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#15803D] whitespace-nowrap"
                  >
                    <MessageCircle className="h-4 w-4 shrink-0" />
                    <span>Start WhatsApp Chat</span>
                  </a>
                </div>
              </div>
            </div>

            {/* Email & Location Card */}
            <div className="rounded-2xl border border-slate-200/85 bg-white p-6 space-y-5">
              <div className="flex items-start gap-4">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F3F7FB] text-[#0A2240] shrink-0">
                  <Mail className="h-4 w-4" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-sm font-semibold text-[#0A2240]">Email Desk</h3>
                  <a
                    href={`mailto:${settings.email}`}
                    className="mt-0.5 block text-sm text-slate-600 hover:text-[#0A2240] break-all"
                  >
                    {settings.email}
                  </a>
                </div>
              </div>

              <div className="flex items-start gap-4 border-t border-slate-100 pt-5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F3F7FB] text-[#0A2240] shrink-0">
                  <MapPin className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-[#0A2240]">Location</h3>
                  <p className="mt-0.5 text-sm font-medium text-[#0A2240]">{settings.location}</p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    {settings.locationNote}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-4 border-t border-slate-100 pt-5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F3F7FB] text-[#0A2240] shrink-0">
                  <Clock className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-sm font-semibold text-[#0A2240]">Check-in &amp; Check-out</h3>
                  <p className="mt-0.5 text-sm text-slate-600">
                    Check-in from {settings.checkInTime} · Check-out until {settings.checkOutTime}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Inquiry Form */}
          <div className="lg:col-span-7">
            <div className="rounded-2xl border border-slate-200/85 bg-white p-6 sm:p-8">
              <h2 className="font-display text-2xl font-semibold text-[#0A2240]">
                Send Us A Message
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Share your planned dates or questions and our resort desk will get back to you
                promptly.
              </p>

              {submitted ? (
                <div className="mt-6 rounded-2xl bg-[#F3F7FB] p-6 sm:p-8 text-center space-y-4">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#0A2240] text-[#F5B922]">
                    <CheckCircle2 className="h-6 w-6" />
                  </div>
                  <h3 className="font-display text-xl font-semibold text-[#0A2240]">
                    Thank You, {form.name}
                  </h3>
                  <p className="mx-auto max-w-md text-sm leading-relaxed text-slate-600">
                    Your inquiry regarding <span className="font-semibold text-[#0A2240]">{form.topic}</span>{' '}
                    has been received. For faster confirmation, you can also send this directly to
                    our WhatsApp desk.
                  </p>
                  <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                    <a
                      href={buildWhatsAppLink(
                        `Hello ${settings.brandName}, my name is ${form.name} (${form.phone}). Topic: ${form.topic}. Message: ${form.message}`,
                        settings.whatsappNumber
                      )}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#16A34A] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#15803D]"
                    >
                      <MessageCircle className="h-4 w-4" />
                      <span>Send via WhatsApp</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => {
                        setSubmitted(false);
                        setForm({
                          name: '',
                          phone: '',
                          email: '',
                          topic: 'Room Availability',
                          message: '',
                        });
                      }}
                      className="inline-flex min-h-[44px] items-center rounded-xl border border-slate-300 bg-white px-5 py-2.5 text-sm font-semibold text-[#0A2240] hover:bg-slate-50 cursor-pointer"
                    >
                      Send Another Message
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="mt-6 space-y-5" noValidate>
                  {error && (
                    <div
                      role="alert"
                      className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-800"
                    >
                      {error}
                    </div>
                  )}

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="contact-name"
                        className="mb-1.5 block text-xs font-semibold text-[#0A2240]"
                      >
                        Full Name *
                      </label>
                      <input
                        id="contact-name"
                        type="text"
                        required
                        placeholder="Your full name"
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        className="h-12 w-full rounded-xl border border-slate-200 bg-[#FAFBFD] px-3.5 text-sm text-[#0A2240] focus:border-[#0A2240] focus:bg-white focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="contact-phone"
                        className="mb-1.5 block text-xs font-semibold text-[#0A2240]"
                      >
                        Phone / WhatsApp Number *
                      </label>
                      <input
                        id="contact-phone"
                        type="tel"
                        required
                        placeholder="01XXX-XXXXXX"
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        className="h-12 w-full rounded-xl border border-slate-200 bg-[#FAFBFD] px-3.5 text-sm text-[#0A2240] tabular-nums focus:border-[#0A2240] focus:bg-white focus:outline-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="contact-email"
                        className="mb-1.5 block text-xs font-semibold text-[#0A2240]"
                      >
                        Email Address (Optional)
                      </label>
                      <input
                        id="contact-email"
                        type="email"
                        placeholder="you@example.com"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        className="h-12 w-full rounded-xl border border-slate-200 bg-[#FAFBFD] px-3.5 text-sm text-[#0A2240] focus:border-[#0A2240] focus:bg-white focus:outline-none"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="contact-topic"
                        className="mb-1.5 block text-xs font-semibold text-[#0A2240]"
                      >
                        Inquiry Topic
                      </label>
                      <select
                        id="contact-topic"
                        value={form.topic}
                        onChange={(e) => setForm({ ...form, topic: e.target.value })}
                        className="h-12 w-full rounded-xl border border-slate-200 bg-[#FAFBFD] px-3.5 text-sm text-[#0A2240] focus:border-[#0A2240] focus:bg-white focus:outline-none cursor-pointer"
                      >
                        <option value="Room Availability">Room Availability</option>
                        <option value="Family or Group Stay">Family or Group Stay</option>
                        <option value="Sea View Suite Inquiry">Sea View Suite Inquiry</option>
                        <option value="Existing Reservation">Existing Reservation</option>
                        <option value="General Question">General Question</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="contact-message"
                      className="mb-1.5 block text-xs font-semibold text-[#0A2240]"
                    >
                      Message *
                    </label>
                    <textarea
                      id="contact-message"
                      rows={4}
                      required
                      placeholder="Tell us your preferred dates, number of guests, or any special requests..."
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                      className="w-full rounded-xl border border-slate-200 bg-[#FAFBFD] p-3.5 text-sm text-[#0A2240] focus:border-[#0A2240] focus:bg-white focus:outline-none"
                    />
                  </div>

                  <button
                    type="submit"
                    className="inline-flex min-h-[48px] w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-[#0A2240] px-7 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#11325B] active:scale-[0.98] cursor-pointer"
                  >
                    <Send className="h-4 w-4 text-[#F5B922] shrink-0" />
                    <span>Send Inquiry</span>
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
