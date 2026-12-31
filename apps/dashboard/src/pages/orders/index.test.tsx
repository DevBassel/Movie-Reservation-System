import { Refine } from "@refinedev/core";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { expect, it, vi } from "vitest";
import type { Order } from "@/api/admin";
import { apiClient } from "@/api/client";
import { dataProvider } from "@/providers/data";
import { Orders } from "./index";

const order: Order = {
  id: 42, userId: 5, movieId: 7, status: "successed", total: 19.5,
  user: { id: 5, name: "Sam", email: "sam@example.test" },
  movie: { id: 7, title: "Opening Night", showtime: "2027-04-01T19:00:00Z" },
  seats: 2, seatLabels: ["B3", "B4"], createdAt: "2027-03-01T12:00:00Z",
  expiresAt: null, paymentId: "pi_test", reservatId: 17,
};

it("loads admin orders, resets pagination on status change and shows payment details", async () => {
  const get = vi.spyOn(apiClient, "get")
    .mockResolvedValueOnce({ data: { data: [], total: 10 } })
    .mockResolvedValue({ data: { data: [order], total: 1 } });
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  try {
    root.render(
      <MemoryRouter initialEntries={["/orders?page=2"]}>
        <Refine dataProvider={dataProvider} options={{ disableTelemetry: true }}>
          <Orders />
        </Refine>
      </MemoryRouter>,
    );
    await vi.waitFor(() => expect(container.textContent).toContain("No orders on this page."));
    expect(get).toHaveBeenCalledWith("/order/admin", expect.objectContaining({ params: { page: 2, limit: 10 } }));

    const select = container.querySelector('#order-status[role="combobox"]')!;
    await vi.waitFor(() => expect(select.textContent).toContain("All statuses"));
    for (const key of "Paid") {
      select.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
    }
    await vi.waitFor(() => expect(container.querySelector("tbody")?.textContent).toContain("Paid"));
    expect(get).toHaveBeenLastCalledWith("/order/admin", expect.objectContaining({
      params: { page: 1, limit: 10, status: "successed" },
    }));
    expect(container.textContent).toContain(order.user?.email);
    container.querySelector<HTMLButtonElement>("tbody button")!.click();
    await vi.waitFor(() => {
      const details = document.querySelector('[role="dialog"]')?.textContent;
      expect(details).toContain("B3, B4");
      expect(details).toContain("pi_test");
    });
  } finally {
    root.unmount();
    container.remove();
    get.mockRestore();
  }
});

it("confirms cancellation, handles a failed refund and refreshes the order after retry", async () => {
  const canceled = { ...order, status: "canceled", reservatId: null };
  const get = vi.spyOn(apiClient, "get").mockResolvedValue({ data: { data: [order], total: 1 } });
  const patch = vi.spyOn(apiClient, "patch")
    .mockRejectedValueOnce({ statusCode: 502, message: "Refund failed" })
    .mockResolvedValue({ data: { id: order.id, status: "canceled" } });
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  try {
    root.render(
      <MemoryRouter initialEntries={["/orders"]}>
        <Refine dataProvider={dataProvider} options={{ disableTelemetry: true }}>
          <Orders />
        </Refine>
      </MemoryRouter>,
    );
    const cancel = () => container.querySelector<HTMLButtonElement>('[aria-label="Cancel order #42"]');
    await vi.waitFor(() => expect(cancel()).not.toBeNull());
    cancel()!.click();
    await vi.waitFor(() => expect(document.querySelector('[role="dialog"]')?.textContent).toContain("full refund"));
    expect(patch).not.toHaveBeenCalled();
    const confirm = () => document.querySelector<HTMLButtonElement>('[data-slot="dialog-footer"] button:last-child')!.click();
    confirm();
    await vi.waitFor(() => expect(document.querySelector('[role="alert"]')?.textContent).toContain("Refund failed"));
    get.mockResolvedValue({ data: { data: [canceled], total: 1 } });
    confirm();
    await vi.waitFor(() => expect(container.querySelector("tbody")?.textContent).toContain("Canceled"));
    expect(patch).toHaveBeenCalledWith("/order/admin/42/cancel");
    expect(cancel()).toBeNull();
    expect(document.querySelector('[role="dialog"]')).toBeNull();
  } finally {
    root.unmount();
    container.remove();
    get.mockRestore();
    patch.mockRestore();
  }
});
