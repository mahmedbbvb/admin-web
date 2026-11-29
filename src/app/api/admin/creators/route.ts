import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { createCreator, getCreatorsWithStats } from "@/lib/domain";

export const dynamic = "force-dynamic";

export async function GET() {
  const denied = await requireAdminApi();
  if (denied) return denied;

  const creators = await getCreatorsWithStats();
  return NextResponse.json({ creators });
}

export async function POST(request: Request) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  try {
    const body = (await request.json()) as {
      name?: string;
      handle?: string;
      platform?: string;
      contact?: string;
      notes?: string;
      active?: boolean;
    };
    const creator = await createCreator({
      name: body.name ?? "",
      handle: body.handle,
      platform: body.platform,
      contact: body.contact,
      notes: body.notes,
      active: body.active,
    });
    return NextResponse.json({ creator }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "فشل إضافة صانع المحتوى";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
