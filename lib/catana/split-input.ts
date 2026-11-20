import {z} from "zod";
const name=z.string().trim().min(1).max(200);
const optionalText=z.string().max(500).optional();
const percent=z.number().min(0).max(100);
const email=z.union([z.string().email().max(254),z.literal("")]).optional();
const status=z.enum(["draft","pending_signature","signed","rejected"]).optional();
/** Declared catalog details, not identity, ownership or signature verification. */
export const publishingSplitInput=z.object({
 id:optionalText,contributor_name:name,legal_name:optionalText,email,role:name,
 writer_share_percent:percent,publisher_share_percent:percent,total_composition_share_percent:percent,
 pro_affiliation:optionalText,pro_cae_ipi:optionalText,publisher_name:optionalText,publisher_ipi:optionalText,admin_publisher:optionalText,status,
});
export const masterSplitInput=z.object({
 id:optionalText,contributor_name:name,legal_name:optionalText,email,role:name,
 ownership_percent:percent,revenue_share_percent:percent,label_or_master_owner:optionalText,recoupment_terms:optionalText,status,
});
export const trackAgreementInput=z.object({
 id:name,agreement_type:z.enum(["production","work_for_hire","songwriter","label","split_sheet","sample_clearance","featured_artist_release"]),
 title:name,parties:z.array(name).max(50),effective_date:z.string().max(40).optional(),
 status:z.enum(["draft","pending_review","signed","active"]),file_url:z.union([z.string().url().max(2000),z.literal("")]).optional(),notes:z.string().max(10000).optional(),
});
