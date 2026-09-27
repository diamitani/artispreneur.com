import { NextRequest, NextResponse } from "next/server";
import {
  executeEpkBuilderPipeline,
  EpkSubmissionInputs,
  EpkTemplateType,
} from "@/lib/epk/epk-builder-engine";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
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
