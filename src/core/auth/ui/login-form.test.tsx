import { fireEvent, screen } from "@testing-library/react";
import { beforeEach, expect, test, vi } from "vitest";

import { renderWithIntl } from "@/test/render-with-intl";

import type { LoginState } from "../form-state";
import { LoginForm } from "./login-form";

const signIn = vi.hoisted(() =>
  vi.fn<(state: LoginState, data: FormData) => Promise<LoginState>>(),
);
vi.mock("../actions", () => ({ signIn }));

beforeEach(() => {
  signIn.mockReset();
});

function submit() {
  fireEvent.click(screen.getByRole("button", { name: "Iniciar sesión" }));
}

test("sends the email, password and next path to the sign-in action", async () => {
  signIn.mockResolvedValue({ email: "", fieldErrors: {}, formError: null });
  renderWithIntl(
    <LoginForm
      showForgotPassword
      nextField={<input type="hidden" name="next" value="/apps/reading" />}
    />,
  );

  fireEvent.change(screen.getByLabelText("Correo electrónico"), {
    target: { value: "daniel@example.com" },
  });
  fireEvent.change(screen.getByLabelText("Contraseña"), { target: { value: "secret" } });
  submit();

  await vi.waitFor(() => expect(signIn).toHaveBeenCalledOnce());
  const data = signIn.mock.calls[0]![1];
  expect(Object.fromEntries(data)).toEqual({
    email: "daniel@example.com",
    password: "secret",
    next: "/apps/reading",
  });
});

test("shows field errors next to their inputs", async () => {
  signIn.mockResolvedValue({
    email: "nope",
    fieldErrors: { email: "invalidEmail", password: "passwordRequired" },
    formError: null,
  });
  renderWithIntl(<LoginForm showForgotPassword />);
  submit();

  const email = screen.getByLabelText("Correo electrónico");
  expect(await screen.findByText("Introduce un correo electrónico válido.")).toBeDefined();
  expect(email.getAttribute("aria-invalid")).toBe("true");
  const emailError = screen.getByText("Introduce un correo electrónico válido.");
  expect(email.getAttribute("aria-describedby")).toBe(emailError.id);
  expect(screen.getByText("Introduce tu contraseña.")).toBeDefined();
});

test("announces a form error in the user's language", async () => {
  signIn.mockResolvedValue({ email: "a@b.es", fieldErrors: {}, formError: "tooManyRequests" });
  renderWithIntl(<LoginForm showForgotPassword />, { locale: "en" });
  fireEvent.click(screen.getByRole("button", { name: "Sign in" }));

  expect((await screen.findByRole("alert")).textContent).toBe(
    "Too many attempts. Wait a few minutes and try again.",
  );
});

test("links to the password reset only where auth emails can be sent", () => {
  const { unmount } = renderWithIntl(<LoginForm showForgotPassword />);
  const link = screen.getByRole("link", { name: "¿Has olvidado tu contraseña?" });
  expect(link.getAttribute("href")).toBe("/forgot-password");
  unmount();

  renderWithIntl(<LoginForm showForgotPassword={false} />);
  expect(screen.queryByRole("link", { name: "¿Has olvidado tu contraseña?" })).toBeNull();
});
