import { auth } from "@clerk/nextjs/server";

import { getPriceHistory } from "@/lib/market";
import { marketErrorResponse, signedOutResponse } from "@/lib/market/http";
import { isChartRange } from "@/lib/market/ranges";

export async function GET(
  request: Request,
  { params }: RouteContext<"/api/stocks/[symbol]/history">,
) {
  const { userId } = await auth();
  if (!userId) return signedOutResponse();

  const { symbol } = await params;
  const range = new URL(request.url).searchParams.get("range");
  if (!isChartRange(range) || symbol.length > 30) {
    return Response.json({ error: "Unknown time range." }, { status: 400 });
  }

  try {
    return Response.json(await getPriceHistory(symbol, range));
  } catch (error) {
    return marketErrorResponse(error);
  }
}
