import { useSearchParams } from "react-router";

function positiveInt(value: string | null, fallback: number) {
  const number = Number(value);
  return value && /^\d+$/.test(value) && Number.isSafeInteger(number) && number > 0 ? number : fallback;
}

export function useListPagination() {
  const [searchParams, setSearchParams] = useSearchParams();
  const page = positiveInt(searchParams.get("page"), 1);
  const pageSize = Math.min(20, Math.max(10, positiveInt(searchParams.get("limit"), 10)));

  function setPage(next: number) {
    if (next === page) return;
    const params = new URLSearchParams(searchParams);
    params.set("page", String(next));
    setSearchParams(params);
  }

  return { page, pageSize, setPage };
}
