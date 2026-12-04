import * as React from "react";
import type {
  AdminConsultancyPayload,
  ConsultancyConfigSettings,
} from "@devashish/shared";
import {
  deleteAdminConsultancyEntity,
  fetchAdminConsultancy,
  saveAdminConsultancyEntity,
} from "@/api/admin";
import {
  Alert,
  PageHeader,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui";
import { useAsyncData } from "@/lib/api";
import { getFriendlyErrorMessage } from "@/lib/utils";
import { ConsultancyBookingsTab } from "./ConsultancyBookingsTab";
import { ConsultancyCategoriesTab } from "./ConsultancyCategoriesTab";
import { ConsultancyClassesTab } from "./ConsultancyClassesTab";
import { ConsultancyFormBuilderTab } from "./ConsultancyFormBuilderTab";
import { ConsultancyLeadsTab } from "./ConsultancyLeadsTab";
import { ConsultancyModulesTab } from "./ConsultancyModulesTab";
import { ConsultancyPageBuilderTab } from "./ConsultancyPageBuilderTab";
import { ConsultancyPlansTab } from "./ConsultancyPlansTab";
import { ConsultancyVendorsTab } from "./ConsultancyVendorsTab";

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
  const [activeTab, setActiveTab] = React.useState("builder");
  const [banner, setBanner] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const { data: fetched, reload } = useAsyncData<AdminConsultancyPayload>(
    () => fetchAdminConsultancy(),
    [],
    EMPTY_PAYLOAD,
  );

  const data = fetched ?? EMPTY_PAYLOAD;
  const cfg = data.consultancyConfig ?? {};
  const categories = cfg.vendorCategories ?? [];
  const formFields = cfg.formConfig?.fields ?? [];
  const sections = cfg.sections ?? [];
  const leads = data.consultancyLeads ?? [];

  async function saveEntity(
    body: Record<string, unknown>,
    message: string,
  ): Promise<boolean> {
    setBanner(null);
    try {
      await saveAdminConsultancyEntity(body);
      setBanner({ type: "success", text: message });
      await reload();
      return true;
    } catch (err) {
      setBanner({
        type: "error",
        text: getFriendlyErrorMessage(err, "Unable to save changes."),
      });
      return false;
    }
  }

  async function saveConfig(
    nextConfig: ConsultancyConfigSettings,
    message: string,
  ): Promise<boolean> {
    return saveEntity(
      { entity: "consultancy_config", config: nextConfig },
      message,
    );
  }

  async function removeEntity(entity: string, id: string, label: string) {
    setBanner(null);
    try {
      await deleteAdminConsultancyEntity(entity, id);
      setBanner({ type: "success", text: `${label} removed.` });
      await reload();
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
        eyebrow="Consultancy & Directory CMS"
        title="Consultancy Page Builder, Vendor Types, Checkboxes & Plans"
        tone="indigo"
      />

      {banner ? <Alert variant={banner.type}>{banner.text}</Alert> : null}

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="flex-wrap">
          <TabsTrigger value="builder">
            Page Builder ({sections.length})
          </TabsTrigger>
          <TabsTrigger value="categories">
            Vendor &amp; Service Types ({categories.length})
          </TabsTrigger>
          <TabsTrigger value="form">
            Form &amp; Checkboxes ({formFields.length})
          </TabsTrigger>
          <TabsTrigger value="leads">
            Consultancy Leads ({leads.length})
          </TabsTrigger>
          <TabsTrigger value="vendors">
            City Vendors ({data.suppliers.length})
          </TabsTrigger>
          <TabsTrigger value="plans">
            Membership Plans ({data.packages.length})
          </TabsTrigger>
          <TabsTrigger value="classes">
            Live Sessions ({data.liveClasses.length})
          </TabsTrigger>
          <TabsTrigger value="bookings">
            1-on-1 Calls ({data.bookings.length})
          </TabsTrigger>
          <TabsTrigger value="modules">
            Modules &amp; Study Material ({data.modules.length})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="builder">
          <ConsultancyPageBuilderTab
            initialConfig={cfg}
            onSaveConfig={saveConfig}
            onJumpToTab={setActiveTab}
          />
        </TabsContent>

        <TabsContent value="categories">
          <ConsultancyCategoriesTab
            config={cfg}
            suppliers={data.suppliers}
            onSaveConfig={saveConfig}
          />
        </TabsContent>

        <TabsContent value="form">
          <ConsultancyFormBuilderTab config={cfg} onSaveConfig={saveConfig} />
        </TabsContent>

        <TabsContent value="leads">
          <ConsultancyLeadsTab leads={leads} onReload={reload} />
        </TabsContent>

        <TabsContent value="vendors">
          <ConsultancyVendorsTab
            suppliers={data.suppliers}
            categories={categories}
            onSaveEntity={saveEntity}
            onRemoveEntity={removeEntity}
          />
        </TabsContent>

        <TabsContent value="plans">
          <ConsultancyPlansTab
            packages={data.packages}
            modules={data.modules}
            onSaveEntity={saveEntity}
            onRemoveEntity={removeEntity}
          />
        </TabsContent>

        <TabsContent value="classes">
          <ConsultancyClassesTab
            packages={data.packages}
            liveClasses={data.liveClasses}
            onSaveEntity={saveEntity}
            onRemoveEntity={removeEntity}
          />
        </TabsContent>

        <TabsContent value="bookings">
          <ConsultancyBookingsTab
            bookings={data.bookings}
            onSaveEntity={saveEntity}
          />
        </TabsContent>

        <TabsContent value="modules">
          <ConsultancyModulesTab
            modules={data.modules}
            lessons={data.lessons}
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
