import { Suspense } from "react";

import { ReadingSettingsPage } from "@/modules/reading/ui/settings-page";
import { requireEnabledModule } from "@/registry/enabled-modules";

export default function ReadingSettingsRoute() {
  return (
    <Suspense>
      <EnabledSettings />
    </Suspense>
  );
}

async function EnabledSettings() {
  await requireEnabledModule("reading");
  return <ReadingSettingsPage />;
}
