import { Refine } from "@refinedev/core";
import { createRoot } from "react-dom/client";
import { MemoryRouter } from "react-router";
import { expect, it, vi } from "vitest";
import type { Reservation } from "@/api/admin";
import { apiClient } from "@/api/client";
import { dataProvider } from "@/providers/data";
import { Reservations } from "./index";

it("pages through admin reservations and refreshes after a booking disappears", async () => {
  const reservation: Reservation = {
    id: 17, userId: 5, movieId: 7, createdAt: "2027-03-01T12:00:00Z",
    user: { id: 5, name: "Sam", email: "sam@example.test" },
    movie: { id: 7, title: "Opening Night", showtime: "2027-04-01T19:00:00Z" },
    seats: 2, seatLabels: ["B3", "B4"],
  };
  const missingRelations = { ...reservation, id: 16, user: null, movie: null };
  const get = vi.spyOn(apiClient, "get")
    .mockResolvedValueOnce({ data: { data: [reservation], total: 16 } })
    .mockResolvedValueOnce({ data: { data: [missingRelations], total: 16 } })
    .mockResolvedValue({ data: { data: [], total: 15 } });
  const container = document.body.appendChild(document.createElement("div"));
  const root = createRoot(container);
  const click = (label: string) => {
    Array.from(container.querySelectorAll("button")).find((button) => button.textContent?.trim() === label)!.click();
  };
  try {
    root.render(
      <MemoryRouter initialEntries={["/reservations?limit=15"]}>
        <Refine dataProvider={dataProvider} options={{ disableTelemetry: true }}>
          <Reservations />
        </Refine>
      </MemoryRouter>,
    );
    await vi.waitFor(() => expect(container.textContent).toContain("B3, B4"));
    expect(get).toHaveBeenCalledWith("/reservat/admin", expect.objectContaining({ params: { page: 1, limit: 15 } }));
    expect(container.textContent).toContain("sam@example.test");
    expect(container.textContent).toContain("Opening Night");
    expect(container.textContent).toContain(new Date(reservation.createdAt).toLocaleString());

    click("Next");
    await vi.waitFor(() => expect(container.textContent).toContain("User #5"));
    expect(container.textContent).toContain("Movie #7");
    expect(get).toHaveBeenLastCalledWith("/reservat/admin", expect.objectContaining({ params: { page: 2, limit: 15 } }));

    click("Refresh");
    await vi.waitFor(() => expect(container.textContent).toContain("No reservations on this page."));
    click("Previous");
    await vi.waitFor(() => expect(get).toHaveBeenLastCalledWith("/reservat/admin",
      expect.objectContaining({ params: { page: 1, limit: 15 } })));
  } finally {
    root.unmount();
    container.remove();
    get.mockRestore();
  }
});
