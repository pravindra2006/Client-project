import * as React from "react";
import { CheckCircle2, FileText, Trash2, Upload } from "lucide-react";
import type { LessonDto, ModuleDto } from "@devashish/shared";
import { uploadAdminStorageFile } from "@/api/admin";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  FormField,
  Input,
  SelectField,
  Textarea,
} from "@/components/ui";
import { getFriendlyErrorMessage } from "@/lib/utils";

export function ConsultancyModulesTab({
  modules,
  lessons,
  onSaveEntity,
  onRemoveEntity,
  onNotify,
  onError,
}: {
  modules: ModuleDto[];
  lessons: LessonDto[];
  onSaveEntity: (
    body: Record<string, unknown>,
    message: string,
  ) => Promise<boolean>;
  onRemoveEntity: (entity: string, id: string, label: string) => Promise<void>;
  onNotify: (msg: string) => void;
  onError: (msg: string) => void;
}) {
  const [modNum, setModNum] = React.useState(String(modules.length + 1));
  const [modTitle, setModTitle] = React.useState("");
  const [modSummary, setModSummary] = React.useState("");

  const [lesModId, setLesModId] = React.useState(modules[0]?.id ?? "");
  const [lesTitle, setLesTitle] = React.useState("");
  const [lesMinutes, setLesMinutes] = React.useState("15");
  const [lesMd, setLesMd] = React.useState("");
  const [uploadedKey, setUploadedKey] = React.useState("");
  const [uploadedFileName, setUploadedFileName] = React.useState("");
  const [uploading, setUploading] = React.useState(false);

  React.useEffect(() => {
    if (!lesModId && modules[0]) {
      setLesModId(modules[0].id);
    }
  }, [lesModId, modules]);

  async function uploadPrivateMaterial(file: File) {
    setUploading(true);
    try {
      const res = await uploadAdminStorageFile(file, "private");
      setUploadedKey(res.key);
      setUploadedFileName(file.name);
      onNotify(`Attached "${file.name}" for the next lesson.`);
    } catch (err) {
      onError(getFriendlyErrorMessage(err, "Unable to upload study file."));
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Create Course Module</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <FormField label="Module #" htmlFor="mod-num">
                <Input
                  id="mod-num"
                  type="number"
                  min={1}
                  value={modNum}
                  onChange={(e) => setModNum(e.target.value)}
                />
              </FormField>
              <FormField
                label="Module Name"
                htmlFor="mod-title"
                className="sm:col-span-2"
              >
                <Input
                  id="mod-title"
                  placeholder="e.g. Agarbatti Manufacturing Setup"
                  value={modTitle}
                  onChange={(e) => setModTitle(e.target.value)}
                />
              </FormField>
            </div>
            <FormField label="Module Overview" htmlFor="mod-summary">
              <Textarea
                id="mod-summary"
                rows={2}
                placeholder="What subscribers will learn in this module..."
                value={modSummary}
                onChange={(e) => setModSummary(e.target.value)}
              />
            </FormField>
            <Button
              variant="consultancy"
              disabled={!modTitle.trim()}
              onClick={async () => {
                const ok = await onSaveEntity(
                  {
                    entity: "module",
                    moduleNumber: Number(modNum) || 1,
                    title: modTitle.trim(),
                    summary: modSummary.trim() || null,
                    isPublished: true,
                  },
                  "Module created.",
                );
                if (ok) {
                  setModTitle("");
                  setModSummary("");
                }
              }}
            >
              Save Module
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Add Lesson / Blueprint Guide</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <FormField
                label="Select Module"
                htmlFor="les-mod"
                className="sm:col-span-2"
              >
                <SelectField
                  id="les-mod"
                  value={lesModId}
                  onValueChange={setLesModId}
                  options={modules.map((m) => ({
                    value: m.id,
                    label: `#${m.moduleNumber} ${m.title}`,
                  }))}
                />
              </FormField>
              <FormField label="Duration (Min)" htmlFor="les-min">
                <Input
                  id="les-min"
                  type="number"
                  min={1}
                  value={lesMinutes}
                  onChange={(e) => setLesMinutes(e.target.value)}
                />
              </FormField>
            </div>

            <FormField label="Lesson Title" htmlFor="les-title">
              <Input
                id="les-title"
                placeholder="e.g. Raw Material Ratios & Quality Testing"
                value={lesTitle}
                onChange={(e) => setLesTitle(e.target.value)}
              />
            </FormField>

            <FormField label="Lesson Notes & Sourcing SOP" htmlFor="les-notes">
              <Textarea
                id="les-notes"
                rows={3}
                placeholder="Write step-by-step instructions or key takeaways..."
                value={lesMd}
                onChange={(e) => setLesMd(e.target.value)}
              />
            </FormField>

            <div className="rounded-lg border border-dashed border-indigo/35 bg-indigo/5 p-3 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="text-xs font-semibold text-charcoal">
                    Attach Protected Video or PDF Guide (Optional)
                  </p>
                  <p className="text-xs text-muted">
                    MP4/WebM video or PDF/Excel sheet up to 50 MB (members-only)
                  </p>
                </div>
                <label className="inline-flex items-center gap-1.5 rounded-md bg-indigo px-3 py-1.5 text-xs font-semibold text-surface hover:opacity-95 cursor-pointer">
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  {uploading ? "Uploading..." : "Upload File"}
                  <input
                    type="file"
                    accept="video/mp4,video/webm,application/pdf,.xlsx,.csv,image/*"
                    disabled={uploading}
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) void uploadPrivateMaterial(file);
                    }}
                  />
                </label>
              </div>
              {uploadedKey ? (
                <p className="inline-flex items-center gap-1.5 text-xs font-medium text-success">
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Attached: {uploadedFileName || "Study material ready"}
                </p>
              ) : null}
            </div>

            <Button
              variant="consultancy"
              disabled={!lesModId || !lesTitle.trim()}
              onClick={async () => {
                const ok = await onSaveEntity(
                  {
                    entity: "lesson",
                    moduleId: lesModId,
                    title: lesTitle.trim(),
                    videoPath: uploadedKey || null,
                    contentMd: lesMd.trim() || null,
                    durationMinutes: Number(lesMinutes) || null,
                    isPublished: true,
                  },
                  "Lesson published.",
                );
                if (ok) {
                  setLesTitle("");
                  setLesMd("");
                  setUploadedKey("");
                  setUploadedFileName("");
                }
              }}
            >
              Publish Lesson
            </Button>
          </CardContent>
        </Card>
      </div>

      {modules.length > 0 ? (
        <div className="space-y-3">
          <h3 className="font-serif text-lg font-semibold text-charcoal">
            Curriculum Overview ({modules.length} Modules, {lessons.length}{" "}
            Lessons)
          </h3>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {modules.map((mod) => {
              const modLessons = lessons.filter((l) => l.moduleId === mod.id);
              return (
                <Card key={mod.id}>
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <Badge variant="indigo">
                            Module {mod.moduleNumber}
                          </Badge>
                          <p className="font-semibold text-sm text-charcoal">
                            {mod.title}
                          </p>
                        </div>
                        {mod.summary ? (
                          <p className="text-xs text-muted mt-1">
                            {mod.summary}
                          </p>
                        ) : null}
                      </div>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted hover:text-locked shrink-0"
                        aria-label={`Delete module ${mod.title}`}
                        onClick={() =>
                          void onRemoveEntity("module", mod.id, "Module")
                        }
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </Button>
                    </div>
                    {modLessons.length > 0 ? (
                      <ul className="divide-y divide-border-subtle border-t border-border-subtle pt-2">
                        {modLessons.map((lesson) => (
                          <li
                            key={lesson.id}
                            className="flex items-center justify-between gap-2 py-1.5 text-xs"
                          >
                            <span className="inline-flex items-center gap-1.5 text-charcoal">
                              <FileText
                                className="h-3.5 w-3.5 text-indigo shrink-0"
                                aria-hidden="true"
                              />
                              {lesson.title}
                            </span>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-7 w-7 text-muted hover:text-locked shrink-0"
                              aria-label={`Delete lesson ${lesson.title}`}
                              onClick={() =>
                                void onRemoveEntity(
                                  "lesson",
                                  lesson.id,
                                  "Lesson",
                                )
                              }
                            >
                              <Trash2
                                className="h-3.5 w-3.5"
                                aria-hidden="true"
                              />
                            </Button>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-xs text-muted border-t border-border-subtle pt-2">
                        No lessons added to this module yet.
                      </p>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      ) : null}
    </div>
  );
}
