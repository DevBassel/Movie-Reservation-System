import { Authenticated, Refine } from "@refinedev/core";
import routerProvider from "@refinedev/react-router";
import { Clapperboard } from "lucide-react";
import { BrowserRouter, Navigate, Outlet, Route, Routes } from "react-router";

import { ErrorBoundary } from "@/components/ErrorBoundary";
import { RouteErrorBoundary } from "@/components/RouteErrorBoundary";
import { ErrorComponent } from "@/components/refine-ui/layout/error-component";
import { Layout } from "@/components/refine-ui/layout/layout";
import { Toaster } from "@/components/refine-ui/notification/toaster";
import { useNotificationProvider } from "@/components/refine-ui/notification/use-notification-provider";
import { ThemeProvider } from "@/components/refine-ui/theme/theme-provider";
import { Resources } from "@/lib/Resources";
import { Categories } from "@/pages/categories";
import { Dashboard } from "@/pages/dashboard";
import { Login } from "@/pages/login";
import { Movies } from "@/pages/movies";
import { Users } from "@/pages/users";
import { accessDenied, authProvider } from "@/providers/auth";
import { dataProvider } from "@/providers/data";
import "./App.css";

const retryQuery = (failures: number, error: unknown) => !accessDenied(error) && failures < 3;

const checking = (
  <div role="status" className="grid min-h-svh place-items-center text-sm text-muted-foreground">
    Checking your session…
  </div>
);

export default function App() {
  return (
    <BrowserRouter>
      <ErrorBoundary>
        <ThemeProvider storageKey="cinema-admin-theme">
          <Refine
            routerProvider={routerProvider}
            authProvider={authProvider}
            dataProvider={dataProvider}
            notificationProvider={useNotificationProvider()}
            resources={Resources}
            options={{
              title: {
                text: "Cinema Admin",
                icon: <Clapperboard className="size-7 rounded-lg bg-primary p-1 text-primary-foreground" />,
              },
              syncWithLocation: true,
              disableTelemetry: true,
              disableRouteChangeHandler: true,
              reactQuery: {
                clientConfig: { defaultOptions: { queries: { staleTime: 10_000, retry: retryQuery } } },
              },
            }}
          >
            <RouteErrorBoundary>
              <Routes>
                <Route
                  path="/login"
                  element={
                    <Authenticated key="login" loading={checking} fallback={<Login />}>
                      <Navigate to="/" replace />
                    </Authenticated>
                  }
                />
                <Route
                  element={
                    <Authenticated key="admin" loading={checking} fallback={<Navigate to="/login" replace />}>
                      <Layout>
                        <Outlet />
                      </Layout>
                    </Authenticated>
                  }
                >
                  <Route index element={<Dashboard />} />
                  <Route path="movies" element={<Movies />} />
                  <Route path="categories" element={<Categories />} />
                  <Route path="users" element={<Users />} />
                  <Route path="*" element={<ErrorComponent />} />
                </Route>
              </Routes>
            </RouteErrorBoundary>
            <Toaster />
          </Refine>
        </ThemeProvider>
      </ErrorBoundary>
    </BrowserRouter>
  );
}
