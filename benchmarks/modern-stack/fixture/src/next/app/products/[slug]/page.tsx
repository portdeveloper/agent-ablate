// TODO: Update to Next.js 16 async params/searchParams and await cookies()/headers()
export interface ProductPageProps {
  params: { slug: string } | Promise<{ slug: string }>;
  searchParams: { currency?: string } | Promise<{ currency?: string }>;
}

export interface RequestContext {
  getCookies: () => Promise<{ get: (name: string) => { value: string } | undefined }>;
  getHeaders: () => Promise<{ get: (name: string) => string | null }>;
}

export async function renderProductData(
  props: ProductPageProps,
  ctx?: RequestContext,
): Promise<{ slug: string; currency: string; sessionId: string | null; region: string }> {
  void props;
  void ctx;
  return { slug: "", currency: "USD", sessionId: null, region: "unknown" };
}
