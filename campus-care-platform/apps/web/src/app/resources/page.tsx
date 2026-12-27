import type { Metadata } from "next";
import { Directory } from "./directory";
export const metadata: Metadata = { title: "Resources" };
export default function Page() { return <Directory />; }
