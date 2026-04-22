import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const { url, method, headers, body } = await request.json();

    // Validate URL
    if (!url) {
      return NextResponse.json(
        { error: 'URL is required' },
        { status: 400 }
      );
    }

    // Validate method
    const allowedMethods = ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'];
    if (!allowedMethods.includes(method)) {
      return NextResponse.json(
        { error: 'Invalid HTTP method' },
        { status: 400 }
      );
    }

    // Prepare request options
    const requestOptions: RequestInit = {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...headers,
      },
    };

    // Add body for non-GET requests
    if (method !== 'GET' && body) {
      requestOptions.body = body;
    }

    // Make the request
    const response = await fetch(url, requestOptions);
    
    // Get response headers
    const responseHeaders: Record<string, string> = {};
    response.headers.forEach((value, key) => {
      responseHeaders[key] = value;
    });

    // Get response body
    let responseBody = '';
    try {
      responseBody = await response.text();
    } catch (error) {
      responseBody = 'Unable to read response body';
    }

    // Return the response
    return NextResponse.json({
      success: response.ok,
      statusCode: response.status,
      statusText: response.statusText,
      responseHeaders,
      responseBody,
      originalUrl: url,
      method,
    });

  } catch (error) {
    console.error('Proxy error:', error);
    return NextResponse.json(
      { 
        error: 'Failed to proxy request',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  return NextResponse.json(
    { error: 'Only POST requests are supported' },
    { status: 405 }
  );
} 