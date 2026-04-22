import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Switch } from "@/components/ui/switch";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { MoreVertical, Loader2 } from "lucide-react";
import Image from "next/image";
import Link from "next/link";

// Add custom CSS animation
const breathingAnimation = `
  @keyframes breathing {
    0%, 100% {
      transform: scale(1);
      box-shadow: 0 0 10px rgba(239, 68, 68, 0.5);
    }
    50% {
      transform: scale(1.05);
      box-shadow: 0 0 15px rgba(239, 68, 68, 0.7);
    }
  }
`;

function AgentCard({
  agent,
  handleSwitchToggle,
  handleHandoverToggle,
  loadingSwitches,
  refreshAgents,
  setRefreshAgents,
}: {
  agent: any;
  handleSwitchToggle: (id: string, checked: boolean) => void;
  handleHandoverToggle: (id: string, checked: boolean) => void;
  loadingSwitches: { [key: string]: { active?: boolean; handoff?: boolean } };
  refreshAgents: boolean;
  setRefreshAgents: (refresh: boolean) => void;
}) {
  const grayedOutAgents = (agent: any) => {
    if (agent.is_active) {
      return "bg-black";
    }
    return "bg-gray-500";
  };

  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: breathingAnimation }} />
      <Link
        key={agent.id}
        href={`/dashboard/agents/${agent.id}/playground`}
        className="w-full"
      >
        <Card className="hover:bg-gray-50/80 transition-all hover:shadow-md shadow-none relative">
          {/* Human handoff notification badge */}
          {agent.human_open_conversations !== undefined &&
            agent.human_open_conversations !== null &&
            Number(agent.human_open_conversations) > 0 && (
              <div className="absolute -top-2 -right-2 z-10">
                <div
                  className="bg-red-500 text-white text-xs font-bold rounded-full h-6 w-6 flex items-center justify-center shadow-lg transition-all duration-300 ease-in-out hover:scale-110 hover:shadow-xl animate-pulse"
                  style={{
                    animation: "breathing 2s ease-in-out infinite",
                    boxShadow: "0 0 10px rgba(239, 68, 68, 0.5)",
                  }}
                >
                  {agent.human_open_conversations > 99
                    ? "99+"
                    : agent.human_open_conversations}
                </div>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <div className="absolute inset-0 cursor-pointer" />
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>
                        {agent.human_open_conversations} conversation
                        {agent.human_open_conversations !== 1 ? "s" : ""}{" "}
                        require human assistance
                      </p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
            )}
          <CardHeader className="pb-2 mb-5">
            <div className="flex justify-between items-center">
              <div className="flex gap-3 items-center">
                <div
                  className={`bg-gradient-to-br text-white h-10 w-10 rounded-full flex items-center justify-center font-semibold ${grayedOutAgents(agent)}`}
                >
                  {agent.name.charAt(0)}
                </div>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger>
                      <CardTitle className="truncate max-w-28 text-nowrap w-auto pb-1 leading-5">
                        {agent.name}
                      </CardTitle>
                    </TooltipTrigger>
                    <TooltipContent>
                      <p>{agent.name}</p>
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
              <div className="flex items-center gap-2">
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger>
                      <div
                        className={`text-xs font-medium ${agent.is_active ? "text-green-500 border border-green-500 rounded-md px-2 py-1 bg-green-500/10" : "text-red-500 border border-red-500 rounded-md px-2 py-1 bg-red-500/10"}`}
                      >
                        {agent.is_active ? "Active" : "Inactive"}
                      </div>
                    </TooltipTrigger>
                    <TooltipContent>
                      {agent.is_active ? (
                        <p>This agent is active</p>
                      ) : (
                        <p>This agent is inactive</p>
                      )}
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0 hover:bg-gray-100"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                      }}
                    >
                      <MoreVertical className="h-4 w-4" />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent
                    align="end"
                    className="w-56"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                    }}
                  >
                    <div className="p-3 space-y-4">
                      <div
                        className="flex items-center justify-between"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                        }}
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium">
                            Active Status
                          </span>
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger>
                                <div className="w-3 h-3 bg-gray-300 rounded-full flex items-center justify-center">
                                  <span className="text-xs text-gray-600">
                                    ?
                                  </span>
                                </div>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Set the agent as active/inactive</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                        <div
                          className="flex items-center gap-2"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                          }}
                        >
                          {loadingSwitches[agent.id]?.active && (
                            <Loader2 className="h-4 w-4 animate-spin text-gray-500" />
                          )}
                          <Switch
                            checked={agent.is_active}
                            onCheckedChange={(checked) => {
                              handleSwitchToggle(agent.id, checked);
                              setRefreshAgents(!refreshAgents);
                            }}
                            disabled={loadingSwitches[agent.id]?.active}
                          />
                        </div>
                      </div>

                      <div
                        className="flex items-center justify-between"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                        }}
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-medium">
                            Human Handoff
                          </span>
                          <TooltipProvider>
                            <Tooltip>
                              <TooltipTrigger>
                                <div className="w-3 h-3 bg-gray-300 rounded-full flex items-center justify-center">
                                  <span className="text-xs text-gray-600">
                                    ?
                                  </span>
                                </div>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Enable/Disable human handoff</p>
                              </TooltipContent>
                            </Tooltip>
                          </TooltipProvider>
                        </div>
                        <div
                          className="flex items-center gap-2"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                          }}
                        >
                          {loadingSwitches[agent.id]?.handoff && (
                            <Loader2 className="h-4 w-4 animate-spin text-gray-500" />
                          )}
                          <Switch
                            checked={agent.human_handoff}
                            onCheckedChange={(checked) => {
                              handleHandoverToggle(agent.id, checked);
                            }}
                            disabled={loadingSwitches[agent.id]?.handoff}
                          />
                        </div>
                      </div>
                    </div>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              {/* Conversations Count */}
              <div className="flex items-center gap-2">
                <div className="bg-gray-300 p-1.5 rounded-md flex items-center justify-center w-7 h-7">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-4 w-4 text-gray-700"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path d="M2 5a2 2 0 012-2h7a2 2 0 012 2v4a2 2 0 01-2 2H9l-3 3v-3H4a2 2 0 01-2-2V5z" />
                    <path d="M15 7v2a4 4 0 01-4 4H9.828l-1.766 1.767c.28.149.599.233.938.233h2l3 3v-3h2a2 2 0 002-2V9a2 2 0 00-2-2h-1z" />
                  </svg>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Conversations</p>
                  <p className="text-sm font-medium">
                    {agent.conversation_count_total}
                  </p>
                </div>
              </div>

              {/* Pending Conversations */}
              <div className="flex items-center gap-2">
                <div className="bg-gray-300 p-1.5 rounded-md flex items-center justify-center w-7 h-7">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-4 w-4 text-gray-700"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path
                      fillRule="evenodd"
                      d="M10 18a8 8 0 100-16 8 8 0 000 16zm1-12a1 1 0 10-2 0v4a1 1 0 00.293.707l2.828 2.829a1 1 0 101.415-1.415L11 9.586V6z"
                      clipRule="evenodd"
                    />
                  </svg>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Open</p>
                  <p className="text-sm font-medium">
                    {agent.conversation_open_count}
                  </p>
                </div>
              </div>

              {/* Connected Channels */}
              <div className="flex items-center gap-2">
                <div className="bg-gray-300 p-1.5 rounded-md flex items-center justify-center w-7 h-7">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-4 w-4 text-gray-700"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path d="M2 5a2 2 0 012-2h7a2 2 0 012 2v4a2 2 0 01-2 2H9l-3 3v-3H4a2 2 0 01-2-2V5z" />
                  </svg>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Channels</p>
                  <div className="flex gap-1 mt-1">
                    <span className="inline-flex items-center gap-1 px-2 py-1 bg-gray-100 text-xs rounded-md">
                      <TooltipProvider>
                        <Tooltip>
                          <TooltipTrigger>
                            <Image
                              src="/logos/chat.png"
                              alt="widget Logo"
                              width={16}
                              height={16}
                            />
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>Widget</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                      {agent.has_whatsapp && (
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger>
                              <Image
                                src="/logos/whatsapp-icon.png"
                                alt="Whatsapp Logo"
                                width={16}
                                height={16}
                              />
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Whatsapp</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      )}
                      {agent.has_instagram && (
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger>
                              <Image
                                src="/logos/instagram.png"
                                alt="Instagram Logo"
                                width={16}
                                height={16}
                              />
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Instagram</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      )}
                      {agent.has_messenger && (
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger>
                              <Image
                                src="/logos/messenger.png"
                                alt="Messenger Logo"
                                width={16}
                                height={16}
                              />
                            </TooltipTrigger>
                            <TooltipContent>
                              <p>Messenger</p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      )}
                    </span>
                  </div>
                </div>
              </div>

              {/* Integrations */}
              <div className="flex items-center gap-2">
                <div className="bg-gray-300 p-1.5 rounded-md flex items-center justify-center w-7 h-7">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-4 w-4 text-gray-700"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path
                      fillRule="evenodd"
                      d="M3 5a2 2 0 012-2h10a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V5zm11 1H6v8l4-2 4 2V6z"
                      clipRule="evenodd"
                    />
                  </svg>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Integrations</p>
                  <div className="flex gap-1 mt-1">
                    {agent.integrations && agent.integrations.length > 0 ? (
                      <div className="inline-flex items-center gap-1 px-2 py-1 bg-gray-100 text-xs rounded-md">
                        {agent.integrations.map(
                          (integration: string, index: number) => {
                            if (integration === "shopify") {
                              return (
                                <TooltipProvider key={index}>
                                  <Tooltip>
                                    <TooltipTrigger>
                                      <Image
                                        src="/logos/shopify.svg"
                                        alt="shopify logo"
                                        width={18}
                                        height={18}
                                      />
                                    </TooltipTrigger>
                                    <TooltipContent>
                                      <p>Shopify</p>
                                    </TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                              );
                            } else {
                              return (
                                <TooltipProvider key={index}>
                                  <Tooltip>
                                    <TooltipTrigger>
                                      <Image
                                        src="/logos/custom-tools.png"
                                        alt="Widget Logo"
                                        width={16}
                                        height={16}
                                      />
                                    </TooltipTrigger>
                                    <TooltipContent>
                                      <p>{integration}</p>
                                    </TooltipContent>
                                  </Tooltip>
                                </TooltipProvider>
                              );
                            }
                          }
                        )}
                      </div>
                    ) : (
                      <span className="text-sm text-black">None</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Creation Date */}
              <div className="flex items-center gap-2 col-span-2">
                <div className="bg-gray-300 p-1.5 rounded-md flex items-center justify-center w-7 h-7">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-4 w-4 text-gray-700"
                    viewBox="0 0 20 20"
                    fill="currentColor"
                  >
                    <path
                      fillRule="evenodd"
                      d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z"
                      clipRule="evenodd"
                    />
                  </svg>
                </div>
                <div>
                  <p className="text-xs text-gray-500">Creation Date</p>
                  <p className="text-sm font-medium">
                    {new Date(agent.created_at || "").toLocaleDateString(
                      "en-US",
                      { year: "numeric", month: "short", day: "numeric" }
                    )}
                  </p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </Link>
    </>
  );
}

export default AgentCard;
