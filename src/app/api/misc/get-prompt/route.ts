import { NextRequest, NextResponse } from 'next/server';
import api from '../../axiosWrapper';

export async function POST(request: NextRequest) {
  try {
    const jsonData = await request.json();
    
    // Validate that we have the required JSON data
    if (!jsonData) {
      return NextResponse.json(
        { error: 'JSON configuration data is required' },
        { status: 400 }
      );
    }

    // Call the fast API to generate the prompt using axiosWrapper
    const fastApiResponse = await api.post('/agent/get_prompt', jsonData);
    
    // Return the generated prompt
    return NextResponse.json({
      success: true,
      prompt: (fastApiResponse.data as any).prompt || (fastApiResponse.data as any).main_prompt || fastApiResponse.data,
      jsonData: jsonData
    });

  } catch (error: any) {
    console.error('Error in get-prompt API:', error);
    
    // Handle axios errors specifically
    if (error.response) {
      console.error('Fast API error:', error.response.data);
      return NextResponse.json(
        { error: 'Failed to generate prompt from fast API', details: error.response.data },
        { status: error.response.status || 500 }
      );
    } else if (error.request) {
      console.error('No response from fast API:', error.request);
      return NextResponse.json(
        { error: 'No response from fast API' },
        { status: 503 }
      );
    } else {
      console.error('Request setup error:', error.message);
      return NextResponse.json(
        { error: 'Internal server error' },
        { status: 500 }
      );
    }
  }
}
