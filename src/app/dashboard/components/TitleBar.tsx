import { Button } from "antd";
import Link from "next/link";
interface TitleBarProps {
  title: string;
  description: string;
  button: boolean;
}

export default function TitleBar({
  title,
  description,
  button,
}: TitleBarProps) {
  return (
    <div className="title-bar">
      <div className="title-bar-left">
        <h6 className="title-heading">{title}</h6>
        <p className="title-description">{description}</p>
      </div>
      <div className="title-bar-right">
        {button && (
          <Link href="/dashboard/agents/chatbot-builder" className="title-bar-button">
            <i
              className="fi fi-rr-plus text-base text-black h-4 w-4"
              aria-hidden="true"
            />
            <span>Create AI Agent</span>
          </Link>
        )}
      </div>
    </div>
  );
}
