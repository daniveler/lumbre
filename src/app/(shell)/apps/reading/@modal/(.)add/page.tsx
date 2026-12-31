import { Suspense } from "react";

import { AddBookDialogPage } from "@/modules/reading/ui/add-book-page";
import { requireEnabledModule } from "@/registry/enabled-modules";

/** "Añadir libro" opened from the library: a dialog over it. Opened directly, `add/page.tsx` renders a page. */
export default function AddBookModal() {
  return (
    <Suspense>
      <EnabledAddBookDialog />
    </Suspense>
  );
}

async function EnabledAddBookDialog() {
  await requireEnabledModule("reading");
  return <AddBookDialogPage />;
}
