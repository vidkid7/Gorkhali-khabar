export function readPagination(params: URLSearchParams, defaultSize: number) {
  const pageSize = Math.min(50, positiveInteger(params.get("pageSize"), defaultSize));
  const maxPage = Math.floor(2_147_483_647 / pageSize) + 1;
  const page = Math.min(maxPage, positiveInteger(params.get("page"), 1));
  return { page, pageSize, skip: (page - 1) * pageSize };
}

function positiveInteger(value: string | null, fallback: number) {
  if (!value || !/^\d+$/.test(value)) return fallback;
  const number = Number(value);
  return Number.isSafeInteger(number) && number > 0 ? number : fallback;
}
