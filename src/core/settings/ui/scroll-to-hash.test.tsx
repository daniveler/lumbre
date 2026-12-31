import { render } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ScrollToHash } from "./scroll-to-hash";

function section(id: string) {
  const element = document.createElement("section");
  element.id = id;
  element.scrollIntoView = vi.fn();
  document.body.append(element);
  return element;
}

afterEach(() => {
  document.body.replaceChildren();
  window.history.replaceState(null, "", "/");
});

describe("ScrollToHash", () => {
  it("scrolls to the section named in the hash", () => {
    const apps = section("apps");
    const other = section("account");
    window.history.replaceState(null, "", "/settings#apps");
    render(<ScrollToHash />);
    expect(apps.scrollIntoView).toHaveBeenCalledWith({ block: "start" });
    expect(other.scrollIntoView).not.toHaveBeenCalled();
  });

  it("does nothing without a hash, or when nothing has that id", () => {
    const apps = section("apps");
    window.history.replaceState(null, "", "/settings");
    render(<ScrollToHash />);
    window.history.replaceState(null, "", "/settings#missing");
    render(<ScrollToHash />);
    expect(apps.scrollIntoView).not.toHaveBeenCalled();
  });
});
