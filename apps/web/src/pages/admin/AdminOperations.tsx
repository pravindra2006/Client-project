import * as React from "react";
import { Upload } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Input,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui";
import { apiFetch } from "@/lib/api";

export function AdminConsultancyPage() {
  const [data, setData] = React.useState<{
    packages: Array<{ id: string; name: string; priceInr: number }>;
    modules: Array<{ id: string; moduleNumber: number; title: string }>;
    lessons: Array<{ id: string; title: string }>;
    suppliers?: Array<{
      id: string;
      supplierName: string;
      category: string;
      city: string | null;
      phone: string | null;
      instagramHandle?: string | null;
    }>;
  }>({ packages: [], modules: [], lessons: [], suppliers: [] });
  const [pkgName, setPkgName] = React.useState("");
  const [pkgSlug, setPkgSlug] = React.useState("");
  const [pkgPrice, setPkgPrice] = React.useState("4999");
  const [vName, setVName] = React.useState("");
  const [vCity, setVCity] = React.useState("Indore");
  const [vCategory, setVCategory] = React.useState("Perfume & Attar Suppliers");
  const [vPhone, setVPhone] = React.useState("");
  const [vInsta, setVInsta] = React.useState("");
  const [vSpecialty, setVSpecialty] = React.useState("");
  const [uploadedKey, setUploadedKey] = React.useState("");

  const load = React.useCallback(() => {
    apiFetch<typeof data>("/api/admin/consultancy")
      .then((res) => setData(res.data))
      .catch(() => {});
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  async function uploadPrivateR2(file: File) {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("bucket", "private");
    const res = await apiFetch<{ key: string }>("/api/admin/storage/upload", {
      method: "POST",
      body: fd,
    });
    setUploadedKey(res.data.key);
  }

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl font-semibold">
        Consultancy &amp; LMS Manager
      </h1>
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Create Consultancy Package</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Input
              placeholder="Package Name"
              value={pkgName}
              onChange={(e) => setPkgName(e.target.value)}
            />
            <Input
              placeholder="Slug"
              value={pkgSlug}
              onChange={(e) => setPkgSlug(e.target.value)}
            />
            <Input
              placeholder="Price INR"
              type="number"
              value={pkgPrice}
              onChange={(e) => setPkgPrice(e.target.value)}
            />
            <Button
              variant="consultancy"
              onClick={async () => {
                await apiFetch("/api/admin/consultancy", {
                  method: "POST",
                  body: JSON.stringify({
                    entity: "package",
                    name: pkgName,
                    slug: pkgSlug,
                    priceInr: Number(pkgPrice),
                    moduleIds: data.modules.map((m) => m.id),
                  }),
                });
                load();
              }}
            >
              Save Package
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Upload to Private R2 Bucket</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-indigo cursor-pointer">
              <Upload className="h-4 w-4" />
              <span>Select Private PDF / Video</span>
              <input
                type="file"
                className="sr-only"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) void uploadPrivateR2(file);
                }}
              />
            </label>
            {uploadedKey ? (
              <p className="font-mono text-xs text-success">
                R2 Private Key: {uploadedKey}
              </p>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Add Verified City Vendor &amp; Social Handle</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <Input
              placeholder="Vendor / Agency Name"
              value={vName}
              onChange={(e) => setVName(e.target.value)}
            />
            <Input
              placeholder="City (e.g. Indore, Bengaluru)"
              value={vCity}
              onChange={(e) => setVCity(e.target.value)}
            />
            <Input
              placeholder="Category (e.g. Bamboo Sticks & Charcoal)"
              value={vCategory}
              onChange={(e) => setVCategory(e.target.value)}
            />
            <Input
              placeholder="Phone / WhatsApp (+91 ...)"
              value={vPhone}
              onChange={(e) => setVPhone(e.target.value)}
            />
            <Input
              placeholder="Instagram Handle (@handle)"
              value={vInsta}
              onChange={(e) => setVInsta(e.target.value)}
            />
            <Input
              placeholder="Supply Specialty / MOQ"
              value={vSpecialty}
              onChange={(e) => setVSpecialty(e.target.value)}
            />
          </div>
          <Button
            variant="consultancy"
            onClick={async () => {
              await apiFetch("/api/admin/consultancy", {
                method: "POST",
                body: JSON.stringify({
                  entity: "supplier",
                  supplierName: vName,
                  city: vCity,
                  category: vCategory,
                  phone: vPhone,
                  whatsappNumber: vPhone,
                  instagramHandle: vInsta || null,
                  supplySpecialty: vSpecialty || null,
                }),
              });
              setVName("");
              setVPhone("");
              setVInsta("");
              setVSpecialty("");
              load();
            }}
          >
            Publish City Vendor
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

export function AdminStudentsPage() {
  const [data, setData] = React.useState<{
    students: Array<{ id: string; name: string; email: string }>;
    enrollments: Array<{ id: string; userId: string; status: string }>;
    packages: Array<{ id: string; name: string }>;
  }>({ students: [], enrollments: [], packages: [] });
  const [userId, setUserId] = React.useState("");
  const [packageId, setPackageId] = React.useState("");

  const load = React.useCallback(() => {
    apiFetch<typeof data>("/api/admin/students")
      .then((res) => {
        setData(res.data);
        if (!userId && res.data.students[0]) setUserId(res.data.students[0].id);
        if (!packageId && res.data.packages[0])
          setPackageId(res.data.packages[0].id);
      })
      .catch(() => {});
  }, [userId, packageId]);

  React.useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl font-semibold">
        Students &amp; Enrollments
      </h1>
      <Card>
        <CardContent className="p-5 flex flex-wrap gap-3 items-center">
          <select
            value={userId}
            onChange={(e) => setUserId(e.target.value)}
            className="h-10 rounded border px-3 text-sm"
          >
            {data.students.map((s) => (
              <option key={s.id} value={s.id}>
                {s.email}
              </option>
            ))}
          </select>
          <select
            value={packageId}
            onChange={(e) => setPackageId(e.target.value)}
            className="h-10 rounded border px-3 text-sm"
          >
            {data.packages.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          <Button
            variant="primary"
            onClick={async () => {
              await apiFetch("/api/admin/students", {
                method: "POST",
                body: JSON.stringify({ userId, packageId, validityDays: 180 }),
              });
              load();
            }}
          >
            Grant Manual Access
          </Button>
        </CardContent>
      </Card>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Enrollment ID</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Action</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.enrollments.map((enr) => (
            <TableRow key={enr.id}>
              <TableCell className="font-mono text-xs">{enr.id}</TableCell>
              <TableCell>
                <Badge variant={enr.status === "active" ? "success" : "locked"}>
                  {enr.status}
                </Badge>
              </TableCell>
              <TableCell>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={async () => {
                    await apiFetch("/api/admin/students", {
                      method: "PATCH",
                      body: JSON.stringify({
                        enrollmentId: enr.id,
                        status: enr.status === "active" ? "revoked" : "active",
                      }),
                    });
                    load();
                  }}
                >
                  {enr.status === "active" ? "Revoke" : "Activate"}
                </Button>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

export function AdminPaymentsPage() {
  const [data, setData] = React.useState<{
    payments: Array<{
      id: string;
      razorpayOrderId: string;
      amountPaise: number;
      status: string;
    }>;
    webhookEvents: Array<{ id: string; eventId: string; eventType: string }>;
  }>({ payments: [], webhookEvents: [] });

  const load = React.useCallback(() => {
    apiFetch<typeof data>("/api/admin/payments")
      .then((res) => setData(res.data))
      .catch(() => {});
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl font-semibold">
        Razorpay Payments &amp; Webhooks
      </h1>
      <Tabs defaultValue="payments">
        <TabsList>
          <TabsTrigger value="payments">
            Payments ({data.payments.length})
          </TabsTrigger>
          <TabsTrigger value="webhooks">
            Webhooks ({data.webhookEvents.length})
          </TabsTrigger>
        </TabsList>
        <TabsContent value="payments">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Order ID</TableHead>
                <TableHead>Amount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Action</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.payments.map((p) => (
                <TableRow key={p.id}>
                  <TableCell className="font-mono text-xs">
                    {p.razorpayOrderId}
                  </TableCell>
                  <TableCell className="font-mono">
                    ₹{(p.amountPaise / 100).toLocaleString("en-IN")}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant={p.status === "captured" ? "success" : "locked"}
                    >
                      {p.status}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {p.status === "captured" ? (
                      <Button
                        variant="locked"
                        size="sm"
                        onClick={async () => {
                          await apiFetch("/api/admin/payments", {
                            method: "POST",
                            body: JSON.stringify({ paymentId: p.id }),
                          });
                          load();
                        }}
                      >
                        Refund &amp; Revoke
                      </Button>
                    ) : null}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TabsContent>
        <TabsContent value="webhooks">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Event ID</TableHead>
                <TableHead>Type</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.webhookEvents.map((w) => (
                <TableRow key={w.id}>
                  <TableCell className="font-mono text-xs">
                    {w.eventId}
                  </TableCell>
                  <TableCell>{w.eventType}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TabsContent>
      </Tabs>
    </div>
  );
}

export function AdminUsersPage() {
  const [data, setData] = React.useState<{
    users: Array<{ id: string; email: string; role: string; status: string }>;
    activityLogs: Array<{ id: string; action: string; entityType: string }>;
  }>({ users: [], activityLogs: [] });

  React.useEffect(() => {
    apiFetch<typeof data>("/api/admin/users")
      .then((res) => setData(res.data))
      .catch(() => {});
  }, []);

  return (
    <div className="space-y-6">
      <h1 className="font-serif text-3xl font-semibold">
        RBAC Users &amp; Audit Logs
      </h1>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Email</TableHead>
            <TableHead>Role</TableHead>
            <TableHead>Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {data.users.map((u) => (
            <TableRow key={u.id}>
              <TableCell className="font-mono text-xs">{u.email}</TableCell>
              <TableCell>
                <Badge variant="default">{u.role}</Badge>
              </TableCell>
              <TableCell>
                <Badge variant={u.status === "active" ? "success" : "locked"}>
                  {u.status}
                </Badge>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
