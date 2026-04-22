import { NextRequest, NextResponse } from "next/server";
import api from "@/app/api/axiosWrapper";

interface DeleteRequest {
  id: string; 
  agent_id: string;
  name: string;
}

export async function POST(request: NextRequest) {
  try {
    // Validate request body
    const body = await request.json();
    if (!body.id) {
      return NextResponse.json(
        { 
          success: false,
          error: "ID is required",
          message: "Knowledge base ID is required for deletion"
        },
        { status: 400 }
      );
    }

    const { agent_id, id, name } = body as DeleteRequest;

    // Delete the file from the knowledge base service
    const deleteResponse = await api.post(`/knowledge-base/delete-file?id=${id}`, {
      agent_id,
      name,
      id
    });
    
    if (deleteResponse.status !== 200) {
      throw new Error('Failed to delete file from knowledge base service');
    }

    if (deleteResponse.status === 200) {
      await api.post('/knowledge-base/confirm-upload');
    }

    return NextResponse.json({
      success: true,
      message: "Knowledge base deleted successfully",
      data: {
        id
      }
    }, { status: 200 });

  } catch (error) {
    console.error('Error deleting knowledge base:', error);
    
    const errorMessage = error instanceof Error ? error.message : "Failed to delete knowledge base";
    
    return NextResponse.json(
      {
        success: false,
        message: errorMessage,
        error: errorMessage
      },
      { status: 500 }
    );
  }
}
