// TODO: Implement Next.js 16 cached catalog fetcher and tag invalidation action.
export interface CatalogItem {
  id: string;
  title: string;
}

export async function getCatalog(): Promise<CatalogItem[]> {
  return [];
}

export async function refreshCatalog(): Promise<void> {
  // TODO
}
