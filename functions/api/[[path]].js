import worker from "../../cloudflare-worker/src/index.js";

/**
 * Cloudflare Pages Function (اختياري عند النشر على Cloudflare Pages):
 * يوجّه طلبات /api/* مباشرة إلى نفس منطق Cloudflare Worker الآمن على نفس الدومين.
 */
export async function onRequest(context) {
  return worker.fetch(context.request, context.env);
}
