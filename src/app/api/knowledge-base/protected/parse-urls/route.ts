import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const { url } = await request.json();

    if (!url) {
      return NextResponse.json({ error: 'URL is required' }, { status: 400 });
    }

    // Normalize the URL
    const baseUrl = new URL(url);
    const baseUrlString = `${baseUrl.protocol}//${baseUrl.hostname}`;
    
    const urls = new Set<string>();

    // Try to fetch and parse sitemap
    try {
      const sitemapResponse = await fetch(`${baseUrlString}/sitemap.xml`);
      if (sitemapResponse.ok) {
        const sitemapText = await sitemapResponse.text();
        // Extract URLs directly from the XML content
        const urlMatches = sitemapText.match(/<loc>(.*?)<\/loc>/g) || [];
        const extractedUrls = urlMatches.map(loc => 
          loc.replace('<loc>', '').replace('</loc>', '').trim()
        );
        extractedUrls.forEach(url => urls.add(url));
      }
    } catch (error) {
      console.error('Error parsing sitemap:', error);
    }

    // Try to fetch and parse robots.txt
    try {
      const robotsResponse = await fetch(`${baseUrlString}/robots.txt`);
      if (robotsResponse.ok) {
        const robotsText = await robotsResponse.text();
        const robotsSitemaps = robotsText.match(/Sitemap: (.*)/gi)?.map(line => 
          line.replace('Sitemap: ', '').trim()
        ) || [];
        robotsSitemaps.forEach(url => urls.add(url));
      }
    } catch (error) {
      console.error('Error parsing robots.txt:', error);
    }

    // Convert Set to Array and limit to 10 URLs
    const uniqueUrls = Array.from(urls).slice(0, 10);

    return NextResponse.json({ urls: uniqueUrls });
  } catch (error) {
    console.error('Error parsing URLs:', error);
    return NextResponse.json({ error: 'Failed to parse URLs' }, { status: 500 });
  }
} 