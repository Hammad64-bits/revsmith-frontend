import api from "@/app/api/axiosWrapper";
import { NextResponse } from "next/server";


interface UploadedDocument {
  id: string;
  message: string;
  file_name: string;
  file_size: number;
  file_type: string;
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { agent_id, urls, user_id, organization_id } = body;

    if (!agent_id || !urls || !Array.isArray(urls)) {
      return NextResponse.json(
        { error: "Missing required fields: agent_id and urls array" },
        { status: 400 }
      );
    }

    const response = await api.post('/knowledge-base/save-urls-as-pdf/', {
      agent_id,
      urls,
      user_id,
      organization_id
    });

    // if (response.status === 200) {
    //   await api.post('/knowledge-base/confirm-upload');
      
      // Type assertion for response.data
      // const documents = response.data as UploadedDocument[];
      
      // Return the first document's ID for backward compatibility
      // The frontend will handle the array of documents
      return NextResponse.json({
        response: response.data
      });
    // }

    // return NextResponse.json(
    //   { error: "Failed to process URLs" },
    //   { status: response.status }
    // );
  } catch (error: any) {
    console.error('Error in URL upload:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to process URLs' },
      { status: 500 }
    );
  }
}


