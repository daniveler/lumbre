"use client";

import { useTranslations } from "next-intl";
import { useEffect, useId, useRef, useState } from "react";

import { COVER_MAX_BYTES, coverTypes } from "../../domain/covers";
import { BookCover } from "../book-cover";

/**
 * A book's cover in a form: the current one (in "Añadir libro", the provider's, submitted as `coverUrl` to be
 * copied on save), a file the user picks (submitted as `cover`) or none (`removeCover`). Type and size are
 * checked here for quick feedback and again on the server, which also reads the type from the bytes.
 */
export function CoverPicker({
  initialCover,
  submitsUrl = false,
  title,
  error,
}: {
  initialCover: string | null;
  /** Send `initialCover` as `coverUrl` (a provider's cover the server copies). */
  submitsUrl?: boolean;
  title: string;
  error?: string;
}) {
  const t = useTranslations("reading.add.form");
  const ids = { input: useId(), hint: useId(), error: useId() };
  const input = useRef<HTMLInputElement>(null);
  /** The picked file's object URL; revoked when replaced and on unmount. */
  const [preview, setPreview] = useState<string | null>(null);
  const [removed, setRemoved] = useState(false);
  const [localError, setLocalError] = useState<string | null>(null);

  const latestPreview = useRef<string | null>(null);
  useEffect(
    () => () => {
      if (latestPreview.current) {
        URL.revokeObjectURL(latestPreview.current);
      }
    },
    [],
  );

  const showFile = (file: File | null) => {
    if (latestPreview.current) {
      URL.revokeObjectURL(latestPreview.current);
    }
    latestPreview.current = file && URL.createObjectURL(file);
    setPreview(latestPreview.current);
  };

  const shown = preview ?? (removed ? null : initialCover);
  const message = localError ?? error;

  const pick = (picked: File | undefined) => {
    setLocalError(null);
    if (!picked) {
      return;
    }
    if (!(coverTypes as readonly string[]).includes(picked.type)) {
      setLocalError(t("errors.coverType"));
    } else if (picked.size > COVER_MAX_BYTES) {
      setLocalError(t("errors.coverSize"));
    } else {
      showFile(picked);
      return;
    }
    if (input.current) {
      input.current.value = "";
    }
  };

  const remove = () => {
    setLocalError(null);
    if (preview) {
      showFile(null);
      if (input.current) {
        input.current.value = "";
      }
      return;
    }
    setRemoved(true);
  };

  return (
    <div className="flex items-end gap-4 sm:flex-col sm:items-stretch sm:gap-3">
      <BookCover
        src={shown}
        title={title}
        sizes="(min-width: 640px) 180px, 96px"
        className="w-24 shrink-0 sm:w-full"
      />
      <div className="flex flex-col items-start gap-1 sm:items-center">
        <label
          htmlFor={ids.input}
          className="cursor-pointer rounded-md py-1 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline has-[:focus-visible]:ring-3"
        >
          {shown ? t("changeCover") : t("addCover")}
        </label>
        <input
          ref={input}
          id={ids.input}
          type="file"
          name="cover"
          accept={coverTypes.join(",")}
          aria-describedby={message ? ids.error : ids.hint}
          aria-invalid={message ? true : undefined}
          onChange={(event) => pick(event.target.files?.[0])}
          className="sr-only"
        />
        {shown && (
          <button
            type="button"
            onClick={remove}
            className="py-1 text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
          >
            {t("removeCover")}
          </button>
        )}
        {submitsUrl && initialCover && <input type="hidden" name="coverUrl" value={initialCover} />}
        {removed && !preview && <input type="hidden" name="removeCover" value="1" />}
        {message ? (
          <p id={ids.error} className="text-sm text-destructive sm:text-center">
            {message}
          </p>
        ) : (
          <p id={ids.hint} className="text-xs text-muted-foreground sm:text-center">
            {t("coverHint")}
          </p>
        )}
      </div>
    </div>
  );
}
