import { NotFoundMessage } from "@/core/ui/not-found-message";

/** Unknown URLs, and `notFound()` outside the shell. */
export default function NotFound() {
  return (
    <main className="flex min-h-svh flex-col">
      <NotFoundMessage />
    </main>
  );
}
