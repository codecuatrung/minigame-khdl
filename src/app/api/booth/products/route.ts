import { NextResponse } from "next/server";
import { listBoothProducts } from "@backend/application/boothService";
import { withApiHandler } from "@backend/infrastructure/http";

export const GET = withApiHandler(
  async () => {
    return NextResponse.json({ products: listBoothProducts() });
  },
  { noStore: true }
);
