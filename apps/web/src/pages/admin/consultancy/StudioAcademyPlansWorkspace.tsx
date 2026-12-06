import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui";
import type {
  ConsultationBookingDto,
  LessonDto,
  LiveClassDto,
  ModuleDto,
  PackageDto,
  ServiceCategoryDto,
} from "@devashish/shared";
import { ConsultancyBookingsTab } from "./ConsultancyBookingsTab";
import { ConsultancyClassesTab } from "./ConsultancyClassesTab";
import { ConsultancyModulesTab } from "./ConsultancyModulesTab";
import { ConsultancyPlansTab } from "./ConsultancyPlansTab";

export function StudioAcademyPlansWorkspace({
  packages,
  categories,
  modules,
  lessons,
  liveClasses,
  bookings,
  onSaveEntity,
  onRemoveEntity,
  onNotify,
  onError,
}: {
  packages: PackageDto[];
  categories: ServiceCategoryDto[];
  modules: ModuleDto[];
  lessons: LessonDto[];
  liveClasses: LiveClassDto[];
  bookings: ConsultationBookingDto[];
  onSaveEntity: (
    body: Record<string, unknown>,
    message: string,
  ) => Promise<boolean>;
  onRemoveEntity: (entity: string, id: string, label: string) => Promise<void>;
  onNotify: (msg: string) => void;
  onError: (msg: string) => void;
}) {
  return (
    <Tabs defaultValue="plans">
      <TabsList>
        <TabsTrigger value="plans">Plans ({packages.length})</TabsTrigger>
        <TabsTrigger value="modules">
          Modules &amp; Material ({modules.length})
        </TabsTrigger>
        <TabsTrigger value="classes">
          Live Workshops ({liveClasses.length})
        </TabsTrigger>
        <TabsTrigger value="bookings">
          1-on-1 Advisory ({bookings.length})
        </TabsTrigger>
      </TabsList>

      <TabsContent value="plans">
        <ConsultancyPlansTab
          packages={packages}
          categories={categories}
          modules={modules}
          onSaveEntity={onSaveEntity}
          onRemoveEntity={onRemoveEntity}
        />
      </TabsContent>

      <TabsContent value="modules">
        <ConsultancyModulesTab
          modules={modules}
          lessons={lessons}
          onSaveEntity={onSaveEntity}
          onRemoveEntity={onRemoveEntity}
          onNotify={onNotify}
          onError={onError}
        />
      </TabsContent>

      <TabsContent value="classes">
        <ConsultancyClassesTab
          packages={packages}
          liveClasses={liveClasses}
          onSaveEntity={onSaveEntity}
          onRemoveEntity={onRemoveEntity}
        />
      </TabsContent>

      <TabsContent value="bookings">
        <ConsultancyBookingsTab
          bookings={bookings}
          onSaveEntity={onSaveEntity}
        />
      </TabsContent>
    </Tabs>
  );
}
