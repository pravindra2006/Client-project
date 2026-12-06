import * as React from "react";
import { ExternalLink } from "lucide-react";
import type {
  AdminConsultancyPayload,
  ServiceCategoryDto,
} from "@devashish/shared";
import {
  deleteAdminConsultancyEntity,
  fetchAdminConsultancy,
  fetchStudioCategories,
  saveAdminConsultancyEntity,
} from "@/api/admin";
import {
  Alert,
  Button,
  PageHeader,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui";
import { useAsyncData } from "@/lib/api";
import { getFriendlyErrorMessage } from "@/lib/utils";
import { StudioAcademyPlansWorkspace } from "./StudioAcademyPlansWorkspace";
import { StudioCatalogVendorsWorkspace } from "./StudioCatalogVendorsWorkspace";
import { StudioLeadsCrmWorkspace } from "./StudioLeadsCrmWorkspace";
import { StudioPageFormWorkspace } from "./StudioPageFormWorkspace";

const EMPTY_PAYLOAD: AdminConsultancyPayload = {
  consultancyConfig: {},
  packages: [],
  modules: [],
  lessons: [],
  resources: [],
  suppliers: [],
  liveClasses: [],
  bookings: [],
  consultancyLeads: [],
};

export function AdminConsultancyPage() {
  const [activeWorkspace, setActiveWorkspace] = React.useState("studio");
  const [banner, setBanner] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const { data: fetched, reload } = useAsyncData<AdminConsultancyPayload>(
    () => fetchAdminConsultancy(),
    [],
    EMPTY_PAYLOAD,
  );
  const { data: catResp, reload: reloadCats } = useAsyncData<{
    categories: ServiceCategoryDto[];
  }>(() => fetchStudioCategories(), [], { categories: [] });

  const data = fetched ?? EMPTY_PAYLOAD;
  const categories = catResp?.categories ?? [];

  async function reloadAll() {
    await Promise.all([reload(), reloadCats()]);
  }

  async function saveEntity(
    body: Record<string, unknown>,
    message: string,
  ): Promise<boolean> {
    setBanner(null);
    try {
      await saveAdminConsultancyEntity(body);
      setBanner({ type: "success", text: message });
      await reloadAll();
      return true;
    } catch (err) {
      setBanner({
        type: "error",
        text: getFriendlyErrorMessage(err, "Unable to save changes."),
      });
      return false;
    }
  }

  async function removeEntity(entity: string, id: string, label: string) {
    setBanner(null);
    try {
      await deleteAdminConsultancyEntity(entity, id);
      setBanner({ type: "success", text: `${label} removed.` });
      await reloadAll();
    } catch (err) {
      setBanner({
        type: "error",
        text: getFriendlyErrorMessage(err, "Unable to remove item."),
      });
    }
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Consultancy Admin Studio"
        title="Page Studio, Catalog, Leads CRM &amp; Academy"
        tone="indigo"
        actions={
          <Button asChild variant="outline">
            <a href="/consultancy" target="_blank" rel="noopener noreferrer">
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
              View Live /consultancy
            </a>
          </Button>
        }
      />

      {banner ? <Alert variant={banner.type}>{banner.text}</Alert> : null}

      <Tabs value={activeWorkspace} onValueChange={setActiveWorkspace}>
        <TabsList className="flex-wrap">
          <TabsTrigger value="studio">1. Page &amp; Form Studio</TabsTrigger>
          <TabsTrigger value="catalog">
            2. Catalog &amp; Vendors ({categories.length} /{" "}
            {data.suppliers.length})
          </TabsTrigger>
          <TabsTrigger value="crm">3. Leads &amp; CRM</TabsTrigger>
          <TabsTrigger value="academy">
            4. Academy &amp; Plans ({data.packages.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="studio">
          <StudioPageFormWorkspace
            categories={categories}
            onNotify={(text) => setBanner({ type: "success", text })}
            onError={(text) => setBanner({ type: "error", text })}
          />
        </TabsContent>

        <TabsContent value="catalog">
          <StudioCatalogVendorsWorkspace
            categories={categories}
            suppliers={data.suppliers}
            onSaveEntity={saveEntity}
            onRemoveEntity={removeEntity}
            onReload={reloadAll}
            onNotify={(text) => setBanner({ type: "success", text })}
            onError={(text) => setBanner({ type: "error", text })}
          />
        </TabsContent>

        <TabsContent value="crm">
          <StudioLeadsCrmWorkspace
            onNotify={(text) => setBanner({ type: "success", text })}
            onError={(text) => setBanner({ type: "error", text })}
          />
        </TabsContent>

        <TabsContent value="academy">
          <StudioAcademyPlansWorkspace
            packages={data.packages}
            modules={data.modules}
            lessons={data.lessons}
            liveClasses={data.liveClasses}
            bookings={data.bookings}
            onSaveEntity={saveEntity}
            onRemoveEntity={removeEntity}
            onNotify={(text) => setBanner({ type: "success", text })}
            onError={(text) => setBanner({ type: "error", text })}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
