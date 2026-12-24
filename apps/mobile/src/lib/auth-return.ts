import type { Href } from 'expo-router';

const MOVIE_RETURN_TO = /^\/movie\/(\d+)$/;

export function getReturnToParam(value: string | string[] | undefined): string | null {
  const raw = Array.isArray(value) ? value[0] : value;
  return raw && MOVIE_RETURN_TO.test(raw) ? raw : null;
}

export function getReturnToHref(value: string | string[] | undefined): Href {
  const raw = getReturnToParam(value);
  if (!raw) return '/';

  return { pathname: '/movie/[id]', params: { id: raw.slice('/movie/'.length) } };
}
