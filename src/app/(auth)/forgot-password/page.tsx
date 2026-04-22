import ForgotPasswordPage from "./components/ForgotPasswordPage";
import { Message } from "@/components/form-message";

export default function ForgotPassword(props: {
  searchParams: Promise<Message>;
}) {
  return <ForgotPasswordPage searchParams={props.searchParams} />;
}