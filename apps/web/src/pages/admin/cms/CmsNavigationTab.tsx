import * as React from "react";
import { Trash2, X } from "lucide-react";
import type { NavigationItemDto, NavVertical } from "@devashish/shared";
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
  StatusBadge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui";
import { DestinationPicker } from "./DestinationPicker";

const MENU_LOCATION_LABELS: Record<NavVertical, string> = {
  main: "Top Header Menu",
  consultancy: "Consultancy Header",
  footer: "Website Footer",
};

export function CmsNavigationTab({
  items,
  onPutCms,
  onDeleteCms,
}: {
  items: NavigationItemDto[];
  onPutCms: (
    payload: Record<string, unknown>,
    message: string,
  ) => Promise<boolean>;
  onDeleteCms: (entity: string, id: string, label: string) => Promise<void>;
}) {
  const [navId, setNavId] = React.useState<string | undefined>(undefined);
  const [navVertical, setNavVertical] = React.useState<NavVertical>("main");
  const [navLabel, setNavLabel] = React.useState("");
  const [navHref, setNavHref] = React.useState("/products");
  const [navSort, setNavSort] = React.useState("1");

  function resetForm() {
    setNavId(undefined);
    setNavLabel("");
    setNavHref("/products");
    setNavSort("1");
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>
            {navId ? "Edit Menu Link" : "Add Website Menu Link"}
          </CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4 items-end">
          <FormField label="Menu Location" htmlFor="nav-vert">
            <SelectField
              id="nav-vert"
              value={navVertical}
              onValueChange={(v) => setNavVertical(v as NavVertical)}
              options={[
                { value: "main", label: "Top Header Menu" },
                { value: "consultancy", label: "Consultancy Header" },
                { value: "footer", label: "Website Footer" },
              ]}
            />
          </FormField>

          <DestinationPicker
            id="nav-href"
            label="Target Website Page"
            value={navHref}
            onChange={setNavHref}
            onSelectLabel={(suggested) => {
              if (!navLabel.trim()) setNavLabel(suggested);
            }}
          />

          <FormField label="Button / Link Text" htmlFor="nav-lbl">
            <Input
              id="nav-lbl"
              value={navLabel}
              onChange={(e) => setNavLabel(e.target.value)}
              placeholder="e.g. Products"
            />
          </FormField>

          <FormField label="Display Order" htmlFor="nav-ord">
            <Input
              id="nav-ord"
              type="number"
              min={1}
              value={navSort}
              onChange={(e) => setNavSort(e.target.value)}
            />
          </FormField>

          <div className="md:col-span-2 lg:col-span-4 flex flex-wrap gap-2">
            <Button
              variant="primary"
              disabled={!navLabel.trim() || !navHref.trim()}
              onClick={async () => {
                const ok = await onPutCms(
                  {
                    entity: "navigation_item",
                    ...(navId ? { id: navId } : {}),
                    vertical: navVertical,
                    label: navLabel.trim(),
                    href: navHref.trim(),
                    sortOrder: Number(navSort) || 1,
                    isVisible: true,
                  },
                  navId ? "Menu link updated." : "Menu link added.",
                );
                if (ok) resetForm();
              }}
            >
              {navId ? "Update Link" : "Add Link"}
            </Button>
            {navId ? (
              <Button variant="outline" onClick={resetForm}>
                <X className="h-3.5 w-3.5" aria-hidden="true" /> Cancel
              </Button>
            ) : null}
          </div>
        </CardContent>
      </Card>

      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Menu</TableHead>
            <TableHead>Text</TableHead>
            <TableHead>Opens Page</TableHead>
            <TableHead>Order</TableHead>
            <TableHead>Visibility</TableHead>
            <TableHead>Actions</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {items.map((n) => (
            <TableRow key={n.id}>
              <TableCell>
                <Badge
                  variant={
                    n.vertical === "consultancy" ? "indigo" : "champagne"
                  }
                >
                  {MENU_LOCATION_LABELS[n.vertical] ?? n.vertical}
                </Badge>
              </TableCell>
              <TableCell className="font-semibold">{n.label}</TableCell>
              <TableCell className="font-mono text-xs">{n.href}</TableCell>
              <TableCell>{n.sortOrder}</TableCell>
              <TableCell>
                <StatusBadge
                  status={n.isVisible ? "published" : "archived"}
                  label={n.isVisible ? "Visible" : "Hidden"}
                />
              </TableCell>
              <TableCell className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    setNavId(n.id);
                    setNavVertical(n.vertical);
                    setNavLabel(n.label);
                    setNavHref(n.href);
                    setNavSort(String(n.sortOrder));
                  }}
                >
                  Edit
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() =>
                    void onPutCms(
                      {
                        entity: "navigation_item",
                        id: n.id,
                        vertical: n.vertical,
                        label: n.label,
                        href: n.href,
                        sortOrder: n.sortOrder,
                        isVisible: !n.isVisible,
                      },
                      n.isVisible ? "Link hidden." : "Link shown.",
                    )
                  }
                >
                  {n.isVisible ? "Hide" : "Show"}
                </Button>
                <Button
                  variant="locked"
                  size="sm"
                  aria-label={`Delete navigation link ${n.label}`}
                  onClick={() =>
                    void onDeleteCms("navigation_items", n.id, "Menu link")
                  }
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
