import { strToU8, zipSync } from "fflate";
import { buildComposition, normalizeSpec, type VideoSpec } from "./hyperframes";

export const HYPERFRAMES_CLI_VERSION = "0.8.75";

function slug(s: string): string {
  return (
    s
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48) || "artispreneur-video"
  );
}

/**
 * A complete HyperFrames project (same layout `npx hyperframes init` makes),
 * zipped. Unzip and run `npm run render`, or upload to HeyGen cloud.
 */
export function buildProjectZip(input: VideoSpec): { filename: string; bytes: Uint8Array } {
  const spec = normalizeSpec(input);
  const name = slug(spec.title);
  const v = HYPERFRAMES_CLI_VERSION;
  const files: Record<string, Uint8Array> = {
    "index.html": strToU8(buildComposition(spec)),
    "hyperframes.json": strToU8(
      JSON.stringify(
        {
          $schema: "https://hyperframes.heygen.com/schema/hyperframes.json",
          registry: "https://raw.githubusercontent.com/heygen-com/hyperframes/main/registry",
          paths: { blocks: "compositions", components: "compositions/components", assets: "assets" },
          media: { autoProxy: true },
        },
        null,
        2,
      ),
    ),
    "meta.json": strToU8(JSON.stringify({ id: name, name: spec.title }, null, 2)),
    "package.json": strToU8(
      JSON.stringify(
        {
          name,
          private: true,
          type: "module",
          scripts: {
            dev: `npx --yes hyperframes@${v} preview`,
            check: `npx --yes hyperframes@${v} check`,
            render: `npx --yes hyperframes@${v} render`,
            publish: `npx --yes hyperframes@${v} publish`,
          },
        },
        null,
        2,
      ),
    ),
    "README.md": strToU8(
      `# ${spec.title}\n\nMade in Artispreneur with HyperFrames.\n\n` +
        "Render it on your computer (needs Node.js 22+ and FFmpeg):\n\n" +
        "```bash\nnpm run render      # -> MP4\nnpm run dev         # live preview studio\n```\n",
    ),
  };
  return { filename: `${name}.zip`, bytes: zipSync(files, { level: 6 }) };
}
