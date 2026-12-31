"use client";

import type { PropsWithChildren } from "react";

import { useResourceParams, useUserFriendlyName } from "@refinedev/core";
import { Breadcrumb } from "@/components/refine-ui/layout/breadcrumb";
import { Separator } from "@/components/ui/separator";
import { Button } from "@/components/ui/button";
import { CreateButton } from "@/components/refine-ui/buttons/create";
import { cn } from "@/lib/utils";

type ListViewProps = PropsWithChildren<{
  className?: string;
}>;

export function ListView({ children, className }: ListViewProps) {
  return (
    <div className={cn("flex flex-col", "gap-4", className)}>{children}</div>
  );
}

type ListPaginationProps = {
  page: number;
  pageSize: number;
  setPage: (page: number) => void;
  total?: number;
  isFetching: boolean;
};

export function ListPagination({ page, pageSize, setPage, total, isFetching }: ListPaginationProps) {
  const pages = Math.max(1, Math.ceil((total ?? 0) / pageSize));
  if (page === 1 && pages === 1) return null;

  return (
    <div className="flex items-center justify-end gap-3">
      <Button size="sm" variant="outline" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button>
      <span className="text-sm">Page {page}{page <= pages && ` of ${pages}`}</span>
      <Button size="sm" variant="outline" disabled={page >= pages || isFetching}
        onClick={() => setPage(page + 1)}>Next</Button>
    </div>
  );
}

type ListHeaderProps = PropsWithChildren<{
  resource?: string;
  title?: string;
  canCreate?: boolean;
  headerClassName?: string;
  wrapperClassName?: string;
}>;

export const ListViewHeader = ({
  canCreate,
  resource: resourceFromProps,
  title: titleFromProps,
  wrapperClassName,
  headerClassName,
}: ListHeaderProps) => {
  const getUserFriendlyName = useUserFriendlyName();

  const { resource, identifier } = useResourceParams({
    resource: resourceFromProps,
  });
  const resourceName = identifier ?? resource?.name;

  const isCreateButtonVisible = canCreate ?? !!resource?.create;

  const title =
    titleFromProps ??
    getUserFriendlyName(
      resource?.meta?.label ?? identifier ?? resource?.name,
      "plural"
    );

  return (
    <div className={cn("flex flex-col", "gap-4", wrapperClassName)}>
      <div className="flex items-center relative gap-2">
        <div className="bg-background z-[2] pr-4">
          <Breadcrumb />
        </div>
        <Separator className={cn("absolute", "left-0", "right-0", "z-[1]")} />
      </div>
      <div
        className={cn(
          "flex",
          "flex-col",
          "items-stretch",
          "gap-3",
          "sm:flex-row",
          "sm:items-center",
          "sm:justify-between",
          headerClassName,
        )}
      >
        <h2 className="min-w-0 break-words text-xl font-bold sm:text-2xl">
          {title}
        </h2>
        {isCreateButtonVisible && (
          <div className="flex items-center justify-end gap-2 self-end sm:self-auto">
            <CreateButton resource={resourceName} />
          </div>
        )}
      </div>
    </div>
  );
};

ListView.displayName = "ListView";
