import type { Metadata } from "next";
import { BalanceStudio } from "./studio";
export const metadata: Metadata = { title: "Balance" };
export default function Page() { return <BalanceStudio />; }
