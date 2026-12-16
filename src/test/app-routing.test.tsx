import { QueryClient } from "@tanstack/react-query";
import { createRouter, rootRouteId } from "@tanstack/react-router";
import { describe, expect, it } from "vitest";

import { routeTree } from "@/routeTree.gen";

// Match routes without running loaders or rendering: loaders may need a server or
// network the test run lacks, and jsdom never loads the stylesheets React waits on.
describe("App routing", () => {
  it("matches a page for / instead of falling back to not found", () => {
    const router = createRouter({
      routeTree,
      context: { queryClient: new QueryClient() },
    });

    const matches = router.matchRoutes("/");

    expect(matches.at(-1)?.routeId).not.toBe(rootRouteId);
  });

  it("keeps /tela (brindes) separate from /presencas (contador)", () => {
    const router = createRouter({
      routeTree,
      context: { queryClient: new QueryClient() },
    });

    expect(router.matchRoutes("/tela").at(-1)?.routeId).toBe("/tela");
    expect(router.matchRoutes("/presencas").at(-1)?.routeId).toBe("/presencas");
    expect(router.matchRoutes("/felicitacoes-tela").at(-1)?.routeId).toBe(
      "/felicitacoes-tela",
    );
  });

  it("matches the invitation creator and public event invitation routes", () => {
    const router = createRouter({
      routeTree,
      context: { queryClient: new QueryClient() },
    });

    expect(router.matchRoutes("/criar").at(-1)?.routeId).toBe("/criar");
    expect(router.matchRoutes("/e/ana-e-paulo-ab12cd").at(-1)?.routeId).toBe(
      "/e/$slug",
    );
    expect(router.matchRoutes("/conta").at(-1)?.routeId).toBe("/conta");
  });
});
