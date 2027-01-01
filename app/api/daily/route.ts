import { handleCallback } from "@vercel/queue";
import { deliver } from "@/lib/daily";
const receive = handleCallback(deliver);
export function POST(request: Request) {
  return receive(request);
}
