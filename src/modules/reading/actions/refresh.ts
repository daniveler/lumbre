import { revalidatePath } from "next/cache";

/** Every Reading page shows book data (library, book pages, the add dialog over the library). */
export function refreshReading() {
  revalidatePath("/(shell)/apps/reading", "layout");
}
