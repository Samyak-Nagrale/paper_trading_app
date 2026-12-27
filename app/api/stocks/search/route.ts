import { auth } from "@clerk/nextjs/server";
import { z } from "zod";

import { searchStocks } from "@/lib/market";
import { marketErrorResponse, signedOutResponse } from "@/lib/market/http";

const querySchema = z.string().trim().min(2).max(60);

export async function GET(request: Request) {
  const { userId } = await auth();
  if (!userId) return signedOutResponse();

  const query = querySchema.safeParse(
    new URL(request.url).searchParams.get("q"),
  );
  if (!query.success) {
    return Response.json(
      { error: "Search for at least 2 characters." },
      { status: 400 },
    );
  }

  try {
    const results = await searchStocks(query.data);
    return Response.json({ results: results.slice(0, 8) });
  } catch (error) {
    return marketErrorResponse(error);
  }
}
