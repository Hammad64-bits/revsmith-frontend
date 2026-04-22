import InviteSignupPage from "./components/InviteSignupPage";
import { Message } from "@/components/form-message";

export default async function page(props: {
  searchParams: Promise<Message>;
}) {
  const searchParams = await props.searchParams;
  return (
    <InviteSignupPage searchParams={Promise.resolve(searchParams)} />
  );
}