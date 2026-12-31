import { coverResponse } from "@/modules/reading/data/cover-response";

export async function GET(_request: Request, ctx: RouteContext<"/apps/reading/covers/[...path]">) {
  const { path } = await ctx.params;
  return coverResponse(path);
}
