import { Suspense } from "react";

import { LibraryPage } from "@/modules/reading/ui/library-page";
import { requireEnabledModule } from "@/registry/enabled-modules";

export default function ReadingPage(props: PageProps<"/apps/reading">) {
  return (
    <Suspense>
      <EnabledLibrary {...props} />
    </Suspense>
  );
}

async function EnabledLibrary({ searchParams }: PageProps<"/apps/reading">) {
  await requireEnabledModule("reading");
  return <LibraryPage searchParams={await searchParams} />;
}
