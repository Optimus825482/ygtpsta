import { NextResponse } from "next/server";
import { hasSession } from "@/lib/auth";
import { indexStatus, isIndexing, runIndex } from "@/lib/indexer";

export async function GET() {
  if (!(await hasSession())) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  return NextResponse.json({ status: indexStatus(), indexing: isIndexing() });
}

export async function POST() {
  if (!(await hasSession())) return NextResponse.json({ error: "Yetkisiz" }, { status: 401 });
  if (isIndexing()) return NextResponse.json({ started: false, status: indexStatus() }, { status: 409 });
  void runIndex();
  return NextResponse.json({ started: true });
}
