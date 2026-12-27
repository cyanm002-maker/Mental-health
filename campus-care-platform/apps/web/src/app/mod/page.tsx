import type { Metadata } from "next";
import { Console } from "./console";
export const metadata: Metadata = { title: "Moderator console", robots: { index: false } };
export default function Page() { return <Console />; }
