import { createClient } from "../../../../../../supabase/client";
import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const chatbotId = searchParams.get("id");
    const knowledgeBaseId = searchParams.get("knowledgeBaseId") || "";
    const organizationId = searchParams.get("organizationId") || "";

    if (!chatbotId) {
      return NextResponse.json(
        { error: "Chatbot ID is required" },
        { status: 400 },
      );
    }

    try {
      const supabase = createClient();

      // Fetch the agent data
      const { data: agent, error: agentError } = await supabase
        .from("agents")
        .select("*")
        .eq("id", chatbotId)
        .single();

      if (agentError || !agent) {
        // If we can't find the agent, return a mock configuration
        return NextResponse.json({
          agentId: chatbotId,
          knowledgeBaseId: knowledgeBaseId || "",
          organizationId: organizationId || "",
        });
      }

      // Return the configuration
      return NextResponse.json({
        agentId: agent.id,
        knowledgeBaseId: knowledgeBaseId || agent.knowledge_base_id || "",
        organizationId: organizationId || agent.organization_id || "",
      });
    } catch (dbError) {
      console.error("Database error:", dbError);
      // Return a mock configuration if we can't access the database
      return NextResponse.json({
        agentId: chatbotId,
        knowledgeBaseId: knowledgeBaseId || "",
        organizationId: organizationId || "",
      });
    }
  } catch (error) {
    console.error("Error in embed-config API:", error);
    return NextResponse.json({
      error: "Error in embed-config API:",
    });
  }
}
