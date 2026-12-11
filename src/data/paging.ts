/** Rows fetched per request. Lists show this many, then a "Load more" button. */
export const PAGE_SIZE = 50

export interface PageResult<T> {
  rows: T[]
  hasMore: boolean
}

/** Make a search term safe inside a LIKE pattern, so typing "%" or "_" matches those characters literally. */
export const escapeLike = (term: string) => term.replace(/[\\%_]/g, (c) => `\\${c}`)

/**
 * Row range for a page (Supabase's range is inclusive). We ask for ONE EXTRA row:
 * if it comes back, there is another page, and we never show it.
 */
export function pageRange(page: number) {
  const from = page * PAGE_SIZE
  return { from, to: from + PAGE_SIZE }
}

export function toPage<T>(fetched: T[]): PageResult<T> {
  return { rows: fetched.slice(0, PAGE_SIZE), hasMore: fetched.length > PAGE_SIZE }
}