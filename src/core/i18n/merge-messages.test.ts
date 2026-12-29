import { describe, expect, it } from "vitest";

import { mergeMessages } from "./merge-messages";

describe("mergeMessages", () => {
  it("puts each module's messages under its own namespace", () => {
    const merged = mergeMessages({ common: { appName: "Lumbre" } }, [
      { moduleId: "reading", messages: { title: "Lecturas" } },
    ]);
    expect(merged).toEqual({ common: { appName: "Lumbre" }, reading: { title: "Lecturas" } });
  });

  it("does not modify its inputs", () => {
    const core = { common: { appName: "Lumbre" } };
    mergeMessages(core, [{ moduleId: "reading", messages: { title: "Lecturas" } }]);
    expect(core).toEqual({ common: { appName: "Lumbre" } });
  });

  it("rejects a module whose id clashes with a core namespace", () => {
    expect(() =>
      mergeMessages({ common: { appName: "Lumbre" } }, [{ moduleId: "common", messages: {} }]),
    ).toThrow(/"common"/);
  });

  it("rejects two modules with the same id", () => {
    expect(() =>
      mergeMessages({}, [
        { moduleId: "reading", messages: {} },
        { moduleId: "reading", messages: {} },
      ]),
    ).toThrow(/"reading"/);
  });
});
