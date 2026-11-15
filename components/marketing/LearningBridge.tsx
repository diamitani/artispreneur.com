import Link from "next/link";
import { getCourse, getCourses } from "@/lib/content";
import { getSkill } from "@/lib/skills/catalog";
import { LEARNING_PATHS } from "@/lib/learning-paths";
export function LearningBridge({skillSlug,courseSlug}:{skillSlug?:string;courseSlug?:string}){
 const pairs=LEARNING_PATHS.filter(p=>(!skillSlug&&!courseSlug)||p.skill===skillSlug||p.course===courseSlug).map(p=>({...p,lesson:getCourse(p.course),tool:getSkill(p.skill)})).filter(p=>p.lesson&&p.tool);
 if(!pairs.length)return null;
 return <section className="learning-bridge"><h2>{skillSlug?"Learn the job. Then do it.":courseSlug?"Put the lesson to work.":"Learn it. Do it. Keep moving."}</h2><p>{skillSlug?"A course to help you understand the work behind this tool.":courseSlug?"Take the next step with the related tool in your workspace.":`${getCourses().length} existing courses, connected to practical tools. Start with the job you need to finish.`}</p><ul>{pairs.slice(0,3).map(p=><li key={p.skill}>{skillSlug?<Link href={`/academy/${p.course}`}>{p.lesson!.title}<span>Read the course →</span></Link>:<Link href={`/services/${p.skill}`}>{p.tool!.name}<span>Open the related tool →</span></Link>}</li>)}</ul></section>;
}
