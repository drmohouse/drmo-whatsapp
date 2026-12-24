import { redirect } from "next/navigation";
import { Inbox } from "@/components/inbox";
import { isLoggedIn } from "@/lib/auth";

export default async function Page() {
  if (!(await isLoggedIn())) redirect("/login");
  return <Inbox />;
}
