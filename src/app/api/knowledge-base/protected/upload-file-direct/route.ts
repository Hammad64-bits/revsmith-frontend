import { NextResponse } from 'next/server';
import api from '@/app/api/axiosWrapper';

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    console.log("before fetch", formData);
    const agentId = formData.get("agent_id");
    
    const url = `/knowledge-base/upload-file?agent_id=${agentId}`;
    
    const response = await api.post(url, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      timeout: 300000, // 5 minutes in milliseconds
    });


    if (response.status === 200) {
      await api.post('/knowledge-base/confirm-upload');
    }

    return NextResponse.json(response.data);
  } catch (error: any) {
    console.error('Error in knowledge base upload:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to upload knowledge base' },
      { status: 500 }
    );
  }
} 
