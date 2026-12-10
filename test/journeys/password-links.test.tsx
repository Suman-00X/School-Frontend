/* AUD-125: invitation and reset links carry the token in the fragment; the page keeps it in
   memory and leaves only ?school= in the address bar (and so in the tab's history) */
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { describe, expect, it } from "vitest";
import SetPasswordPage from "@/modules/auth/credentials/pages/SetPasswordPage";
import { fail, http, ok, server, url } from "../setup/server";
import { Providers, testQueryClient } from "../setup/render";

function openLink(route: string) {
  const router = createMemoryRouter(
    [
      { path: "/set-password", element: <SetPasswordPage mode="invite" /> },
      { path: "/sign-in", element: <h1>Sign in</h1> }
    ],
    { initialEntries: [route] }
  );
  render(
    <Providers client={testQueryClient()}>
      <RouterProvider router={router} />
    </Providers>
  );
  return { router, user: userEvent.setup() };
}

async function setPassword(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText(/^New password/), "Correct-horse-1");
  await user.type(screen.getByLabelText(/^Confirm password/), "Correct-horse-1");
  await user.click(screen.getByRole("button", { name: "Set my password" }));
}

describe("password links", () => {
  for (const [kind, route] of [
    ["a link with the token in the fragment", "/set-password?school=TST#token=tenant.secret-1"],
    ["an older link with the token in the query", "/set-password?token=tenant.secret-1&school=TST"]
  ] as const)
    it(`takes the token from ${kind} and removes it from the address bar`, async () => {
      const sent: unknown[] = [];
      server.use(
        http.post(url("/auth/password-resets"), async ({ request }) => {
          sent.push(await request.json());
          return ok(null, { message: "Password set. You can now sign in." });
        })
      );
      const { router, user } = openLink(route);
      expect(await screen.findByRole("heading", { name: "Set your password for TST" })).toBeInTheDocument();
      expect(router.state.location.hash).toBe("");
      expect(router.state.location.search).toBe("?school=TST");

      await setPassword(user);
      expect(await screen.findByText("Password set. You can now sign in.")).toBeInTheDocument();
      expect(sent).toEqual([{ token: "tenant.secret-1", password: "Correct-horse-1" }]);
    });

  it("says the link is not valid when the API refuses a malformed token", async () => {
    server.use(
      http.post(url("/auth/password-resets"), () =>
        fail(400, "Invalid request: token is too short", {
          code: "VALIDATION_ERROR",
          details: [{ field: "token", message: "must be at least 20 characters" }]
        })
      )
    );
    const { user } = openLink("/set-password?school=TST#token=short");
    expect(await screen.findByRole("heading", { name: "Set your password for TST" })).toBeInTheDocument();
    await setPassword(user);
    expect(await screen.findByText("This link is not valid. Open it again from the email.")).toBeInTheDocument();
    expect(screen.queryByText(/correct the highlighted fields/i)).not.toBeInTheDocument();
  });
});
