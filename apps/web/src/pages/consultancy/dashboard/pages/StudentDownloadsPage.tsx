import * as React from "react";
import type { LessonResourceDto } from "@devashish/shared";
import {
  Alert,
  Button,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui";
import { fetchLmsDownloads } from "@/api/lms";
import { useAsyncData } from "@/lib/api";
import { useStudentPortalContext } from "@/lib/state";
import { LockedGate, openSignedResourceDownload } from "../components";

export function StudentDownloadsPage() {
  const { me } = useStudentPortalContext();
  const [downloadError, setDownloadError] = React.useState<string | null>(null);

  const { data } = useAsyncData<LessonResourceDto[]>(
    () => (me.unlocked ? fetchLmsDownloads() : Promise.resolve([])),
    [me.unlocked],
    [],
  );

  if (!me.unlocked) return <LockedGate title="Resource Library Locked" />;

  const resources = data ?? [];

  async function handleDownload(resourceId: string) {
    setDownloadError(null);
    try {
      await openSignedResourceDownload(resourceId);
    } catch (err) {
      setDownloadError(
        err instanceof Error
          ? err.message
          : "Unable to open this file right now. Please try again.",
      );
    }
  }

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl font-semibold">Resource Library</h1>
      {downloadError ? <Alert variant="error">{downloadError}</Alert> : null}
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Resource</TableHead>
            <TableHead>Type</TableHead>
            <TableHead>Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {resources.map((r) => (
            <TableRow key={r.id}>
              <TableCell className="font-medium">{r.title}</TableCell>
              <TableCell className="uppercase text-xs">
                {r.resourceType}
              </TableCell>
              <TableCell>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => handleDownload(r.id)}
                >
                  Download (60s Link)
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
