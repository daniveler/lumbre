import { NotFoundMessage } from "@/core/ui/not-found-message";

/** `notFound()` in a signed-in page (e.g. an app the user disabled): keeps the sidebar and top bar. */
export default function ShellNotFound() {
  return <NotFoundMessage />;
}
