import { onScopeDispose, ref, watch } from 'vue'
import type { Ref } from 'vue'
import type { PageResult } from '../data/paging'

export interface PagedListOptions<T> {
  /** The required choice (a category, an element, a weapon type). While it is empty NOTHING is loaded. */
  filter: Readonly<Ref<string>>
  /** Free-text search within the chosen filter. Waits for a pause in typing before querying. */
  search: Ref<string>
  fetchPage: (args: { filter: string; search: string; page: number }) => Promise<PageResult<T>>
  debounceMs?: number
}

/**
 * A list that only loads when a filter is chosen, 50 rows at a time.
 * Used by every admin list now and by the player's pickers later.
 */
export function usePagedList<T>({ filter, search, fetchPage, debounceMs = 300 }: PagedListOptions<T>) {
  const items = ref([]) as Ref<T[]>
  const loading = ref(false)
  const loadingMore = ref(false)
  const error = ref('')
  const hasMore = ref(false)

  let page = 0
  // Each request gets a number; if a newer one starts, older answers are ignored
  // (otherwise a slow response for "Cryo" could overwrite the list after you switched to "Pyro").
  let latest = 0
  let timer: ReturnType<typeof setTimeout> | undefined

  const debouncedSearch = ref(search.value.trim())

  async function run(reset: boolean) {
    const id = ++latest
    if (!filter.value) {
      items.value = []
      hasMore.value = false
      loading.value = false
      loadingMore.value = false
      error.value = ''
      return
    }
    if (reset) {
      page = 0
      items.value = []
      loading.value = true
      loadingMore.value = false
    } else {
      loadingMore.value = true
    }
    error.value = ''
    try {
      const result = await fetchPage({ filter: filter.value, search: debouncedSearch.value, page })
      if (id !== latest) return
      items.value = reset ? result.rows : [...items.value, ...result.rows]
      hasMore.value = result.hasMore
    } catch (e) {
      if (id !== latest) return
      if (!reset) page--
      error.value = e instanceof Error ? e.message : 'Could not load the list.'
    } finally {
      if (id === latest) {
        loading.value = false
        loadingMore.value = false
      }
    }
  }

  watch(search, (value) => {
    clearTimeout(timer)
    timer = setTimeout(() => {
      debouncedSearch.value = value.trim()
    }, debounceMs)
  })

  // A filter change loads immediately; a (debounced) search change reloads too. Starts empty if no filter yet.
  watch([filter, debouncedSearch], () => void run(true), { immediate: true })

  onScopeDispose(() => clearTimeout(timer))

  async function loadMore() {
    if (!hasMore.value || loading.value || loadingMore.value) return
    page++
    await run(false)
  }

  return { items, loading, loadingMore, error, hasMore, loadMore, reload: () => run(true) }
}