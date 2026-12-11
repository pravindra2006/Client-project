import { Link } from "react-router-dom";
import {
  ArrowUpRight,
  Clock,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
} from "lucide-react";
import {
  buildWhatsAppLink,
  type CompanyIdentitySettings,
  type NavigationItemDto,
} from "@devashish/shared";
import { HouseCrest } from "./HouseCrest";

function telHref(phone: string) {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

export function MainFooter({
  identity,
  navItems,
}: {
  identity: CompanyIdentitySettings;
  navItems: NavigationItemDto[];
}) {
  const brandName = identity.business_name ?? "Devashish Perfumery House";
  const whatsappHref = buildWhatsAppLink(identity.whatsapp);
  const address = identity.machal_address;
  const mapsHref = address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
        `${brandName}, ${address}`,
      )}`
    : null;
  const year = new Date().getFullYear();

  return (
    <>
      <footer className="relative border-t border-border-subtle bg-charcoal text-surface">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-champagne/70 to-transparent"
        />
        <div className="section-container pt-14 pb-8">
          <div className="grid grid-cols-1 gap-12 sm:grid-cols-2 lg:grid-cols-12 lg:gap-10">
            {/* Brand */}
            <div className="space-y-5 sm:col-span-2 lg:col-span-4">
              <Link to="/" className="inline-flex items-center gap-3">
                <HouseCrest />
                <span className="flex flex-col leading-tight">
                  <span className="text-lg font-semibold text-surface">
                    {brandName}
                  </span>
                  <span className="text-xs uppercase tracking-wide text-champagne-soft/85">
                    Est. {identity.established_year ?? 2002} &middot; Indore
                    (M.P.)
                  </span>
                </span>
              </Link>
              <p className="max-w-sm text-sm leading-relaxed text-surface/70">
                Industrial fragrance manufacturing &amp; bulk aromatic compound
                supply for agarbatti, dhoop, soap, phenyl and home-care brands.
              </p>
              <div className="flex flex-wrap gap-2">
                {identity.phone ? (
                  <a
                    href={telHref(identity.phone)}
                    className="inline-flex h-10 items-center gap-2 rounded-full border border-surface/20 px-4 text-xs font-semibold text-surface transition-colors hover:border-champagne-soft hover:text-champagne-soft"
                  >
                    <Phone className="h-4 w-4" aria-hidden="true" />
                    Call
                  </a>
                ) : null}
                {whatsappHref ? (
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-10 items-center gap-2 rounded-full border border-surface/20 px-4 text-xs font-semibold text-surface transition-colors hover:border-champagne-soft hover:text-champagne-soft"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    WhatsApp
                  </a>
                ) : null}
                {identity.primary_email ? (
                  <a
                    href={`mailto:${identity.primary_email}`}
                    className="inline-flex h-10 items-center gap-2 rounded-full border border-surface/20 px-4 text-xs font-semibold text-surface transition-colors hover:border-champagne-soft hover:text-champagne-soft"
                  >
                    <Mail className="h-4 w-4" aria-hidden="true" />
                    Email
                  </a>
                ) : null}
              </div>
            </div>

            {/* Explore */}
            <nav aria-label="Footer navigation" className="lg:col-span-2">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-champagne-soft">
                Explore
              </h3>
              <ul className="mt-4 grid grid-cols-2 gap-x-4 sm:grid-cols-1 text-sm text-surface/75">
                {navItems
                  .filter(
                    (item) => item.href.replace(/\/+$/, "") !== "/industries",
                  )
                  .map((item) => (
                    <li key={item.id}>
                      <Link
                        to={item.href}
                        className="inline-flex min-h-9 items-center transition-colors hover:text-champagne-soft"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
              </ul>
            </nav>

            {/* Visit */}
            <div className="lg:col-span-3">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-champagne-soft">
                Visit Our Unit
              </h3>
              {address ? (
                <div className="mt-4 space-y-3">
                  <p className="flex items-start gap-2.5 text-sm leading-relaxed text-surface/75">
                    <MapPin
                      className="mt-0.5 h-4 w-4 shrink-0 text-champagne-soft"
                      aria-hidden="true"
                    />
                    <span>{address}</span>
                  </p>
                  {mapsHref ? (
                    <a
                      href={mapsHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-9 items-center gap-1 pl-6.5 text-xs font-semibold text-champagne-soft hover:text-surface"
                    >
                      Get Directions
                      <ArrowUpRight
                        className="h-3.5 w-3.5"
                        aria-hidden="true"
                      />
                    </a>
                  ) : null}
                </div>
              ) : null}
            </div>

            {/* Contact */}
            <div className="lg:col-span-3">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-champagne-soft">
                Contact &amp; Hours
              </h3>
              <ul className="mt-4 space-y-3 text-sm text-surface/75">
                {identity.phone ? (
                  <li>
                    <a
                      href={telHref(identity.phone)}
                      className="inline-flex items-center gap-2.5 transition-colors hover:text-champagne-soft"
                    >
                      <Phone
                        className="h-4 w-4 shrink-0 text-champagne-soft"
                        aria-hidden="true"
                      />
                      <span className="tabular-nums">{identity.phone}</span>
                    </a>
                  </li>
                ) : null}
                {identity.primary_email ? (
                  <li>
                    <a
                      href={`mailto:${identity.primary_email}`}
                      className="inline-flex items-start gap-2.5 break-all transition-colors hover:text-champagne-soft"
                    >
                      <Mail
                        className="mt-0.5 h-4 w-4 shrink-0 text-champagne-soft"
                        aria-hidden="true"
                      />
                      {identity.primary_email}
                    </a>
                  </li>
                ) : null}
                {identity.working_hours ? (
                  <li className="flex items-start gap-2.5">
                    <Clock
                      className="mt-0.5 h-4 w-4 shrink-0 text-champagne-soft"
                      aria-hidden="true"
                    />
                    {identity.working_hours}
                  </li>
                ) : null}
              </ul>
            </div>
          </div>

          <div className="mt-12 flex flex-col gap-4 border-t border-surface/15 pt-6 text-xs text-surface/60 md:flex-row md:items-center md:justify-between">
            <p>
              &copy; {year} {brandName}, Indore (M.P.). All rights reserved.
            </p>
            <div className="flex flex-wrap gap-x-5 gap-y-1 [&>a]:inline-flex [&>a]:min-h-9 [&>a]:items-center">
              <Link
                to="/consultancy"
                className="font-semibold text-champagne-soft hover:text-surface"
              >
                Vendor Directory &amp; Consultancy
              </Link>
              <Link to="/login" className="hover:text-surface">
                Partner Login
              </Link>
              <Link to="/admin" className="hover:text-surface">
                Staff Portal
              </Link>
            </div>
          </div>
        </div>
      </footer>

      {whatsappHref ? (
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Chat with our B2B desk on WhatsApp"
          className="fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-4 z-30 inline-flex items-center gap-2 rounded-full bg-champagne p-3 text-xs font-semibold text-surface shadow-lg hover:bg-champagne-hover transition-colors 2xl:px-4"
        >
          <MessageCircle className="h-5 w-5" aria-hidden="true" />
          {/* Label only where the page has wide side margins, so the button
              does not cover content on laptops and tablets. */}
          <span className="hidden 2xl:inline">WhatsApp B2B Desk</span>
        </a>
      ) : null}
    </>
  );
}
