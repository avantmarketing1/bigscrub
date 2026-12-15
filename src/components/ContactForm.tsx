import React, { useState } from 'react';
import TurnstileWidget from './TurnstileWidget';

const TOPICS = [
  'Rainforest Regeneration & Property Planning',
  'Council VMP / Koala Plan (KPoM) Consulting',
  'Big Scrub Species or Photo Correction',
  'Trail Condition Alert or Reserve Update',
  'Community Sighting or Media Enquiry',
  'General Question',
];

export default function ContactForm() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [topic, setTopic] = useState(TOPICS[0]);
  const [postcode, setPostcode] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState(''); // honeypot
  const [turnstileToken, setTurnstileToken] = useState('');
  const [turnstileReset, setTurnstileReset] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setBusy(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name,
          email,
          topic,
          postcode,
          message,
          website,
          'cf-turnstile-response': turnstileToken,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as { ok?: boolean; message?: string; error?: string };
      if (!res.ok) {
        setError(data.error || 'Could not send your message right now. Please try again.');
        return;
      }
      setSuccess(data.message || 'Thanks for reaching out! Your message has been sent.');
      setName('');
      setEmail('');
      setPostcode('');
      setMessage('');
    } catch {
      setError('Network error while sending your message. Please try again.');
    } finally {
      setBusy(false);
      setTurnstileReset((n) => n + 1);
    }
  }

  return (
    <div className="rounded-2xl bg-white border border-mist-200 p-6 sm:p-8 shadow-sm">
      <h2 className="font-serif text-2xl font-bold text-canopy-900">Send Us a Message</h2>
      <p className="mt-1.5 text-sm text-ink-500">
        Questions about Big Scrub flora &amp; fauna, trail updates, land regeneration, or Council VMPs? Drop us a note below and Luke from Field to Forest Farm (Koonorigan NSW) will reply directly.
      </p>

      {success ? (
        <div className="mt-6 rounded-xl bg-emerald-50 border border-emerald-300 p-5 space-y-3">
          <p className="text-sm font-semibold text-canopy-900">{success}</p>
          <button
            type="button"
            onClick={() => setSuccess('')}
            className="text-xs font-bold text-canopy-800 hover:underline"
          >
            Send another message &rarr;
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {/* Hidden honeypot */}
          <div className="hidden" aria-hidden="true">
            <label htmlFor="contact-website">Website</label>
            <input
              id="contact-website"
              type="text"
              tabIndex={-1}
              autoComplete="off"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="contact-name" className="block text-xs font-semibold uppercase tracking-wider text-ink-500 mb-1.5">
                Your Name *
              </label>
              <input
                id="contact-name"
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Sarah Mitchell"
                className="w-full px-3.5 py-2.5 rounded-xl border border-mist-200 bg-mist-50/70 text-sm focus:outline-none focus:ring-2 focus:ring-canopy-600"
              />
            </div>

            <div>
              <label htmlFor="contact-email" className="block text-xs font-semibold uppercase tracking-wider text-ink-500 mb-1.5">
                Email Address *
              </label>
              <input
                id="contact-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-mist-200 bg-mist-50/70 text-sm focus:outline-none focus:ring-2 focus:ring-canopy-600"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="contact-topic" className="block text-xs font-semibold uppercase tracking-wider text-ink-500 mb-1.5">
                Topic
              </label>
              <select
                id="contact-topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-mist-200 bg-mist-50/70 text-sm focus:outline-none focus:ring-2 focus:ring-canopy-600"
              >
                {TOPICS.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="contact-postcode" className="block text-xs font-semibold uppercase tracking-wider text-ink-500 mb-1.5">
                Suburb / Postcode (Optional)
              </label>
              <input
                id="contact-postcode"
                type="text"
                value={postcode}
                onChange={(e) => setPostcode(e.target.value)}
                placeholder="e.g. Clunes 2480 / Alstonville"
                className="w-full px-3.5 py-2.5 rounded-xl border border-mist-200 bg-mist-50/70 text-sm focus:outline-none focus:ring-2 focus:ring-canopy-600"
              />
            </div>
          </div>

          <div>
            <label htmlFor="contact-message" className="block text-xs font-semibold uppercase tracking-wider text-ink-500 mb-1.5">
              Message *
            </label>
            <textarea
              id="contact-message"
              required
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Tell us about your property, Lot/DP, species question, or trail update..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-mist-200 bg-mist-50/70 text-sm focus:outline-none focus:ring-2 focus:ring-canopy-600"
            />
          </div>

          <div>
            <TurnstileWidget
              action="contact"
              theme="auto"
              onToken={setTurnstileToken}
              resetCounter={turnstileReset}
            />
          </div>

          {error && (
            <div className="rounded-xl bg-rose-50 border border-rose-300 px-4 py-3 text-sm text-rose-800">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-canopy-800 hover:bg-canopy-900 dark:bg-fern-500 dark:hover:bg-fern-400 text-white dark:text-canopy-950 text-sm font-bold shadow-sm transition-colors disabled:opacity-60"
          >
            {busy ? 'Sending Message...' : 'Send Message'}
          </button>
        </form>
      )}
    </div>
  );
}
