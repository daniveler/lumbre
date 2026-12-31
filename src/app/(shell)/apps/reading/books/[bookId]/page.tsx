import { Suspense } from "react";

import { BookPage } from "@/modules/reading/ui/book-page";
import { requireEnabledModule } from "@/registry/enabled-modules";

export default function ReadingBookPage(props: PageProps<"/apps/reading/books/[bookId]">) {
  return (
    <Suspense>
      <EnabledBookPage {...props} />
    </Suspense>
  );
}

async function EnabledBookPage({
  params,
  searchParams,
}: PageProps<"/apps/reading/books/[bookId]">) {
  await requireEnabledModule("reading");
  const [{ bookId }, { notice }] = await Promise.all([params, searchParams]);
  return <BookPage bookId={bookId} notice={typeof notice === "string" ? notice : undefined} />;
}
