import type { Metadata } from "next";
import Link from "next/link";
import { io } from "next/cache";
import { Suspense } from "react";
import { CategoriesSkel } from "@/components/admin/skeletons";
import { EmptyRow, PageHead, Table } from "@/components/admin/ui";
import { ActionForm } from "@/components/host/ActionForm";
import { LinkPending } from "@/components/ui/LinkPending";
import { SubmitButton } from "@/components/ui/SubmitButton";
import { MAX_PHOTO_BYTES, PHOTO_ACCEPT } from "@/app/host/(app)/profile/photoFile";
import { requireAdmin } from "@/lib/services/auth";
import { categoryUse, listCategories, type CategoryView } from "@/lib/services/categories";
import { addCategory, removeCategory, removeCategoryPhoto, renameCategory, replaceCategoryPhoto } from "./actions";

export const metadata: Metadata = { title: "Categories" };

const MAX_LABEL = 30;
const tooBig = "That photo is larger than 5 MB.";

export default function CategoriesPage({ searchParams }: PageProps<"/admin/categories">) {
  return (
    <Suspense fallback={<CategoriesSkel />}>
      <Categories searchParams={searchParams} />
    </Suspense>
  );
}

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);
const tours = (n: number) => `${n} ${n === 1 ? "tour" : "tours"}`;

async function Categories({ searchParams }: { searchParams: PageProps<"/admin/categories">["searchParams"] }) {
  await io(); // requireAdmin reads the clock
  await requireAdmin();
  const [categories, use, params] = await Promise.all([listCategories(), categoryUse(), searchParams]);
  const edit = one(params.edit);
  const chosen = edit ? categories.find((c) => c.slug === edit) : undefined;
  return (
    <>
      <PageHead title="Categories">
        <span className="text-soft">The interests guests pick and hosts tag their tours with</span>
      </PageHead>

      <section className="panel grid gap-3 p-5" aria-labelledby="add">
        <h2 id="add" className="text-lg font-extrabold">
          Add a category
        </h2>
        <ActionForm action={addCategory} maxFileBytes={MAX_PHOTO_BYTES} fileTooBig={tooBig} className="grid gap-3">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="new-label">
                Name
              </label>
              <input className="inp" id="new-label" name="label" required maxLength={MAX_LABEL} />
            </div>
            <div>
              <label className="label" htmlFor="new-photo">
                Photo (optional, JPEG, PNG or WebP, up to 5 MB)
              </label>
              <input className="inp" id="new-photo" name="photo" type="file" accept={PHOTO_ACCEPT} />
            </div>
          </div>
          <div>
            <SubmitButton className="btn" busyLabel="Adding…" doneLabel="Added">
              Add the category
            </SubmitButton>
          </div>
        </ActionForm>
      </section>

      <Table label="All categories" head={["Photo", "Name", "Slug", "Tours using it", "Actions"]}>
        {categories.length === 0 && <EmptyRow span={5}>No categories yet.</EmptyRow>}
        {categories.map((c) => (
          <tr key={c.slug} className={c.slug === chosen?.slug ? "bg-card" : undefined}>
            <td>
              <Thumb c={c} />
            </td>
            <td className="font-bold">{c.label}</td>
            <td className="font-mono text-soft">{c.slug}</td>
            <td>{tours(use.get(c.slug) ?? 0)}</td>
            <td>
              <Link className="btn-line px-3 py-1.5 text-sm" href={`/admin/categories?edit=${encodeURIComponent(c.slug)}#edit`}>
                Edit
                <LinkPending variant="spinner" />
              </Link>
            </td>
          </tr>
        ))}
      </Table>

      {edit && !chosen && <p className="note-bad">This category no longer exists.</p>}
      {/* Not optimistic: names are cleaned and checked by the server, and a delete leaves the edit panel.
          Each button shows it is working, then "Added"/"Renamed"/"Uploaded" when the page stays. */}
      {chosen && <Edit key={chosen.slug} c={chosen} used={use.get(chosen.slug) ?? 0} />}
    </>
  );
}

function Thumb({ c, size = 48 }: { c: CategoryView; size?: number }) {
  return c.photoUrl ? (
    // eslint-disable-next-line @next/next/no-img-element -- uploaded and built-in photos of any size
    <img src={c.photoUrl} alt="" className="aspect-[4/3] border border-line object-cover" style={{ width: size }} />
  ) : (
    <span className="grid aspect-[4/3] place-items-center border border-dashed border-line text-xs text-mute" style={{ width: size }}>
      None
    </span>
  );
}

/** Everything that can change about one category: name, photo, and deleting it while no tour uses it. */
function Edit({ c, used }: { c: CategoryView; used: number }) {
  const slug = <input type="hidden" name="slug" value={c.slug} />;
  return (
    <section id="edit" className="panel grid scroll-mt-24 gap-5 border-acc p-5" aria-labelledby="edit-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <h2 id="edit-title" className="text-xl font-extrabold">
          {c.label}
        </h2>
        <Link className="btn-line px-3 py-1.5 text-sm" href="/admin/categories">
          Close
          <LinkPending variant="spinner" />
        </Link>
      </div>

      <ActionForm action={renameCategory} className="grid gap-2">
        {slug}
        <label className="label" htmlFor="edit-label">
          Name
        </label>
        <div className="flex flex-wrap gap-2">
          <input className="inp max-w-sm" id="edit-label" name="label" required maxLength={MAX_LABEL} defaultValue={c.label} />
          <SubmitButton className="btn-line" busyLabel="Renaming…" doneLabel="Renamed">
            Rename
          </SubmitButton>
        </div>
        <p className="text-sm text-mute">The slug stays {c.slug}, so tours keep their category.</p>
      </ActionForm>

      <div className="grid gap-3 border-t border-line pt-4">
        <span className="label">Photo</span>
        <div className="flex flex-wrap items-start gap-4">
          <Thumb c={c} size={160} />
          <div className="grid gap-3">
            <ActionForm action={replaceCategoryPhoto} maxFileBytes={MAX_PHOTO_BYTES} fileTooBig={tooBig} className="grid gap-2">
              {slug}
              <label className="sr-only" htmlFor="edit-photo">
                New photo
              </label>
              <input className="inp" id="edit-photo" name="photo" type="file" accept={PHOTO_ACCEPT} required />
              <div>
                <SubmitButton className="btn-line" busyLabel="Uploading…" doneLabel="Uploaded">
                  {c.photoUrl ? "Replace the photo" : "Add a photo"}
                </SubmitButton>
              </div>
            </ActionForm>
            {c.photoUrl && (
              <ActionForm action={removeCategoryPhoto}>
                {slug}
                <SubmitButton className="btn-line" busyLabel="Removing…">
                  Remove the photo
                </SubmitButton>
              </ActionForm>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-2 border-t border-line pt-4">
        <span className="label">Delete</span>
        {used > 0 ? (
          <>
            <div>
              <button type="button" className="btn-line" disabled aria-describedby="delete-why">
                Delete the category
              </button>
            </div>
            <p id="delete-why" className="text-sm text-soft">
              {tours(used)} {used === 1 ? "uses" : "use"} this category, so it cannot be deleted. Change those tours first.
            </p>
          </>
        ) : (
          <ActionForm action={removeCategory} className="grid gap-2">
            {slug}
            <p className="text-sm text-soft">No tour uses it. Deleting cannot be undone.</p>
            <div>
              <SubmitButton className="btn-line" busyLabel="Deleting…">
                Delete the category
              </SubmitButton>
            </div>
          </ActionForm>
        )}
      </div>
    </section>
  );
}
