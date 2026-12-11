import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { Route as international } from "@/routes/international";

function renderInternational(initialEntries: string[]) {
  const root = createRootRoute();
  const component = international.options.component;
  if (!component) throw new Error("Missing international stores component");
  const routeTree = root.addChildren([
    createRoute({ getParentRoute: () => root, path: "/", component: () => <h1>الرئيسية</h1> }),
    createRoute({ getParentRoute: () => root, path: "/stores" }),
    createRoute({ getParentRoute: () => root, path: "/new-order" }),
    createRoute({
      getParentRoute: () => root,
      path: "/international",
      component,
    }),
  ]);
  render(
    <RouterProvider
      router={createRouter({ routeTree, history: createMemoryHistory({ initialEntries }) })}
    />,
  );
}

describe("International stores", () => {
  it("keeps the store and order links and links back to stores on a direct visit", async () => {
    renderInternational(["/international"]);

    expect(await screen.findByRole("link", { name: "رجوع" })).toHaveAttribute("href", "/stores");
    expect(screen.getAllByRole("link", { name: /يفتح في تبويب جديد/ })).toHaveLength(6);
    expect(screen.getByRole("link", { name: /AliExpress/ })).toHaveAttribute(
      "href",
      "https://www.aliexpress.com",
    );
    expect(screen.getByRole("link", { name: /عندك رابط منتج/ })).toHaveAttribute(
      "href",
      "/new-order",
    );
  });

  it("goes back to the previous page when there is app history", async () => {
    renderInternational(["/", "/international"]);

    fireEvent.click(await screen.findByRole("button", { name: "رجوع" }));

    expect(await screen.findByRole("heading", { name: "الرئيسية" })).toBeVisible();
  });
});
