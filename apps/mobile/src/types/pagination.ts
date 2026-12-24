export type Paginated<T> = {
  data: T[];
  total: number;
  pages: number;
  page: number;
  limit: number;
};
