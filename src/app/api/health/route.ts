import { NextResponse } from "next/server";
import { getLoadBalancerSnapshot } from "@/lib/aiLoadBalancer";

export async function GET() {
  return NextResponse.json({
    ok: true,
    service: "HomeSathi AI",
    workerPort: process.env.PORT || "3000",
    pid: process.pid,
    uptimeSeconds: Math.round(process.uptime()),
    loadBalancer: getLoadBalancerSnapshot(),
  });
}
