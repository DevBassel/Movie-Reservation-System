import type { ResourceProps } from "@refinedev/core";
import { Film, LayoutDashboard, Tags, Users } from "lucide-react";

export const Resources: ResourceProps[] = [
  {
    name: "dashboard",
    list: "/",
    meta: { label: "Overview", icon: <LayoutDashboard /> },
  },
  { name: "movies", list: "/movies", meta: { label: "Movies", icon: <Film /> } },
  { name: "categories", list: "/categories", meta: { label: "Categories", icon: <Tags /> } },
  { name: "users", list: "/users", meta: { label: "Users", icon: <Users /> } },
];
