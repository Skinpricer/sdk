/** One page of results and the cursor of the next page, or null after the last. */
export interface Page<T, C> {
  items: readonly T[];
  next: C | null;
}

/** Yields every item of every page, starting at `first`, until a page has no next cursor. */
export async function* paginate<T, C>(
  first: C,
  fetchPage: (cursor: C) => Promise<Page<T, C>>,
): AsyncGenerator<T> {
  let cursor = first;
  for (;;) {
    const page = await fetchPage(cursor);
    for (const item of page.items) yield item;
    if (page.next === null) return;
    cursor = page.next;
  }
}
