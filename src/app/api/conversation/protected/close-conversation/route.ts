import { NextRequest, NextResponse } from "next/server";
import { conversationService } from "@/server-side-logic/service/conversation.service";
import { APISource } from "@/enum/api.channel.enum";

export async function POST(request: NextRequest) {
    try {
        const { conversationId, isClosed } = await request.json()

        if (!conversationId || typeof isClosed === "undefined") {
            return NextResponse.json(
                { error: "conversationId and isClosed are required" },
                { status: 400 }
            );
        }

        const protocol = request.headers.get("x-forwarded-proto") || "https";
        const host = request.headers.get("host");
        if (!host) {
            return NextResponse.json({ error: "Missing host header" }, { status: 500 });
        }

        const baseUrl = `${protocol}://${host}`;
        const url = `${baseUrl}/api/conversation/internal/close-conversation`;

        // Forward all headers from the original request
        const forwardedHeaders: Record<string, string> = {};
        
        // Copy all headers from the original request
        request.headers.forEach((value, key) => {
            // Skip content-length since we're sending a different body
            if (key.toLowerCase() !== 'content-length') {
                forwardedHeaders[key] = value;
            }
        });
        
        // Ensure content-type is set correctly
        forwardedHeaders["content-type"] = "application/json";
        forwardedHeaders["api-key"] = process.env.INTERNAL_API_KEY || "";
        console.log("SENDING TO INTERNAL CLOSE CONVERSATION WITH HEADERS:", forwardedHeaders);
        fetch(url, {
            method: "POST",
            headers: forwardedHeaders,
            body: JSON.stringify({ conversationId, isClosed, isHuman: true })
        }).then(async (res) => {
            if (!res.ok) {
                const text = await res.text().catch(() => "<no body>");
                console.error("internal close error body:", text);
            }
        }).catch((err) => console.error("Failed to trigger internal close:", err));
        console.log("INTERNAL CLOSE CONVERSATION DONE")
        return NextResponse.json({ queued: true }, { status: 202 });
    } catch (error: any) {
        console.error("Error in human message API:", error);
        return NextResponse.json(
            { error: error.message || "Failed to send human message" },
            { status: 500 }
        );
    }
}