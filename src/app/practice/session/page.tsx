import { redirect } from "next/navigation";

// Retire the browser-storage diagnostic route. Quick Practice has a single
// authenticated, server-owned session flow.
export default function LegacyPracticeSessionPage() {
  redirect("/practice/quick");
}
