import { act, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";

import es from "@/core/i18n/messages/es.json";

import type { AddBookState, SearchBooksResult } from "../../actions/state";
import { initialAddBookState } from "../../actions/state";
import reading from "../../i18n/es.json";
import { candidate } from "../../integrations/test-helpers";
import { AddBook } from "./add-book";

const forest = candidate({
  externalId: "forest",
  title: "El bosque oscuro",
  publishedYear: 2017,
  pageCount: 709,
});
const problem = candidate({ externalId: "problem", title: "El problema de los tres cuerpos" });

function setup({
  search = vi.fn(async (): Promise<SearchBooksResult> => ({ status: "ok", results: [forest] })),
  addBook = vi.fn(async (): Promise<AddBookState> => initialAddBookState),
} = {}) {
  render(
    <NextIntlClientProvider locale="es" messages={{ ...es, reading }} timeZone="Europe/Madrid">
      <AddBook searchBooks={search} addBook={addBook} />
    </NextIntlClientProvider>,
  );
  return { search, addBook };
}

const searchBox = () => screen.getByRole("searchbox", { name: "Título, autor o ISBN" });
const type = (text: string) => fireEvent.change(searchBox(), { target: { value: text } });

/** A promise the test resolves when it wants (to answer searches out of order). */
function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((done) => (resolve = done));
  return { promise, resolve };
}

describe("AddBook", () => {
  it("searches once the user pauses and shows the results", async () => {
    const { search } = setup();
    type("bo");
    type("bosque");
    expect(await screen.findByRole("button", { name: /El bosque oscuro/ })).toBeDefined();
    expect(search).toHaveBeenCalledTimes(1);
    expect(search).toHaveBeenCalledWith("bosque");
    expect(screen.getByText("Cixin Liu · 2017 · 709 págs.")).toBeDefined();
    expect(screen.getByRole("status").textContent).toBe("1 resultado");
    expect(screen.getByText("Resultados de Google Books")).toBeDefined();
  });

  it("shows only the latest search's answer, whatever order the answers arrive in", async () => {
    const first = deferred<SearchBooksResult>();
    const second = deferred<SearchBooksResult>();
    const search = vi.fn().mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    setup({ search });
    type("bosque");
    await waitFor(() => expect(search).toHaveBeenCalledTimes(1));
    type("problema");
    await waitFor(() => expect(search).toHaveBeenCalledTimes(2));
    await act(async () => second.resolve({ status: "ok", results: [problem] }));
    await act(async () => first.resolve({ status: "ok", results: [forest] }));
    expect(screen.getByRole("button", { name: /El problema de los tres cuerpos/ })).toBeDefined();
    expect(screen.queryByRole("button", { name: /El bosque oscuro/ })).toBeNull();
  });

  it("does not search one character", async () => {
    const { search } = setup();
    type("b");
    await new Promise((done) => setTimeout(done, 500));
    expect(search).not.toHaveBeenCalled();
  });

  it("offers a retry when search is unavailable, and adding by hand", async () => {
    const search = vi
      .fn()
      .mockResolvedValueOnce({ status: "unavailable" })
      .mockResolvedValueOnce({ status: "ok", results: [forest] });
    setup({ search });
    type("bosque");
    expect((await screen.findByRole("alert")).textContent).toContain(
      "La búsqueda no está disponible",
    );
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByRole("button", { name: /El bosque oscuro/ })).toBeDefined();
    expect(screen.getByRole("button", { name: "Añadir a mano" })).toBeDefined();
  });

  it("reviews a result pre-filled and goes back to the same results", async () => {
    setup();
    type("bosque");
    fireEvent.click(await screen.findByRole("button", { name: /El bosque oscuro/ }));

    expect(screen.getByText("Paso 2 de 2 · Revisa y completa")).toBeDefined();
    expect((screen.getByRole("textbox", { name: "Título" }) as HTMLInputElement).value).toBe(
      "El bosque oscuro",
    );
    expect((screen.getByRole("textbox", { name: "Autor" }) as HTMLInputElement).value).toBe(
      "Cixin Liu",
    );
    expect((screen.getByRole("textbox", { name: "Páginas" }) as HTMLInputElement).value).toBe(
      "709",
    );

    fireEvent.click(screen.getByRole("button", { name: "Atrás" }));
    expect((searchBox() as HTMLInputElement).value).toBe("bosque");
    expect(screen.getByRole("button", { name: /El bosque oscuro/ })).toBeDefined();
  });

  it("asks for the dates and rating only when the book has been read", async () => {
    setup();
    fireEvent.click(screen.getByRole("button", { name: "Añadir a mano" }));
    expect((screen.getByRole("textbox", { name: "Título" }) as HTMLInputElement).value).toBe("");
    expect(screen.queryByLabelText("Terminado el")).toBeNull();

    const status = screen.getByRole("combobox", { name: "Estado" });
    fireEvent.change(status, { target: { value: "reading" } });
    expect(screen.getByLabelText("Empezado el")).toBeDefined();
    expect(screen.queryByRole("group", { name: "Valoración" })).toBeNull();

    fireEvent.change(status, { target: { value: "read" } });
    expect(screen.getByLabelText("Terminado el")).toBeDefined();
    expect(screen.getByRole("group", { name: "Valoración" })).toBeDefined();
  });

  it("keeps what was typed and shows the server's errors", async () => {
    const addBook = vi.fn(async () => ({
      ...initialAddBookState,
      errors: { authors: "required" as const },
    }));
    setup({ addBook });
    fireEvent.click(screen.getByRole("button", { name: "Añadir a mano" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Título" }), {
      target: { value: "Sin autor" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Añadir a mi biblioteca" }));

    expect(await screen.findByText("Este campo es obligatorio.")).toBeDefined();
    const sent = (addBook.mock.calls[0] as unknown as [AddBookState, FormData])[1];
    expect(sent.get("source")).toBe("manual");
    expect(sent.get("title")).toBe("Sin autor");
    expect((screen.getByRole("textbox", { name: "Título" }) as HTMLInputElement).value).toBe(
      "Sin autor",
    );
    expect(screen.getByRole("textbox", { name: "Autor" }).getAttribute("aria-invalid")).toBe(
      "true",
    );
  });
});
