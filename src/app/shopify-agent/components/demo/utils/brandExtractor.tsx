export interface BrandColors {
    primary: string;
    secondary: string;
    accent: string;
  }
  
  export interface BrandInfo {
    colors: BrandColors;
    favicon: string;
    name: string;
  }
  
  export class BrandExtractor {
    private static rgbToHsl(r: number, g: number, b: number): [number, number, number] {
      r /= 255;
      g /= 255;
      b /= 255;
  
      const max = Math.max(r, g, b);
      const min = Math.min(r, g, b);
      let h: number, s: number, l: number;
  
      l = (max + min) / 2;
  
      if (max === min) {
        h = s = 0;
      } else {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
  
        switch (max) {
          case r:
            h = (g - b) / d + (g < b ? 6 : 0);
            break;
          case g:
            h = (b - r) / d + 2;
            break;
          case b:
            h = (r - g) / d + 4;
            break;
          default:
            h = 0;
        }
        h /= 6;
      }
  
      return [Math.round(h * 360), Math.round(s * 100), Math.round(l * 100)];
    }
  
    private static extractColorsFromCanvas(canvas: HTMLCanvasElement): string[] {
      const ctx = canvas.getContext('2d');
      if (!ctx) return [];
  
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;
      const colorMap = new Map<string, number>();
  
      // Sample pixels and count occurrences
      for (let i = 0; i < data.length; i += 16) { // Sample every 4th pixel
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const a = data[i + 3];
  
        if (a > 128) { // Only consider non-transparent pixels
          const [h, s, l] = this.rgbToHsl(r, g, b);
          
          // Skip very light or very dark colors
          if (l > 10 && l < 90 && s > 20) {
            const hslKey = `${h} ${s}% ${l}%`;
            colorMap.set(hslKey, (colorMap.get(hslKey) || 0) + 1);
          }
        }
      }
  
      // Sort by frequency and return top colors
      return Array.from(colorMap.entries())
        .sort(([, a], [, b]) => b - a)
        .slice(0, 3)
        .map(([color]) => color);
    }
  
        static async getFaviconUrl(url: string): Promise<string> {
      try {
        const domain = new URL(url).hostname;
        
        // Use Google's favicon service which handles CORS properly
        const googleFaviconUrl = `https://www.google.com/s2/favicons?domain=${domain}&sz=32`;
        
        // Return Google's service directly without testing (to avoid CORS issues)
        return googleFaviconUrl;
      } catch {
        return '/favicon.ico';
      }
    }
  
    static async extractBrandInfo(url: string): Promise<BrandInfo> {
      try {
        const domain = new URL(url);
        const faviconUrl = await this.getFaviconUrl(url);
        
        let colors: BrandColors = {
          primary: '142 76% 36%', // Shopify green default
          secondary: '95 76% 39%',
          accent: '221 83% 53%'
        };
  
                // Skip color extraction to avoid CORS issues
        // Keep default colors
  
        return {
          colors,
          favicon: faviconUrl,
          name: domain.hostname.replace('www.', '').split('.')[0]
        };
      } catch {
        return {
          colors: {
            primary: '142 76% 36%',
            secondary: '95 76% 39%', 
            accent: '221 83% 53%'
          },
          favicon: '/favicon.ico',
          name: 'Store'
        };
      }
    }
  
    static applyBrandTheme(brandInfo: BrandInfo): void {
      const root = document.documentElement;
      
      // Keep chat header black as requested
      root.style.setProperty('--chat-header-bg', 'hsl(222 84% 5%)');
      root.style.setProperty('--chat-header-text', 'hsl(0 0% 98%)');
      root.style.setProperty('--chat-accent', `hsl(${brandInfo.colors.accent})`);
      
      // Update brand colors for other uses
      root.style.setProperty('--brand-primary', brandInfo.colors.primary);
      root.style.setProperty('--brand-secondary', brandInfo.colors.secondary);
      root.style.setProperty('--brand-accent', brandInfo.colors.accent);
    }
  }
  