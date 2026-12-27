import type { Metadata } from "next";
import { StoriesView } from "./view";
export const metadata: Metadata = { title: "Stories" };
export default function Page() { return <StoriesView />; }
