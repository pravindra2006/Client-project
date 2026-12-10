import * as React from "react";
import { useSearchParams } from "react-router-dom";
import { LayoutGrid, ListChecks } from "lucide-react";
import { fetchProductsList } from "@/api/products";
import { BankDetailsCard, ProductB2BCard } from "@/components/main";
import {
  Badge,
  Button,
  CardSkeletonGrid,
  EmptyState,
  ErrorState,
  PageHeader,
} from "@/components/ui";
import { useAsyncData } from "@/lib/api";
import { useMainShellContext } from "@/lib/state";
import { ProductFiltersBar } from "./ProductFiltersBar";
import { ProductRateListTable } from "./ProductRateListTable";

export function ProductsPage() {
  const shell = useMainShellContext();
  const [searchParams, setSearchParams] = useSearchParams();
  const urlQuery = searchParams.get("q") ?? "";
  const [queryInput, setQueryInput] = React.useState(urlQuery);

  React.useEffect(() => {
    setQueryInput(urlQuery);
  }, [urlQuery]);

  const viewMode =
    searchParams.get("view") === "ratelist" ? "ratelist" : "grid";

  const { data, loading, error, reload } = useAsyncData(
    () => fetchProductsList(searchParams, viewMode),
    [searchParams.toString(), viewMode],
  );

  const payload = data?.data ?? {
    items: [],
    categories: [],
    facets: { families: [], industries: [] },
  };
  const meta = data?.meta ?? {
    configured: false,
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 0,
  };

  function updateParam(key: string, value: string) {
    const next = new URLSearchParams(searchParams);
    if (value) next.set(key, value);
    else next.delete(key);
    if (key !== "page") next.delete("page");
    setSearchParams(next);
    if (key === "page") window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <main className="section-container py-12 space-y-8">
      <PageHeader
        eyebrow="Official Fragrance Rate List & Catalogue"
        title="Fragrance Formulations & Bulk Compounds"
        description={`Showing wholesale per-Kg rates excluding & including 18% GST • ${meta.total} formulations listed • MOQ 5 Kg`}
        className="border-b border-border-subtle pb-6"
        actions={
          <div className="inline-flex rounded-lg border border-border-strong bg-surface p-1 gap-1">
            <Button
              variant={viewMode === "grid" ? "primary" : "ghost"}
              size="sm"
              onClick={() => updateParam("view", "")}
            >
              <LayoutGrid className="h-4 w-4" aria-hidden="true" />
              Product Cards
            </Button>
            <Button
              variant={viewMode === "ratelist" ? "primary" : "ghost"}
              size="sm"
              onClick={() => updateParam("view", "ratelist")}
            >
              <ListChecks className="h-4 w-4" aria-hidden="true" />
              Official Rate List
            </Button>
          </div>
        }
      />

      <ProductFiltersBar
        queryInput={queryInput}
        onQueryInputChange={setQueryInput}
        onSearchSubmit={() => updateParam("q", queryInput.trim())}
        categoryValue={searchParams.get("category") ?? ""}
        familyValue={searchParams.get("family") ?? ""}
        industryValue={searchParams.get("industry") ?? ""}
        sortValue={searchParams.get("sort") ?? "featured"}
        categories={payload.categories}
        families={payload.facets.families}
        industries={payload.facets.industries}
        hasActiveParams={Boolean(searchParams.toString())}
        onUpdateParam={updateParam}
        onReset={() => {
          setQueryInput("");
          setSearchParams({});
        }}
      />

      {loading ? (
        <CardSkeletonGrid count={4} />
      ) : error ? (
        <ErrorState
          title="Unable to load products"
          description={error}
          onRetry={reload}
        />
      ) : !meta.configured ? (
        <EmptyState
          title="Catalogue is temporarily unavailable"
          description="Our wholesale fragrance rate sheet is currently being refreshed. Please try again shortly or submit a bulk enquiry."
        />
      ) : payload.items.length === 0 ? (
        <EmptyState
          title="No formulations match your filters"
          description="Try adjusting your search or clearing active filters."
        />
      ) : (
        <>
          {viewMode === "ratelist" ? (
            <ProductRateListTable items={payload.items} />
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:gap-6 md:grid-cols-3 lg:grid-cols-4">
              {payload.items.map((p) => (
                <ProductB2BCard key={p.id} product={p} />
              ))}
            </div>
          )}

          {meta.totalPages > 1 ? (
            <div className="flex items-center justify-center gap-2 sm:gap-3">
              <Button
                variant="outline"
                size="sm"
                className="h-10 min-w-20"
                disabled={meta.page <= 1}
                onClick={() => updateParam("page", String(meta.page - 1))}
              >
                Previous
              </Button>
              <Badge variant="default">
                Page {meta.page} of {meta.totalPages}
              </Badge>
              <Button
                variant="outline"
                size="sm"
                className="h-10 min-w-20"
                disabled={meta.page >= meta.totalPages}
                onClick={() => updateParam("page", String(meta.page + 1))}
              >
                Next
              </Button>
            </div>
          ) : null}

          <section className="pt-6 space-y-4">
            <h2 className="font-serif text-2xl font-semibold text-charcoal">
              Official HDFC Bank Account &amp; Order Terms
            </h2>
            <BankDetailsCard identity={shell?.identity} />
          </section>
        </>
      )}
    </main>
  );
}
