import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import AdminSeoManager from "@/components/admin/AdminSeoManager";

afterEach(() => vi.unstubAllGlobals());

it("restores SEO controls after network and non-JSON failures", async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValueOnce(new Error("offline"))
    .mockResolvedValueOnce(new Response("Unavailable", { status: 503 })));
  render(<AdminSeoManager initialPages={[]} initialIssues={[]} initialQueries={[]} initialSnapshot={null}
    initialTasks={[{ id: "1", status: "todo", title: "Test" }]} />);
  const button = screen.getByRole("button", { name: "Search Console sync" });
  fireEvent.click(button);
  expect(await screen.findByRole("alert")).toHaveTextContent("sync is mislukt");
  expect(button).toBeEnabled();
  const select = screen.getByLabelText("Status van Test");
  fireEvent.change(select, { target: { value: "done" } });
  expect(await screen.findByRole("alert")).toHaveTextContent("SEO-status");
  expect(select).toBeEnabled();
  expect(select).toHaveValue("todo");
});
