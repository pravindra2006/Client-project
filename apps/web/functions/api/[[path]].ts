import { proxyToWorker, type PagesProxyContext } from "../_shared/proxy";

export function onRequest(context: PagesProxyContext): Promise<Response> {
  return proxyToWorker(context);
}
