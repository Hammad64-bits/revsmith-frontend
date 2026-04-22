import { WhatsAppService } from "@/server-side-logic/service/whatsapp-rest.service";
import { InstagramService } from "@/server-side-logic/service/instagram-rest.service";
import { NextResponse } from "next/server";

export async function DELETE(request: Request) {
    try {


        const body = await request.json();
        const { accessToken, instagramAccountId } = body;

        if (!accessToken || !instagramAccountId) {
            console.error('Missing required parameters:', { accessToken: !!accessToken, instagramAccountId: !!instagramAccountId });
            return NextResponse.json(
                { error: 'Missing required parameters' },
                { status: 400 }
            );
        }

        const unsubscribeResponse = await InstagramService.unsubscribeFromWebhooks({
            accessToken,
            instagramAccountId
        }).catch(error => {
            console.error('Error unsubscribing from WhatsApp:', error);
            throw new Error('Failed to unsubscribe from WhatsApp');
        })

        return NextResponse.json({
            success: true,
            unsubscribeResponse
        });

    } catch (error) {
        console.error('WhatsApp deletion error:', error);
        
        const statusCode = error instanceof Error && error.message.includes('Missing required parameters') 
            ? 400 
            : 500;

        return NextResponse.json(
            { 
                error: error instanceof Error ? error.message : 'Internal server error',
                timestamp: new Date().toISOString()
            },
            { status: statusCode }
        );
    }
}