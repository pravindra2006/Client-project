import { Link } from "react-router-dom";
import { Button } from "@/components/ui";
import { useDocumentTitle } from "@/lib/utils";

/** Real 404 page (previously unknown URLs silently redirected to "/"). */
export function NotFoundPage() {
  useDocumentTitle("Page not found | Devashish Perfumery House");
  return (
    <main className="section-container flex min-h-[60vh] flex-col items-center justify-center py-16 text-center">
      <p className="text-xs font-semibold uppercase tracking-widest text-champagne">
        Error 404
      </p>
      <h1 className="mt-3 text-3xl font-semibold sm:text-4xl">
        Page not found
      </h1>
      <p className="mt-3 max-w-md text-muted">
        The page you are looking for does not exist or has moved. Browse the
        rate list or send us your requirement.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button asChild variant="primary">
          <Link to="/products">View Rate List</Link>
        </Button>
        <Button asChild variant="outline">
          <Link to="/enquiry">Request a Quote</Link>
        </Button>
        <Button asChild variant="ghost">
          <Link to="/">Home</Link>
        </Button>
      </div>
    </main>
  );
}
