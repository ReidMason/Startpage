import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";

import { App } from "@/App";
import { installFakeApi, type FakeApiOptions } from "@/test/fakeApi";

export function renderApp(options?: FakeApiOptions) {
  const api = installFakeApi(options);
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  const user = userEvent.setup();
  render(
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>,
  );
  return { api, user };
}

/** Renders the app, enters edit mode and waits for the Settings drawer to hold the loaded Settings. */
export async function openSettings(options?: FakeApiOptions) {
  const app = renderApp(options);
  await app.user.click(screen.getByRole("button", { name: "Edit" }));
  const drawer = within(screen.getByRole("complementary", { name: "Settings" }));
  await drawer.findByRole("textbox", { name: "Search placeholder" });
  const openSection = (name: string) => app.user.click(drawer.getByRole("button", { name }));
  const save = async () => {
    await app.user.click(drawer.getByRole("button", { name: "Save" }));
    await drawer.findByRole("button", { name: "Close" });
  };
  return { ...app, drawer, openSection, save };
}

export async function openBackground(options?: FakeApiOptions) {
  const app = await openSettings(options);
  await app.openSection("Background");
  return app;
}
