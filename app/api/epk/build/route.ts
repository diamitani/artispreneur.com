import { NextRequest, NextResponse } from "next/server";
import { isIP } from "node:net";
import { takeToken } from "@/lib/rate-limit";
import {
  executeEpkBuilderPipeline,
  EpkSubmissionInputs,
  EpkTemplateType,
} from "@/lib/epk/epk-builder-engine";

export const runtime = "nodejs";

const MAX_BODY_BYTES = 32 * 1024;

async function readLimitedJson(req: NextRequest): Promise<unknown> {
  const declared = Number(req.headers.get("content-length"));
  if (declared > MAX_BODY_BYTES) throw new Error("body_too_large");
  if (!req.body) throw new Error("invalid_body");
  const reader = req.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_BODY_BYTES) throw new Error("body_too_large");
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return JSON.parse(new TextDecoder().decode(bytes));
}


export async function POST(req: NextRequest) {
  // Vercel supplies this forwarding header; refuse unknown addresses instead of
  // falling back to a shared bucket or trusting an arbitrary custom client ID.
  const forwarded = req.headers.get("x-vercel-forwarded-for") || req.headers.get("x-forwarded-for");
  const ip = forwarded?.split(",")[0]?.trim();
  if (!ip || !isIP(ip)) {
    return NextResponse.json({ success: false, error: "Client address unavailable" }, { status: 400 });
  }
  const rate = takeToken({ key: `epk-build:${ip}`, capacity: 3, refillPerSecond: 3 / 3600 });
  if (!rate.allowed) {
    return NextResponse.json({ success: false, error: "Too many EPK builds" }, {
      status: 429, headers: { "Retry-After": String(rate.retryAfterSeconds) },
    });
  }

  let body: EpkSubmissionInputs & Record<string, any>;
  try {
    const parsed = await readLimitedJson(req);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) throw new Error("invalid_body");
    body = parsed as EpkSubmissionInputs & Record<string, any>;
  } catch (error) {
    return NextResponse.json({ success: false, error: error instanceof Error && error.message === "body_too_large"
      ? "Request body too large" : "Invalid JSON body" }, {
      status: error instanceof Error && error.message === "body_too_large" ? 413 : 400,
    });
  }
  try {
    const template: EpkTemplateType = body.template || "general";

    const inputs: EpkSubmissionInputs = {
      artistName: body.artistName || "Independent Artist",
      dateOfBirth: body.dateOfBirth,
      birthCity: body.birthCity,
      currentCity: body.currentCity || "United States",
      hometown: body.hometown,
      genreMain: body.genreMain || "Independent Music",
      genreAdditional: body.genreAdditional,
      artistType: body.artistType || ["Songwriter", "Vocalist/Singer"],
      yearStarted: body.yearStarted,
      proRegistered: body.proRegistered || "Not sure",
      influences: body.influences,
      musicTheme: body.musicTheme,
      artistIdentity: body.artistIdentity,
      pastCollaborations: body.pastCollaborations,
      performances: body.performances,
      pressLinks: body.pressLinks || [],
      spotifyLink: body.spotifyLink,
      appleMusicLink: body.appleMusicLink,
      soundcloudLink: body.soundcloudLink,
      youtubeLink: body.youtubeLink,
      pandoraLink: body.pandoraLink,
      sunoLink: body.sunoLink,
      instagramLink: body.instagramLink,
      tiktokLink: body.tiktokLink,
      facebookLink: body.facebookLink,
      xLink: body.xLink,
      draftBio: body.draftBio || body.artistBio,
      managerName: body.managerName,
      managerContact: body.managerContact,
      labelName: body.labelName,
      labelContact: body.labelContact,
      emailAddress: body.emailAddress || "contact@artispreneur.com",
      phoneNumber: body.phoneNumber,
      website: body.website,
      technicalRider: body.technicalRider,
      performanceRider: body.performanceRider,
      hospitalityRider: body.hospitalityRider,
      photoUrls: body.photoUrls || [],
    };

    const compiled = await executeEpkBuilderPipeline(inputs, template);

    return NextResponse.json({
      success: true,
      epk: compiled,
    });
  } catch (error) {
    console.error("[EpkBuild] Error executing EPK pipeline:", error);
    return NextResponse.json(
      { success: false, error: "Failed to generate EPK" },
      { status: 500 }
    );
  }
}
