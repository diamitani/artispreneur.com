import { NextRequest, NextResponse } from "next/server";
import { CONTRACT_TEMPLATES, getContractBySlug, buildContract } from "@/lib/contracts/engine";
import { getRequestUser } from "@/lib/supabase/server";

export const runtime = "nodejs";

export async function GET(req: NextRequest) {
  const url = new URL(req.url);
  const slug = url.searchParams.get("slug");

  if (!slug) {
    return NextResponse.json({
      templates: CONTRACT_TEMPLATES.map((c) => ({
        id: c.id,
        slug: c.slug,
        title: c.title,
        category: c.category,
        description: c.description,
        version: c.version,
        defaultVariables: c.defaultVariables,
      })),
    });
  }

  const contract = getContractBySlug(slug);
  if (!contract) {
    return NextResponse.json({ error: "Contract template not found" }, { status: 404 });
  }

  return NextResponse.json({ template: contract });
}

export async function POST(req: NextRequest) {
  const user = await getRequestUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in required to generate contracts." }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { slug, variables = {} } = body;

    if (!slug || typeof slug !== "string") {
      return NextResponse.json({ error: "Contract slug is required." }, { status: 400 });
    }

    const audit = buildContract(slug, variables);
    if (!audit) {
      return NextResponse.json({ error: "Contract template not found." }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      contract: {
        title: audit.template.title,
        slug: audit.template.slug,
        category: audit.template.category,
        isComplete: audit.isComplete,
        validationScore: audit.validationScore,
        warnings: audit.warnings,
        markdown: audit.markdown,
      },
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message || "Failed to compile contract." }, { status: 500 });
  }
}
