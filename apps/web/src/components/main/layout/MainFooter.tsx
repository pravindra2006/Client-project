import { Link } from "react-router-dom";
import { Clock, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import {
  buildWhatsAppLink,
  type CompanyIdentitySettings,
  type NavigationItemDto,
} from "@devashish/shared";

export function MainFooter({
  identity,
  navItems,
}: {
  identity: CompanyIdentitySettings;
  navItems: NavigationItemDto[];
}) {
  const brandName = identity.business_name ?? "Devashish Perfumery House";
  const whatsappHref = buildWhatsAppLink(identity.whatsapp);

  return (
    <>
      <footer className="border-t border-border-subtle bg-charcoal text-surface">
        <div className="section-container py-12">
          <div className="grid grid-cols-1 gap-10 md:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-3">
              <h2 className="font-serif text-xl font-semibold text-surface">
                {brandName}
              </h2>
              {identity.founder ? (
                <p className="text-xs uppercase tracking-wider text-champagne-soft/80">
                  Est. {identity.established_year ?? ""} &middot;{" "}
                  {identity.founder}
                </p>
              ) : null}
              <p className="text-sm text-surface/75 leading-relaxed">
                Industrial fragrance manufacturing &amp; bulk aromatic compound
                supply.
              </p>
              <div className="pt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs [&>a]:inline-flex [&>a]:min-h-9 [&>a]:items-center">
                <Link
                  to="/consultancy"
                  className="font-semibold text-champagne-soft underline underline-offset-4 hover:text-surface"
                >
                  Vendor Directory &amp; Consultancy
                </Link>
                <Link
                  to="/login"
                  className="text-surface/75 hover:text-surface"
                >
                  Partner Login
                </Link>
                <Link
                  to="/admin"
                  className="text-surface/65 hover:text-surface"
                >
                  Staff Portal
                </Link>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-champagne-soft">
                Navigation
              </h3>
              <ul className="grid grid-cols-2 gap-x-4 sm:grid-cols-1 text-sm text-surface/80">
                {navItems.map((item) => (
                  <li key={item.id}>
                    <Link
                      to={item.href}
                      className="inline-flex min-h-9 items-center hover:text-champagne-soft"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-champagne-soft">
                Facilities (Indore, M.P.)
              </h3>
              <div className="space-y-2 text-xs text-surface/80">
                {identity.palda_address ? (
                  <p className="flex items-start gap-2">
                    <MapPin
                      className="h-4 w-4 shrink-0 text-champagne-soft mt-0.5"
                      aria-hidden="true"
                    />
                    <span>
                      <strong className="text-surface">Palda:</strong>{" "}
                      {identity.palda_address}
                    </span>
                  </p>
                ) : null}
                {identity.machal_address ? (
                  <p className="flex items-start gap-2">
                    <MapPin
                      className="h-4 w-4 shrink-0 text-champagne-soft mt-0.5"
                      aria-hidden="true"
                    />
                    <span>
                      <strong className="text-surface">Machal:</strong>{" "}
                      {identity.machal_address}
                    </span>
                  </p>
                ) : null}
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-champagne-soft">
                Contact &amp; Hours
              </h3>
              <div className="space-y-2 text-xs text-surface/80">
                {identity.phone ? (
                  <p className="flex items-center gap-2">
                    <Phone
                      className="h-4 w-4 text-champagne-soft"
                      aria-hidden="true"
                    />
                    {identity.phone}
                  </p>
                ) : null}
                {identity.primary_email ? (
                  <p className="flex items-center gap-2 break-all">
                    <Mail
                      className="h-4 w-4 text-champagne-soft"
                      aria-hidden="true"
                    />
                    {identity.primary_email}
                  </p>
                ) : null}
                {identity.working_hours ? (
                  <p className="flex items-center gap-2">
                    <Clock
                      className="h-4 w-4 text-champagne-soft"
                      aria-hidden="true"
                    />
                    {identity.working_hours}
                  </p>
                ) : null}
                {identity.bank_account_number ? (
                  <div className="mt-3 rounded border border-surface/15 bg-surface/5 p-3 space-y-1">
                    <p className="font-semibold text-champagne-soft">
                      {identity.bank_name}
                    </p>
                    <p className="font-mono">
                      A/C: {identity.bank_account_number} &bull; IFSC:{" "}
                      {identity.bank_ifsc}
                    </p>
                    {identity.upi_number ? (
                      <p className="text-surface/75">
                        Paytm / GPay / PhonePe: {identity.upi_number}
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </div>
          </div>
          <div className="mt-10 border-t border-surface/15 pt-6 flex flex-col gap-2 text-xs text-surface/65 sm:flex-row sm:justify-between">
            <p>
              &copy; {new Date().getFullYear()} {brandName}, Indore (M.P.). All
              rights reserved.
            </p>
            <p>
              Industrial Fragrance Manufacturing Since{" "}
              {identity.established_year ?? 2002}
            </p>
          </div>
        </div>
      </footer>

      {whatsappHref ? (
        <a
          href={whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          className="fixed bottom-5 right-5 z-30 inline-flex items-center gap-2 rounded-full bg-champagne px-4 py-3 text-xs font-semibold text-surface shadow-lg hover:bg-champagne-hover transition-colors"
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">WhatsApp B2B Desk</span>
        </a>
      ) : null}
    </>
  );
}
