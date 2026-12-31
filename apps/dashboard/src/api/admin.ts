import type { BaseKey } from "@refinedev/core";
import type { Profile } from "./auth.api";
import { apiClient } from "./client";

export type Category = { id: number; name: string; slug: string };

export type Movie = {
  id: number;
  title: string;
  discription: string;
  category: Pick<Category, "id" | "name"> | null;
  showtime: string;
  price: number;
  rows: number;
  seatsPerRow: number;
  seats: number;
  reservs: number;
  poster: { url: string; lowUrl: string } | null;
};

export type SeatMap = {
  movieId: number;
  rows: number;
  seatsPerRow: number;
  reservedSeats: string[];
  pendingSeats: string[];
};

type BookingFields = {
  id: number;
  createdAt: string;
  userId: number;
  user: Pick<Profile, "id" | "name" | "email"> | null;
  movieId: number;
  movie: Pick<Movie, "id" | "title" | "showtime"> | null;
  seats: number;
  seatLabels: string[];
};

export type Reservation = BookingFields;

export type Order = BookingFields & {
  total: number;
  status: "pending" | "successed" | "failed" | "canceled";
  expiresAt: string | null;
  paymentId: string | null;
  reservatId: number | null;
};

export function movieFields(form: FormData) {
  return {
    title: String(form.get("title")).trim(),
    discription: String(form.get("discription")).trim(),
    categoryId: Number(form.get("categoryId")),
    showtime: new Date(String(form.get("showtime"))).toISOString(),
    price: Number(form.get("price")),
    rows: Number(form.get("rows")),
    seatsPerRow: Number(form.get("seatsPerRow")),
  };
}

export function movieUpload(form: FormData) {
  for (const [key, value] of Object.entries(movieFields(form))) {
    form.set(key, String(value));
  }
  return form;
}

export async function setUserRole(id: BaseKey, values: unknown) {
  if (!values || typeof values !== "object" || !("role" in values) ||
      (values.role !== "admin" && values.role !== "user")) {
    throw new Error("Select a valid role.");
  }
  const role: Profile["role"] = values.role;
  await apiClient.patch(`/users/${id}/admin`, null, {
    params: { type: role === "admin" ? "up" : "down" },
  });
  return { id, role };
}
