/* AUD-024: signing in (SH-01): straight in, a wrong password, and choosing a school */
import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { sessionStore } from "@/common/api";
import SignInPage from "@/modules/auth/sessions/pages/SignInPage";
import { fail, http, ok, server, url } from "../setup/server";
import { answerProfile, person, renderScreen, SCHOOL } from "../setup/render";

const ADMIN = person("ADMIN");
const tokens = (school = SCHOOL) => ({
  accessToken: "access-new",
  refreshToken: "refresh-new",
  expiresIn: 900,
  user: ADMIN,
  school
});

function openSignIn() {
  answerProfile(ADMIN, ["administration.settings.read"]);
  return renderScreen(<h1>Home</h1>, { route: "/sign-in", as: null, signInPage: <SignInPage /> });
}

async function fill(user: ReturnType<typeof openSignIn>["user"], password = "Correct-horse-1") {
  await user.type(await screen.findByRole("textbox", { name: /Email/ }), " admin@school.test ");
  await user.type(screen.getByLabelText(/^Password/), password);
  await user.click(screen.getByRole("button", { name: "Sign in" }));
}

describe("sign in", () => {
  it("signs in with email and password and opens the home page", async () => {
    const sent: unknown[] = [];
    server.use(
      http.post(url("/auth/login"), async ({ request }) => {
        expect(request.headers.get("authorization")).toBeNull();
        sent.push(await request.json());
        return ok(tokens());
      })
    );
    const { user, router } = openSignIn();
    expect(screen.getByRole("button", { name: "Sign in" })).toBeDisabled();
    await fill(user);

    expect(await screen.findByRole("heading", { name: "Home" })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe("/");
    expect(sent).toEqual([{ email: "admin@school.test", password: "Correct-horse-1" }]);
    expect(sessionStore.get()?.accessToken).toBe("access-new");
    expect(sessionStore.lastSchoolCode).toBe("TST");
  });

  it("says why when the password is wrong, and clears it", async () => {
    server.use(http.post(url("/auth/login"), () => fail(401, "The email or password is incorrect")));
    const { user } = openSignIn();
    await fill(user, "wrong");

    expect(await screen.findByText("The email or password is incorrect")).toBeInTheDocument();
    expect(screen.getByLabelText(/^Password/)).toHaveValue("");
    /* The identifier is kept as typed (email or username field); it is trimmed when sent */
    expect((screen.getByRole("textbox", { name: /Email/ }) as HTMLInputElement).value.trim()).toBe("admin@school.test");
    expect(sessionStore.get()).toBeNull();
  });

  it("asks which school when the password is right in more than one, then signs in to the one picked", async () => {
    const OTHER = { id: "school-2", name: "Hill View School", code: "HVS" };
    const sent: Record<string, unknown>[] = [];
    server.use(
      http.post(url("/auth/login"), async ({ request }) => {
        const body = (await request.json()) as Record<string, unknown>;
        sent.push(body);
        if (!body.schoolId)
          return ok({
            chooseSchool: true,
            schools: [
              { ...SCHOOL, role: "ADMIN", logoUrl: null },
              { ...OTHER, role: "TEACHER", logoUrl: null }
            ]
          });
        return ok(tokens(OTHER));
      })
    );
    const { user } = openSignIn();
    await fill(user);

    expect(await screen.findByRole("heading", { name: "Choose a school" })).toBeInTheDocument();
    expect(screen.getByText("admin@school.test has an account in 2 schools.")).toBeInTheDocument();
    await user.click(screen.getByText("Hill View School").closest("button")!);

    expect(await screen.findByRole("heading", { name: "Home" })).toBeInTheDocument();
    expect(sent[1]).toEqual({ email: "admin@school.test", password: "Correct-horse-1", schoolId: "school-2" });
    await waitFor(() => expect(sessionStore.get()?.school.code).toBe("HVS"));
  });
});
