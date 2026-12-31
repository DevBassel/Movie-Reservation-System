import type { BaseRecord, DataProvider, DeleteOneParams, GetListParams, GetListResponse } from "@refinedev/core";
import { setUserRole, type SeatMap } from "@/api/admin";
import { apiClient, apiUrl } from "@/api/client";

const paginatedLists: Record<string, { path: string; fields: string[] } | undefined> = {
  movies: { path: "/movies", fields: ["name", "category", "betweenTime", "showTime"] },
  orders: { path: "/order/admin", fields: ["status"] },
  reservations: { path: "/reservat/admin", fields: [] },
};

function endpoint(resource: string) {
  if (resource === "movies") return "/movies";
  if (resource === "categories") return "/category";
  if (resource === "users") return "/users";
  throw new Error(`Unknown dashboard resource: ${resource}`);
}

export const dataProvider: DataProvider = {
  getApiUrl: () => apiUrl,

  async getList<T extends BaseRecord>({ resource, pagination, filters, meta }: GetListParams) {
    const list = paginatedLists[resource];
    const signal = meta?.signal;
    if (!list) {
      const { data } = await apiClient.get<T[]>(endpoint(resource), { signal });
      return { data, total: data.length };
    }

    const { path, fields } = list;
    const params: Record<string, string> = {};
    for (const filter of filters ?? []) {
      if ("field" in filter && fields.includes(filter.field)
          && typeof filter.value === "string" && filter.value.trim()) {
        params[filter.field] = filter.value.trim();
      }
    }
    const { data } = await apiClient.get<GetListResponse<T>>(path, {
      signal,
      params: {
        ...params,
        page: pagination?.currentPage ?? 1,
        limit: pagination?.pageSize ?? 10,
      },
    });
    return { data: data.data, total: data.total };
  },

  async getOne({ resource, id, meta }) {
    const signal = meta?.signal;
    if (resource === "movies" && meta?.seats) {
      const { data } = await apiClient.get<SeatMap>(`/movies/${id}/seats`, { signal });
      return { data: { ...data, id: data.movieId } };
    }
    const path = resource === "users" ? "/users/profile" : endpoint(resource);
    const { data } = await apiClient.get(`${path}/${id}`, { signal });
    if (!data) throw { statusCode: 404, message: "Record not found." };
    return { data };
  },
  async create({ resource, variables }) {
    if (resource === "users") throw new Error("User registration requires the auth API.");
    const { data } = await apiClient.post(endpoint(resource), variables);
    return { data };
  },
  async update({ resource, id, variables, meta }) {
    if (resource === "users") return { data: await setUserRole(id, variables) };
    if (resource === "orders" && meta?.cancel) {
      const { data } = await apiClient.patch(`/order/admin/${id}/cancel`);
      return { data };
    }
    const suffix = resource === "movies" && meta?.poster ? "/poster" : "";
    const { data } = await apiClient.patch(`${endpoint(resource)}/${id}${suffix}`, variables);
    return { data };
  },
  async deleteOne<T extends BaseRecord>({ resource, id }: DeleteOneParams<unknown>) {
    const { data } = await apiClient.delete<{ affected: number }>(`${endpoint(resource)}/${id}`);
    if (data?.affected === 0) throw { statusCode: 404, message: "Record not found." };
    return { data: { id } as T };
  },
};
