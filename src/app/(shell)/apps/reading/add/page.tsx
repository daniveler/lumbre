import { Suspense } from "react";

import { AddBookPage } from "@/modules/reading/ui/add-book-page";
import { requireEnabledModule } from "@/registry/enabled-modules";

export default function ReadingAddPage() {
  return (
    <Suspense>
      <EnabledAddBookPage />
    </Suspense>
  );
}

async function EnabledAddBookPage() {
  await requireEnabledModule("reading");
  return <AddBookPage />;
}
