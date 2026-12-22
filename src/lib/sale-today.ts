import { io } from "next/cache";
import { todaySG } from "./promotions";

/** Singapore calendar day for this request. Suspends while the route is prerendered. */
export async function saleToday() {
  await io();
  return todaySG();
}
