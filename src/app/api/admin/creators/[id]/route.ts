import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/auth";
import { deleteCreator, getCreatorDetail, updateCreator } from "@/lib/domain";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  const { id } = await context.params;
  const detail = await getCreatorDetail(id);
  if (!detail) {
    return NextResponse.json({ error: "صانع المحتوى غير موجود" }, { status: 404 });
  }
  return NextResponse.json(detail);
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  try {
    const { id } = await context.params;
    const body = (await request.json()) as Partial<{
      name: string;
      handle: string;
      platform: string;
      contact: string;
      notes: string;
      active: boolean;
    }>;
    const updated = await updateCreator(id, body);
    if (!updated) {
      return NextResponse.json({ error: "صانع المحتوى غير موجود" }, { status: 404 });
    }
    return NextResponse.json({ creator: updated });
  } catch (err) {
    const message = err instanceof Error ? err.message : "فشل التحديث";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const denied = await requireAdminApi();
  if (denied) return denied;

  const { id } = await context.params;
  const deleted = await deleteCreator(id);
  if (!deleted) {
    return NextResponse.json({ error: "صانع المحتوى غير موجود" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
