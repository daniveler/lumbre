"use client";

import { useRouter } from "next/navigation";
import { Dialog as DialogPrimitive } from "radix-ui";
import type { ComponentProps } from "react";

import { AddBook } from "./add-book";

/**
 * "Añadir libro" over the library (A2): opened by intercepting `/apps/reading/add` from the library, so the URL
 * can still be shared or reloaded (then it is a page). Closing goes back to the library. Full screen on mobile.
 */
export function AddBookDialog(props: Omit<ComponentProps<typeof AddBook>, "inDialog">) {
  const router = useRouter();
  const close = () => router.back();
  return (
    <DialogPrimitive.Root open onOpenChange={(open) => !open && close()}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-black/60 data-open:animate-in data-open:fade-in-0" />
        <DialogPrimitive.Content
          aria-describedby={undefined}
          onPointerDown={(event) => {
            // The content fills the screen to scroll a tall card; a click beside the card closes, as outside.
            if (event.target === event.currentTarget) close();
          }}
          className="fixed inset-0 z-50 overflow-y-auto bg-background p-4 outline-none sm:bg-transparent sm:px-6 sm:py-16"
        >
          <AddBook {...props} inDialog />
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}
