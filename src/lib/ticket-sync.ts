import { createServerFn } from "@tanstack/react-start";
import type { TicketOp } from "./tickets.server";

export const pullTickets = createServerFn({ method: "GET" }).handler(async () => {
  const { readTickets } = await import("./tickets.server");
  return readTickets();
});

export const pushTicketOp = createServerFn({ method: "POST" })
  .inputValidator((data: TicketOp) => data)
  .handler(async ({ data }) => {
    const { applyOp } = await import("./tickets.server");
    return applyOp(data);
  });

export const loginVisitor = createServerFn({ method: "POST" })
  .inputValidator((data: { email: string; password: string }) => data)
  .handler(async ({ data }) => {
    const { checkVisitor } = await import("./account.server");
    const user = await checkVisitor(data.email, data.password);
    return user ? { ok: true as const, user } : { ok: false as const };
  });

export const loginAdmin = createServerFn({ method: "POST" })
  .inputValidator((data: { password: string }) => data)
  .handler(async ({ data }) => {
    const { checkAdmin } = await import("./account.server");
    return { ok: await checkAdmin(data.password) };
  });
