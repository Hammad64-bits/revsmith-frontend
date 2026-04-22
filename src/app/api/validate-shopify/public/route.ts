import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { url } = await req.json();
    
    if (!url || typeof url !== 'string') {
      return NextResponse.json({ 
        error: "URL is required",
        isValid: false 
      }, { status: 400 });
    }

    // Basic URL validation
    let parsedUrl: URL;
    try {
      parsedUrl = new URL(url);
    } catch {
      return NextResponse.json({ 
        error: "Invalid URL format",
        isValid: false 
      }, { status: 400 });
    }

    // Check if it's HTTPS (Shopify stores should be HTTPS)
    if (parsedUrl.protocol !== 'https:') {
      return NextResponse.json({ 
        error: "Shopify stores must use HTTPS",
        isValid: false 
      }, { status: 400 });
    }

    // Extract domain
    const domain = parsedUrl.hostname.replace('www.', '');
    
    // Test the Shopify store using the provided curl approach
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout
      
      const testResponse = await fetch(`${parsedUrl.protocol}//${parsedUrl.hostname}/api/mcp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          "jsonrpc": "2.0",
          "method": "tools/call",
          "id": 1,
          "params": {
            "name": "search_shop_catalog",
            "arguments": { "query": "coffee", "context": "reader" }
          }
        }),
        signal: controller.signal,
      });
      
      clearTimeout(timeoutId);

      if (testResponse.ok) {
        return NextResponse.json({ 
          isValid: true,
          domain: domain,
          message: "Valid Shopify store detected via API test"
        });
      } else {
        return NextResponse.json({ 
          error: "Shopify API test failed - store may not be accessible or not a valid Shopify store",
          isValid: false 
        }, { status: 400 });
      }

    } catch (fetchError: any) {
      if (fetchError.name === 'AbortError') {
        return NextResponse.json({ 
          error: "Request timed out. Please check the URL and try again.",
          isValid: false 
        }, { status: 408 });
      }
      
      return NextResponse.json({ 
        error: "This store is either not a shopify store, or MCP access is not enabled",
        isValid: false 
      }, { status: 500 });
    }

  } catch (error: any) {
    console.error('Shopify validation error:', error);
    return NextResponse.json({ 
      error: "Validation failed. Please try again.",
      isValid: false 
    }, { status: 500 });
  }
}