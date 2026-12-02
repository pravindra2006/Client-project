import * as React from "react";
import type {
  AdminCmsPayload,
  CompanyIdentitySettings,
} from "@devashish/shared";
import {
  deleteAdminCmsEntity,
  fetchAdminCms,
  saveAdminCmsEntity,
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
import { CmsIdentityBankTab } from "./CmsIdentityBankTab";
import { CmsMediaTab } from "./CmsMediaTab";
import { CmsNavigationTab } from "./CmsNavigationTab";
import { CmsPagesTab } from "./CmsPagesTab";
import { CmsSectionsTab } from "./CmsSectionsTab";

export function AdminCmsPage() {
  const [banner, setBanner] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const { data: cms, reload } = useAsyncData<AdminCmsPayload>(
    () => fetchAdminCms(),
    [],
  );

  const idSetting = cms?.siteSettings.find((s) => s.key === "company_identity");
  const initialIdentity = (idSetting?.valueJson ??
    {}) as CompanyIdentitySettings;

  async function putCms(
    payload: Record<string, unknown>,
    message: string,
  ): Promise<boolean> {
    setBanner(null);
    try {
      await saveAdminCmsEntity(payload);
      setBanner({ type: "success", text: message });
      await reload();
      return true;
    } catch (err) {
      setBanner({
        type: "error",
        text: getFriendlyErrorMessage(err, "Unable to save website changes."),
      });
      return false;
    }
  }

  async function deleteCms(entity: string, id: string, label: string) {
    setBanner(null);
    try {
      await deleteAdminCmsEntity(entity, id);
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
        eyebrow="Website Management"
        title="Website Content, Navigation & Bank Details"
      />

      {banner ? <Alert variant={banner.type}>{banner.text}</Alert> : null}

      <Tabs defaultValue="sections">
        <TabsList>
          <TabsTrigger value="sections">Homepage Sections</TabsTrigger>
          <TabsTrigger value="settings">Company &amp; Bank Details</TabsTrigger>
          <TabsTrigger value="navigation">Navigation Menus</TabsTrigger>
          <TabsTrigger value="pages">Information Pages</TabsTrigger>
          <TabsTrigger value="media">Photo Gallery &amp; Reviews</TabsTrigger>
        </TabsList>

        <TabsContent value="sections">
          <CmsSectionsTab
            sections={cms?.homepageSections ?? []}
            onPutCms={putCms}
          />
        </TabsContent>

        <TabsContent value="settings">
          <CmsIdentityBankTab
            initialIdentity={initialIdentity}
            onPutCms={putCms}
          />
        </TabsContent>

        <TabsContent value="navigation">
          <CmsNavigationTab
            items={cms?.navigationItems ?? []}
            onPutCms={putCms}
            onDeleteCms={deleteCms}
          />
        </TabsContent>

        <TabsContent value="pages">
          <CmsPagesTab
            pages={cms?.cmsPages ?? []}
            onPutCms={putCms}
            onDeleteCms={deleteCms}
          />
        </TabsContent>

        <TabsContent value="media">
          <CmsMediaTab
            galleryItems={cms?.galleryItems ?? []}
            testimonials={cms?.testimonials ?? []}
            onPutCms={putCms}
            onDeleteCms={deleteCms}
            onNotify={(text) => setBanner({ type: "success", text })}
            onError={(text) => setBanner({ type: "error", text })}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
