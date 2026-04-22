"use client";
import Image from "next/image";
import Link from "next/link";
interface CardProps {
  id: string;
  name: string;
  status: boolean;
  channels: { whatsapp?: boolean; instagram?: boolean; messenger?: boolean };
  conversations: number;
  messages: number;
  tasks: number;
  primaryColor?: string;
  openAi?: number
  openHum?: number
  //   settings: string;
}

function Card({
  id,
  name,
  status,
  channels,
  conversations,
  primaryColor,
  openAi,
  openHum
}: CardProps) {

  return (
    <div className="agents-cards-item">
      <div className="agents-card-header" style={{ backgroundColor: primaryColor }}>
        <div className="agent-header-left">
          <span className="agent-header-name">{name}</span>
          <span className="agent-header-status">
            {status ? (
              <div className="agent-header-status-active" />
            ) : (
              <div className="agent-header-status-inactive" />
            )}
            <span>{status ? "Active" : "Inactive"}</span>
          </span>
        </div>
        <div className="agent-header-right">
          <div className="agent-header-right-icon">
            <Image
              src="/Assets/logo/dealcartLogo.png"
              alt="settings"
              width={70.431640625}
              height={74.23095703125}
            />
          </div>
        </div>
      </div>
      <div className="agents-card-stats">
        {conversations !== undefined &&
        <div className="agent-stat-item">
          <p className="stat-title">Conversations</p>
          <p className="stat-value">{conversations}</p>
        </div>
        }
        {openAi !== undefined && 
        <div className="agent-stat-item">
          <p className="stat-title">Total Open</p>
          <p className="stat-value">{openAi}</p>
        </div>
        }
        {openHum !== undefined &&
        <div className="agent-stat-item">
          <p className="stat-title">Open(Human)</p>
          <p className="stat-value">{openHum}</p>
        </div>
        }
        {(openAi !== undefined && openHum  !== undefined) &&
        <div className="agent-stat-item">
            <p className="stat-title">Open(AI)</p>
            <p className="stat-value">{openAi - openHum}</p>
          </div>
        }
      </div>
      <div className="agent-card-footer">
        <div className="agent-card-channels">
          <i className="fi fi-rr-comment text-[#828282] h-5 w-5"></i>
          {Object.entries(channels)
            .filter(([, v]) => v === true)
            .map(([key]) => (
              <Image
                key={key}
                src={`/logos/${key}.png`}
                alt={key}
                width={23}
                height={23}
              />
            ))}
        </div>
        <Link
          href={`/dashboard/agents/${id}/playground`}
          className="agent-view-button"
        >
          View
        </Link>
      </div>
    </div>
  );
}

export default Card;
