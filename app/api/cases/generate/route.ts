import { NextResponse } from "next/server";
import { generateCaseReport } from "@/lib/generate-case-report";
import { saveCaseReport } from "@/lib/case-service";

export const maxDuration = 60;

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const nomeCaso = body.nomeCaso as string | undefined;
    if (!nomeCaso?.trim()) {
      return NextResponse.json(
        { error: "nomeCaso é obrigatório" },
        { status: 400 }
      );
    }

    const { report, tavilyResultsCount } = await generateCaseReport({
      nomeCaso: nomeCaso.trim(),
      data: body.data as string | undefined,
      local: body.local as string | undefined,
    });

    const { caseId, slug } = await saveCaseReport(report);

    return NextResponse.json({
      ok: true,
      caseId,
      slug,
      url: `/casos/${slug}`,
      tavilyResultsCount,
    });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erro ao gerar caso";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
