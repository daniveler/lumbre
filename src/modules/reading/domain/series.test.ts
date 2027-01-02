import { describe, expect, it } from "vitest";

import { detectSeries, seriesSuggestion } from "./series";

const series = (name: string, number: string) => ({ name, number });

describe("detectSeries", () => {
  // Every book title in the owner's Notion export (docs/specs/reading.md, "Series").
  it.each([
    ["Nacidos de la Bruma. El Imperio Final.", null],
    [
      "El Camino de los Reyes. El Archivo de las Tormentas (I)",
      series("El Archivo de las Tormentas", "1"),
    ],
    ["Nacidos de la Bruma. El Pozo de la Ascensión.", null],
    ["Arena Blanca Vol. 1-3", series("Arena Blanca", "1")],
    [
      "Palabras Radiantes. El Archivo de las Tormentas (II)",
      series("El Archivo de las Tormentas", "2"),
    ],
    ["El Problema de los Tres Cuerpos", null],
    ["Ten Peor Coche que tu Vecino", null],
    ["Más allá del muro del sueño y otros relatos", null],
    ["Necronomicón", null],
    ["Las Cinco Reglas para Invertir en Acciones con Éxito", null],
    ["La Catedral ", null],
    ["La Península de las Casas Vacías", null],
    ["Cuando la Tormenta Pase", null],
    ["Hábitos Atómicos", null],
    ["Blackwater I. La Riada", series("Blackwater", "1")],
    ["Blackwater II. El Dique", series("Blackwater", "2")],
    ["Blackwater III. La Casa", series("Blackwater", "3")],
    ["Blackwater IV. La Guerra", series("Blackwater", "4")],
    ["Blackwater V. La Fortuna", series("Blackwater", "5")],
    ["La Lluvia. Blackwater VI", series("Blackwater", "6")],
    ["Frankenstein o El Moderno Prometeo", null],
    ["Rimas y Leyendas", null],
    ["Watchmen. Parte 1", series("Watchmen", "1")],
    ["Watchmen. Parte 2", series("Watchmen", "2")],
    ["Cumbres Borrascosas", null],
    ["Yo, Robot", null],
    ["El Señor de las Moscas", null],
    ["Rebelión en la Granja", null],
    ["El Jugador", null],
    ["V de Vendetta", null],
    ["Crónica de una Muerte Anunciada", null],
  ])("Notion: %s", (title, expected) => {
    expect(detectSeries(title)).toEqual(expected);
  });

  it.each([
    ["The Way of Kings (The Stormlight Archive, #1)", series("The Stormlight Archive", "1")],
    ["Juego de tronos (Canción de hielo y fuego 1)", series("Canción de hielo y fuego", "1")],
    ["Saga, Vol. 3", series("Saga", "3")],
    ["Dune: Libro 2", series("Dune", "2")],
    ["Sandman - Tomo 4", series("Sandman", "4")],
    ["The Expanse 2.5", series("The Expanse", "2.5")],
    ["Harry Potter 7", series("Harry Potter", "7")],
    ["Mistborn: The Final Empire", null],
    ["Fahrenheit 451", null],
    ["1984", null],
    ["Malcolm X", null],
    ["Parte 2", null],
    ["El Quijote (edición ilustrada)", null],
    ["", null],
  ])("%s", (title, expected) => {
    expect(detectSeries(title)).toEqual(expected);
  });
});

describe("seriesSuggestion", () => {
  const book: Omit<Parameters<typeof seriesSuggestion>[0], "seriesConfirmed"> = {
    title: "Blackwater II. El Dique",
    seriesName: null,
    seriesNumber: null,
  };

  it("suggests the series in the title until the user answers", () => {
    expect(seriesSuggestion({ ...book, seriesConfirmed: false })).toEqual(
      series("Blackwater", "2"),
    );
    expect(seriesSuggestion({ ...book, seriesConfirmed: true })).toBeNull();
  });

  it("asks about a series stored without confirmation (an import) before guessing", () => {
    expect(
      seriesSuggestion({
        ...book,
        seriesName: "McDowell",
        seriesNumber: null,
        seriesConfirmed: false,
      }),
    ).toEqual({ name: "McDowell", number: null });
  });

  it("has nothing to ask when the title names no series", () => {
    expect(
      seriesSuggestion({ ...book, title: "Cumbres Borrascosas", seriesConfirmed: false }),
    ).toBeNull();
  });
});
