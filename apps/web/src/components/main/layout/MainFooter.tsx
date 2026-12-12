import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  ArrowRight,
  ArrowUp,
  ArrowUpRight,
  BadgeCheck,
  Clock,
  Factory,
  FlaskConical,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Truck,
} from "lucide-react";
import {
  buildWhatsAppLink,
  type CategoryDto,
  type CompanyIdentitySettings,
  type NavigationItemDto,
} from "@devashish/shared";
import { HouseCrest } from "./HouseCrest";

function telHref(phone: string) {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

function mapsLink(brandName: string, address: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
    `${brandName}, ${address}`,
  )}`;
}

const TRUST_POINTS = [
  { icon: Factory, label: "In-house manufacturing" },
  { icon: FlaskConical, label: "Custom fragrance R&D" },
  { icon: Truck, label: "Pan-India bulk dispatch" },
  { icon: BadgeCheck, label: "Batch-consistent quality" },
];

function FooterHeading({ children }: { children: ReactNode }) {
  return (
    <h3 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-champagne-soft">
      <span aria-hidden="true" className="h-px w-4 bg-champagne" />
      {children}
    </h3>
  );
}

const linkClass =
  "group inline-flex min-h-9 items-center gap-1.5 text-surface/70 transition-colors hover:text-surface";

function LinkArrow() {
  return (
    <ArrowRight
      aria-hidden="true"
      className="h-3.5 w-3.5 -translate-x-1 text-champagne-soft opacity-0 transition-all duration-200 group-hover:translate-x-0 group-hover:opacity-100"
    />
  );
}

export function MainFooter({
  identity,
  navItems,
  categories = [],
}: {
  identity: CompanyIdentitySettings;
  navItems: NavigationItemDto[];
  categories?: CategoryDto[];
}) {
  const brandName = identity.business_name ?? "Devashish Perfumery House";
  const whatsappHref = buildWhatsAppLink(identity.whatsapp);
  const established = identity.established_year ?? 2002;
  const year = new Date().getFullYear();

  const units = [
    { label: "Machal Unit", address: identity.machal_address },
    { label: "Palda Unit", address: identity.palda_address },
  ].filter((u): u is { label: string; address: string } => Boolean(u.address));

  const exploreItems = navItems.filter(
    (item) => item.href.replace(/\/+$/, "") !== "/industries",
  );
  const topCategories = categories
    .filter((c) => !c.parentId && c.isActive)
    .slice(0, 6);

  return (
    <>
      <footer className="relative overflow-hidden bg-indigo-deep text-surface">
        {/* Ambient background */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            backgroundImage:
              "radial-gradient(48rem 24rem at 100% 0%, rgba(140,109,63,0.22), transparent 60%), radial-gradient(36rem 20rem at 0% 100%, rgba(255,255,255,0.05), transparent 60%)",
          }}
        />
        <div
          aria-hidden="true"
          className="dot-grid pointer-events-none absolute inset-0 opacity-40 [mask-image:linear-gradient(to_bottom,black,transparent_70%)]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-champagne to-transparent"
        />

        <div className="section-container relative">
          {/* CTA band */}
          <div className="border-b border-white/10 py-12 lg:py-14">
            <div className="flex flex-col gap-8 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-2xl">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-champagne-soft/80">
                  Bulk &amp; private-label orders
                </p>
                <h2 className="mt-3 text-2xl font-bold text-surface sm:text-3xl lg:text-[2.1rem]">
                  Need a fragrance that sells your product?
                </h2>
                <p className="mt-3 text-sm leading-relaxed text-surface/65 sm:text-base">
                  Share your application and volume &mdash; our desk replies
                  with samples and pricing within one working day.
                </p>
              </div>
              <div className="flex flex-col gap-3 sm:flex-row lg:shrink-0">
                <Link
                  to="/enquiry"
                  className="group inline-flex h-12 items-center justify-center gap-2 rounded-full bg-champagne px-6 text-sm font-semibold text-surface shadow-lg shadow-black/20 transition-colors hover:bg-champagne-hover"
                >
                  Request a Bulk Quote
                  <ArrowRight
                    aria-hidden="true"
                    className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                  />
                </Link>
                {whatsappHref ? (
                  <a
                    href={whatsappHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-full border border-white/20 bg-white/[0.04] px-6 text-sm font-semibold text-surface backdrop-blur-sm transition-colors hover:border-champagne-soft/60 hover:bg-white/[0.08]"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    WhatsApp Us
                  </a>
                ) : null}
              </div>
            </div>

            <ul className="mt-10 grid grid-cols-2 gap-3 lg:grid-cols-4">
              {TRUST_POINTS.map(({ icon: Icon, label }) => (
                <li
                  key={label}
                  className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 text-xs font-medium text-surface/80 sm:text-sm"
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-champagne/20 text-champagne-soft">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  {label}
                </li>
              ))}
            </ul>
          </div>

          {/* Main grid */}
          <div className="grid grid-cols-1 gap-12 py-14 sm:grid-cols-2 lg:grid-cols-12 lg:gap-8">
            {/* Brand */}
            <div className="space-y-6 sm:col-span-2 lg:col-span-4 lg:pr-6">
              <Link to="/" className="inline-flex items-center gap-3">
                <HouseCrest />
                <span className="flex flex-col leading-tight">
                  <span className="text-lg font-semibold text-surface">
                    {brandName}
                  </span>
                  <span className="text-xs uppercase tracking-wide text-champagne-soft/80">
                    Est. {established} &middot; Indore (M.P.)
                  </span>
                </span>
              </Link>
              <p className="max-w-sm text-sm leading-relaxed text-surface/65">
                Industrial fragrance manufacturing &amp; bulk aromatic compound
                supply for agarbatti, dhoop, soap, phenyl and home-care brands.
              </p>
              <div className="flex items-center gap-4 rounded-xl border border-white/10 bg-white/[0.03] p-4">
                <span className="text-3xl font-bold tabular-nums text-champagne-soft">
                  {Math.max(year - established, 1)}+
                </span>
                <span className="text-xs leading-snug text-surface/65">
                  years crafting fragrances
                  <br />
                  for India&rsquo;s leading makers
                </span>
              </div>
            </div>

            {/* Explore */}
            <nav aria-label="Footer navigation" className="lg:col-span-2">
              <FooterHeading>Explore</FooterHeading>
              <ul className="mt-4 grid grid-cols-2 gap-x-4 text-sm sm:grid-cols-1">
                {exploreItems.map((item) => (
                  <li key={item.id}>
                    <Link to={item.href} className={linkClass}>
                      {item.label}
                      <LinkArrow />
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            {/* Products */}
            <nav aria-label="Product categories" className="lg:col-span-2">
              <FooterHeading>Products</FooterHeading>
              <ul className="mt-4 grid grid-cols-2 gap-x-4 text-sm sm:grid-cols-1">
                {topCategories.map((cat) => (
                  <li key={cat.id}>
                    <Link
                      to={`/products?category=${encodeURIComponent(cat.slug)}`}
                      className={linkClass}
                    >
                      {cat.name}
                      <LinkArrow />
                    </Link>
                  </li>
                ))}
                <li>
                  <Link
                    to="/products"
                    className="group inline-flex min-h-9 items-center gap-1.5 font-semibold text-champagne-soft transition-colors hover:text-surface"
                  >
                    View all products
                    <ArrowRight
                      aria-hidden="true"
                      className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                    />
                  </Link>
                </li>
              </ul>
            </nav>

            {/* Contact & visit */}
            <div className="sm:col-span-2 lg:col-span-4">
              <FooterHeading>Get in Touch</FooterHeading>
              <ul className="mt-4 space-y-2 text-sm">
                {identity.phone ? (
                  <li>
                    <a
                      href={telHref(identity.phone)}
                      className="group flex items-center gap-3 rounded-lg py-1.5 text-surface/75 transition-colors hover:text-surface"
                    >
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/15 text-champagne-soft transition-colors group-hover:border-champagne-soft/60">
                        <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      <span className="tabular-nums">{identity.phone}</span>
                    </a>
                  </li>
                ) : null}
                {identity.primary_email ? (
                  <li>
                    <a
                      href={`mailto:${identity.primary_email}`}
                      className="group flex items-center gap-3 rounded-lg py-1.5 text-surface/75 transition-colors hover:text-surface"
                    >
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/15 text-champagne-soft transition-colors group-hover:border-champagne-soft/60">
                        <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                      <span className="break-all">
                        {identity.primary_email}
                      </span>
                    </a>
                  </li>
                ) : null}
                {identity.working_hours ? (
                  <li className="flex items-center gap-3 py-1.5 text-surface/75">
                    <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full border border-white/15 text-champagne-soft">
                      <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                    {identity.working_hours}
                  </li>
                ) : null}
                <li>
                  <Link
                    to="/contact"
                    className="group inline-flex min-h-9 items-center gap-1.5 font-semibold text-champagne-soft transition-colors hover:text-surface"
                  >
                    Contact &amp; visit us
                    <ArrowRight
                      aria-hidden="true"
                      className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                    />
                  </Link>
                </li>
              </ul>

              {units.length > 0 ? (
                <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
                  {units.map((unit) => (
                    <a
                      key={unit.label}
                      href={mapsLink(brandName, unit.address)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group block rounded-xl border border-white/10 bg-white/[0.03] p-4 transition-colors hover:border-champagne-soft/40 hover:bg-white/[0.06]"
                    >
                      <span className="flex items-center justify-between gap-2 text-xs font-semibold uppercase tracking-wide text-champagne-soft">
                        <span className="inline-flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                          {unit.label}
                        </span>
                        <ArrowUpRight
                          aria-hidden="true"
                          className="h-3.5 w-3.5 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                        />
                      </span>
                      <span className="mt-2 block text-xs leading-relaxed text-surface/65">
                        {unit.address}
                      </span>
                      <span className="sr-only"> (opens Google Maps)</span>
                    </a>
                  ))}
                </div>
              ) : null}
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="relative border-t border-white/10 bg-black/20">
          <div className="section-container flex flex-col gap-3 py-5 text-xs text-surface/55 md:flex-row md:items-center md:justify-between">
            <p>
              &copy; {year} {brandName}, Indore (M.P.). All rights reserved.
            </p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1 [&>a]:inline-flex [&>a]:min-h-9 [&>a]:items-center">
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
              <a
                href="#top"
                onClick={(e) => {
                  e.preventDefault();
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
                className="gap-1.5 hover:text-surface"
              >
                Back to top
                <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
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
