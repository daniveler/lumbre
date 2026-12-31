import { BookOpenIcon, PlusIcon } from "lucide-react";
import { cookies } from "next/headers";
import Link from "next/link";
import { getTranslations } from "next-intl/server";

import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/core/auth/current-user";

import { listLibraryBooks } from "../data/library";
import { parseLibraryFilters } from "../domain/library";
import { LIBRARY_VIEW_COOKIE, parseLibraryView } from "../domain/library-view";
import { Library } from "./library/library";
import { ReadingHeader } from "./reading-header";

type SearchParams = Record<string, string | string[] | undefined>;

function toUrlSearchParams(params: SearchParams): URLSearchParams {
  const result = new URLSearchParams();
  for (const [name, value] of Object.entries(params)) {
    const first = Array.isArray(value) ? value[0] : value;
    if (first !== undefined) {
      result.set(name, first);
    }
  }
  return result;
}

/** `/apps/reading`: the library (T-044). */
export async function LibraryPage({ searchParams }: { searchParams: SearchParams }) {
  const user = await getCurrentUser();
  const view = parseLibraryView((await cookies()).get(LIBRARY_VIEW_COOKIE)?.value);
  const books = await listLibraryBooks(user.id, new Date());

  return (
    <div className="flex flex-col gap-7">
      <ReadingHeader />
      {books.length === 0 ? (
        <EmptyLibrary />
      ) : (
        <Library
          books={books}
          initialFilters={parseLibraryFilters(toUrlSearchParams(searchParams))}
          initialView={view}
        />
      )}
    </div>
  );
}

async function EmptyLibrary() {
  const t = await getTranslations("reading.library.empty");
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed px-6 py-14 text-center">
      <BookOpenIcon aria-hidden="true" className="size-8 text-muted-foreground" />
      <h2 className="text-lg font-semibold">{t("title")}</h2>
      <p className="max-w-sm text-sm text-muted-foreground">{t("description")}</p>
      <Button asChild className="mt-2">
        <Link href="/apps/reading/add">
          <PlusIcon aria-hidden="true" />
          {t("action")}
        </Link>
      </Button>
    </div>
  );
}
