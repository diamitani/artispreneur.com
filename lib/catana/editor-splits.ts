import {z} from "zod";
import {publishingSplitInput,masterSplitInput,trackAgreementInput} from "./split-input";
/** Invalid saved rows remain untouched. Do not silently drop them on a later save. */
export function catalogEditorSplits(metadata: Record<string, unknown>) {
  const publishing=z.array(publishingSplitInput).safeParse(metadata.publishing_splits ?? []);
  const masters=z.array(masterSplitInput).safeParse(metadata.master_splits ?? []);
  const agreements=z.array(trackAgreementInput).safeParse(metadata.agreements ?? []);
  return {publishing:publishing.success?publishing.data:[],masters:masters.success?masters.data:[],agreements:agreements.success?agreements.data:[],needsReview:!publishing.success||!masters.success||!agreements.success};
}
