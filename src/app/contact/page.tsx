import { Mail, MapPin, Phone } from "lucide-react";

export default function ContactPage() {
  return (
    <main>
      <section className="border-b border-[var(--line)] bg-[#e8f1fb]">
        <div className="container-page py-12 sm:py-14">
          <h1 className="font-display text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl">
            Contact & support
          </h1>
          <p className="mt-3 max-w-2xl text-[var(--muted)]">
            Write or call. Include your username and the course name so we can find your account.
          </p>
        </div>
      </section>

      <section className="container-page grid gap-4 py-10 sm:grid-cols-3 lg:py-14">
        <div className="surface flex gap-3 p-5">
          <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-[var(--brand)]" />
          <div>
            <p className="font-semibold text-[var(--ink)]">Location</p>
            <p className="mt-1 text-sm text-[var(--muted)]">Phnom Penh, Cambodia</p>
          </div>
        </div>
        <div className="surface flex gap-3 p-5">
          <Mail className="mt-0.5 h-5 w-5 shrink-0 text-[var(--brand)]" />
          <div>
            <p className="font-semibold text-[var(--ink)]">Email</p>
            <a
              href="mailto:lifeskillsinnovationhub@lsih.com"
              className="mt-1 block text-sm text-[var(--brand)] hover:underline"
            >
              lifeskillsinnovationhub@lsih.com
            </a>
          </div>
        </div>
        <div className="surface flex gap-3 p-5">
          <Phone className="mt-0.5 h-5 w-5 shrink-0 text-[var(--brand)]" />
          <div>
            <p className="font-semibold text-[var(--ink)]">Phone</p>
            <a href="tel:+85512345678" className="mt-1 block text-sm text-[var(--muted)]">
              012 345 678
            </a>
          </div>
        </div>
      </section>
    </main>
  );
}
