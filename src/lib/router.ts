export interface Route {
  path: string;
  params: URLSearchParams;
}

export function readRoute(): Route {
  const [path, qs] = (location.hash.slice(1) || '/').split('?');
  return { path, params: new URLSearchParams(qs) };
}

export function go(path: string, params?: Record<string, string>) {
  const qs = params ? `?${new URLSearchParams(params)}` : '';
  location.hash = `${path}${qs}`;
}
