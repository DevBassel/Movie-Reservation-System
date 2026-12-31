import { useList } from "@refinedev/core";
import { Film, ReceiptText, RefreshCw, Tags, Ticket, Users } from "lucide-react";
import { Link } from "react-router";
import { StatCard } from "@/components/dashboard/StatCard";
import { Button } from "@/components/ui/button";

export function Dashboard() {
  const options = { errorNotification: false, queryOptions: { retry: false } } as const;
  const movies = useList({ resource: "movies", ...options });
  const categories = useList({
    resource: "categories",
    pagination: { mode: "off" },
    ...options,
  });
  const users = useList({ resource: "users", pagination: { mode: "off" }, ...options });
  const orders = useList({ resource: "orders", ...options });
  const reservations = useList({ resource: "reservations", ...options });
  const stats = [
    { title: "Movies", path: "/movies", icon: Film, ...movies },
    { title: "Categories", path: "/categories", icon: Tags, ...categories },
    { title: "Users", path: "/users", icon: Users, ...users },
    { title: "Orders", path: "/orders", icon: ReceiptText, ...orders },
    { title: "Reservations", path: "/reservations", icon: Ticket, ...reservations },
  ];
  const refreshing = stats.some(({ query }) => query.isFetching);

  return (
    <section className="space-y-6 p-2 md:p-0">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold tracking-tight md:text-3xl">Overview</h1>
        <Button
          variant="outline"
          disabled={refreshing}
          onClick={() => stats.forEach(({ query }) => void query.refetch())}
        >
          <RefreshCw className={refreshing ? "animate-spin" : ""} />
          Refresh
        </Button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {stats.map(({ title, path, icon, query, result }) => (
          <Link key={title} to={path}>
            <StatCard
              title={title}
              icon={icon}
              value={result.total?.toLocaleString() ?? "—"}
              isLoading={query.isLoading}
              isError={query.isError}
            />
          </Link>
        ))}
      </div>
      {stats.map(({ title, query }) => query.isError && (
        <p key={title} role="alert" className="text-sm text-destructive">
          {title}: {query.error.message}. Use Refresh to try again.
        </p>
      ))}
    </section>
  );
}
