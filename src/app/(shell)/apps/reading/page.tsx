import { Suspense } from "react";

import { ReadingHome } from "@/modules/reading/ui/reading-home";
import { requireEnabledModule } from "@/registry/enabled-modules";

export default function ReadingPage() {
  return (
    <Suspense>
      <EnabledReadingHome />
    </Suspense>
  );
}

async function EnabledReadingHome() {
  await requireEnabledModule("reading");
  return <ReadingHome />;
}
