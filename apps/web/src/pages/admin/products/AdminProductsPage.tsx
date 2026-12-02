import * as React from "react";
import { Download } from "lucide-react";
import type {
  AdminProductsPayload,
  CategoryDto,
  ProductDto,
} from "@devashish/shared";
import {
  deleteAdminCatalogEntity,
  fetchAdminProducts,
  getAdminProductsCsvUrl,
  saveAdminCatalogEntity,
  uploadAdminStorageFile,
} from "@/api/admin";
import { Alert, Button, PageHeader } from "@/components/ui";
import { computeGstPrices, getFriendlyErrorMessage } from "@/lib/utils";
import { CategoryEditorCard } from "./CategoryEditorCard";
import { ProductCatalogTable } from "./ProductCatalogTable";
import { ProductEditorCard, type ProductFormValues } from "./ProductEditorCard";

const DEFAULT_IMAGE_URL = "/images/products/woody-oudh.webp";

function emptyProductForm(defaultCategoryId: string): ProductFormValues {
  return {
    isEditing: false,
    categoryId: defaultCategoryId,
    name: "",
    slug: "",
    sku: "",
    fragranceFamily: "Woody & Sandal",
    industries: [],
    shortDescription: "",
    price: "1200",
    moq: "Minimum order quantity 5 Kg",
    imageUrl: DEFAULT_IMAGE_URL,
    isFeatured: false,
    status: "published",
  };
}

export function AdminProductsPage() {
  const [data, setData] = React.useState<AdminProductsPayload>({
    categories: [],
    products: [],
  });
  const [catName, setCatName] = React.useState("");
  const [catSlug, setCatSlug] = React.useState("");
  const [form, setForm] = React.useState<ProductFormValues>(
    emptyProductForm(""),
  );
  const [uploadingImg, setUploadingImg] = React.useState(false);
  const [imgStatus, setImgStatus] = React.useState<string | null>(null);
  const [banner, setBanner] = React.useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);

  const load = React.useCallback(async () => {
    try {
      const payload = await fetchAdminProducts();
      setData(payload);
      setForm((prev) => ({
        ...prev,
        categoryId: prev.categoryId || payload.categories[0]?.id || "",
      }));
    } catch (err) {
      setBanner({
        type: "error",
        text: getFriendlyErrorMessage(err, "Unable to load product catalogue."),
      });
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  async function uploadProductImage(file: File) {
    setUploadingImg(true);
    setImgStatus(null);
    try {
      const res = await uploadAdminStorageFile(file, "public");
      if (res.publicUrl) {
        setForm((prev) => ({ ...prev, imageUrl: res.publicUrl! }));
        setImgStatus("Photo uploaded and ready to save.");
      }
    } catch (err) {
      setImgStatus(
        getFriendlyErrorMessage(
          err,
          "Could not upload image. Please try another file.",
        ),
      );
    } finally {
      setUploadingImg(false);
    }
  }

  async function saveCategory() {
    setBanner(null);
    try {
      await saveAdminCatalogEntity({
        entity: "category",
        name: catName.trim(),
        slug: catSlug.trim(),
      });
      setCatName("");
      setCatSlug("");
      setBanner({ type: "success", text: "Category saved." });
      await load();
    } catch (err) {
      setBanner({
        type: "error",
        text: getFriendlyErrorMessage(err, "Unable to save category."),
      });
    }
  }

  async function deleteCategory(id: string) {
    setBanner(null);
    try {
      await deleteAdminCatalogEntity("category", id);
      setBanner({ type: "success", text: "Category removed." });
      await load();
    } catch (err) {
      setBanner({
        type: "error",
        text: getFriendlyErrorMessage(
          err,
          "Could not remove category. Make sure no products are using it.",
        ),
      });
    }
  }

  async function saveProduct() {
    setBanner(null);
    const prices = computeGstPrices(form.price);
    const excl = prices?.exclGst ?? (Number(form.price) || 0);
    const incl = prices?.inclGst ?? Math.round(excl * 1.18);
    try {
      await saveAdminCatalogEntity({
        entity: "product",
        categoryId: form.categoryId,
        name: form.name.trim(),
        slug: form.slug.trim(),
        sku: form.sku.trim(),
        fragranceFamily: form.fragranceFamily.trim(),
        industries: form.industries,
        shortDescription: form.shortDescription.trim() || null,
        moq: form.moq.trim(),
        priceInr: excl,
        showPrice: excl > 0,
        isFeatured: form.isFeatured,
        specificationsJson: {
          priceExclGst: excl,
          priceInclGst: incl,
          gstPercent: "18%",
        },
        imagesJson: form.imageUrl
          ? [{ url: form.imageUrl, alt: form.name.trim() }]
          : [],
        status: form.status,
      });
      setBanner({
        type: "success",
        text: `Saved product "${form.name}".`,
      });
      setForm(emptyProductForm(data.categories[0]?.id ?? ""));
      setImgStatus(null);
      await load();
    } catch (err) {
      setBanner({
        type: "error",
        text: getFriendlyErrorMessage(err, "Unable to save product."),
      });
    }
  }

  async function deleteProduct(id: string) {
    setBanner(null);
    try {
      await deleteAdminCatalogEntity("product", id);
      setBanner({ type: "success", text: "Product removed." });
      await load();
    } catch (err) {
      setBanner({
        type: "error",
        text: getFriendlyErrorMessage(err, "Unable to remove product."),
      });
    }
  }

  function startEditProduct(p: ProductDto) {
    setForm({
      isEditing: true,
      categoryId: p.categoryId,
      name: p.name,
      sku: p.sku,
      slug: p.slug,
      fragranceFamily: p.fragranceFamily,
      industries: p.industries ?? [],
      shortDescription: p.shortDescription ?? "",
      moq: p.moq,
      isFeatured: p.isFeatured,
      status: p.status,
      price: p.priceInr !== null ? String(p.priceInr) : "",
      imageUrl: p.imagesJson?.[0]?.url ?? DEFAULT_IMAGE_URL,
    });
    setImgStatus(null);
  }

  function startEditCategory(cat: CategoryDto) {
    setCatName(cat.name);
    setCatSlug(cat.slug);
  }

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Catalog & Rate Sheet"
        title="Products, Pricing & Categories"
        actions={
          <Button asChild variant="outline" size="sm">
            <a href={getAdminProductsCsvUrl()}>
              <Download className="h-3.5 w-3.5" aria-hidden="true" /> Export
              Price Sheet (CSV)
            </a>
          </Button>
        }
      />

      {banner ? <Alert variant={banner.type}>{banner.text}</Alert> : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <CategoryEditorCard
          categories={data.categories}
          name={catName}
          slug={catSlug}
          onNameChange={setCatName}
          onSlugChange={setCatSlug}
          onSave={saveCategory}
          onEditCategory={startEditCategory}
          onDeleteCategory={deleteCategory}
        />

        <ProductEditorCard
          categories={data.categories}
          values={form}
          uploadingImg={uploadingImg}
          imgStatus={imgStatus}
          onChange={(patch) => setForm((prev) => ({ ...prev, ...patch }))}
          onUploadImage={(file) => void uploadProductImage(file)}
          onSave={saveProduct}
          onReset={() => {
            setForm(emptyProductForm(data.categories[0]?.id ?? ""));
            setImgStatus(null);
          }}
        />
      </div>

      <ProductCatalogTable
        products={data.products}
        onEdit={startEditProduct}
        onDelete={deleteProduct}
      />
    </div>
  );
}
