import { WhatsAppService } from "@/server-side-logic/service/whatsapp-rest.service";
import { NextResponse } from "next/server";

export async function DELETE(request: Request) {
    try {
        // Validate request body
        const body = await request.json();
        const { accessToken, whatsappBusinessAccountId } = body;

        if (!accessToken || !whatsappBusinessAccountId) {
            console.error('Missing required parameters:', { accessToken: !!accessToken, whatsappBusinessAccountId: !!whatsappBusinessAccountId });
            return NextResponse.json(
                { error: 'Missing required parameters' },
                { status: 400 }
            );
        }

        // Execute operations concurrently
        const [unsubscribeResponse, disconnectResponse] = await Promise.all([
            WhatsAppService.unSubscribeAppToWhatsapp({
                accessToken,
                whatsappBusinessAccountId
            }).catch(error => {
                console.error('Error unsubscribing from WhatsApp:', error);
                throw new Error('Failed to unsubscribe from WhatsApp');
            }),
            WhatsAppService.disconnectWhatsapp(accessToken).catch(error => {
                console.error('Error disconnecting WhatsApp:', error);
                throw new Error('Failed to disconnect WhatsApp');
            })
        ]);

        return NextResponse.json({
            success: true,
            unsubscribeResponse,
            disconnectResponse
        });

    } catch (error) {
        console.error('WhatsApp deletion error:', error);
        
        // Determine appropriate status code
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