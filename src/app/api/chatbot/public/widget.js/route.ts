import { NextRequest, NextResponse } from "next/server";
import { createClient } from '../../../../../../supabase/server'; // Changed from 'client' to 'server'

export async function GET(request: NextRequest) {
  // This is the JavaScript file loaded by the embed code
  // It creates an iframe that loads the ChatWidget component

  // Get agent ID from query parameter
  const url = new URL(request.url);
  const agentId = url.searchParams.get('agent-id');
  
  // Default dimensions
  let dbChatWidth = '400px';
  let dbChatHeight = '600px';
  let dbChatBottom = '20px';
  let dbChatLeftRight = '20px';
  let dbPosition = 'right';
  let appScriptBubbleSize = '24px';

  // Responsive positioning variables
  let dbMobilePosition = '';
  let dbMobileChatBottom = '';
  let dbMobileChatLeftRight = '';
  let dbTabletPosition = '';
  let dbTabletChatBottom = '';
  let dbTabletChatLeftRight = '';

  // Fetch from database if agent ID is provided
  if (agentId) {
    const supabase = await createClient();

    const { data: widgetConfig, error: configError } = await supabase
      .from('widget_details')
      .select('ui_config')
      .eq('agent_id', agentId); // Returns an array
    
    if (!configError && widgetConfig && widgetConfig.length > 0) {
      const uiConfig = widgetConfig[0].ui_config;
    
      // Check if widget is enabled - if not, return empty response
      if (uiConfig && uiConfig.enableWidget !== true) {
        return new NextResponse('', {
          headers: {
            "Content-Type": "application/javascript",
            "Cache-Control": "public, max-age=60",
            "Access-Control-Allow-Origin": "*",
            "Access-Control-Allow-Methods": "GET",
            "Access-Control-Allow-Headers": "Content-Type",
          },
        });
      }
    
      if (uiConfig) {
        dbChatWidth = uiConfig.chatWidth || dbChatWidth;
        
        // Parse height and width, add padding, re-string with px
        if (uiConfig.chatHeight) {
          const heightValue = parseInt(uiConfig.chatHeight);
          dbChatHeight = (heightValue + 20) + 'px';
        }
        if (uiConfig.chatWidth) {
          const widthValue = parseInt(uiConfig.chatWidth);
          dbChatWidth = (widthValue + 20) + 'px';
        }
        if (uiConfig.chatBottom) {
          dbChatBottom = uiConfig.chatBottom;
        }
        if (uiConfig.chatLeftRight) {
          dbChatLeftRight = uiConfig.chatLeftRight;
        }
        if (uiConfig.position) {
          dbPosition = uiConfig.position;
        }
        if (uiConfig.bubbleSize) {
          const bubbleSizeValue = parseInt(uiConfig.bubbleSize);
          appScriptBubbleSize = (bubbleSizeValue + 10) + 'px';
        }

        // Fetch responsive positioning data
        if (uiConfig.mobilePosition) {
          dbMobilePosition = uiConfig.mobilePosition;
        }
        if (uiConfig.mobileChatBottom) {
          dbMobileChatBottom = uiConfig.mobileChatBottom;
        }
        if (uiConfig.mobileChatLeftRight) {
          dbMobileChatLeftRight = uiConfig.mobileChatLeftRight;
        }
        if (uiConfig.tabletPosition) {
          dbTabletPosition = uiConfig.tabletPosition;
        }
        if (uiConfig.tabletChatBottom) {
          dbTabletChatBottom = uiConfig.tabletChatBottom;
        }
        if (uiConfig.tabletChatLeftRight) {
          dbTabletChatLeftRight = uiConfig.tabletChatLeftRight;
        }
      }
    } else {
      console.error('No widget config found or error occurred');
      return new NextResponse('', {
        headers: {
          "Content-Type": "application/javascript",
          "Cache-Control": "public, max-age=60",
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Allow-Methods": "GET",
          "Access-Control-Allow-Headers": "Content-Type",
        },
      });
    }
  } else {
    console.error('No agent ID provided in query parameters');
    return new NextResponse('', {
      headers: {
        "Content-Type": "application/javascript",
        "Cache-Control": "public, max-age=60",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "GET",
        "Access-Control-Allow-Headers": "Content-Type",
      },
    });
  }

  const js = `
    (function() {
      // Get script attributes
      const script = document.currentScript;
      const chatbotId = script.getAttribute('data-agent-id');
      const knowledgeBaseId = script.getAttribute('data-knowledge-base-id') || '';
      const organizationId = script.getAttribute('data-organization-id') || '';
      const title = script.getAttribute('data-title') || 'Chat Support';
      const primaryColor = script.getAttribute('data-primary-color') || '#2563eb';
      const secondaryColor = script.getAttribute('data-secondary-color') || '#f3f4f6';
      
      // Use database values for dimensions (injected from server)
      const chatWidth = '${dbChatWidth}';
      const chatHeight = '${dbChatHeight}';
      const position = '${dbPosition}';
      
      // Create container for the widget
      const container = document.createElement('div');
      container.id = 'chatbot-widget-container';
      container.style.position = 'fixed';
      container.style.zIndex = '9999';
      container.style.pointerEvents = 'none';
      
      if (position === 'right') {
        container.style.bottom = '${dbChatBottom}';
        container.style.right = '${dbChatLeftRight}';
      } else {
        container.style.bottom = '${dbChatBottom}';
        container.style.left = '${dbChatLeftRight}';
        container.style.right = 'auto';
      }

      // Add responsive CSS styles
      const style = document.createElement('style');
      style.textContent = \`
        @media (max-width: 1024px) and (min-width: 768px) {
          #chatbot-widget-container {
            bottom: \${'${dbTabletChatBottom}' || '${dbChatBottom}'} !important;
            right: \${('${dbTabletPosition}' === 'left' || ('${dbTabletPosition}' === '' && '${dbPosition}' === 'left')) ? 'auto' : ('${dbTabletChatLeftRight}' || '${dbChatLeftRight}')} !important;
            left: \${('${dbTabletPosition}' === 'left' || ('${dbTabletPosition}' === '' && '${dbPosition}' === 'left')) ? ('${dbTabletChatLeftRight}' || '${dbChatLeftRight}') : 'auto'} !important;
          }
        }
        
        @media (max-width: 767px) {
          #chatbot-widget-container {
            bottom: \${'${dbMobileChatBottom}' || '${dbChatBottom}'} !important;
            right: \${('${dbMobilePosition}' === 'left' || ('${dbMobilePosition}' === '' && '${dbPosition}' === 'left')) ? 'auto' : ('${dbMobileChatLeftRight}' || '${dbChatLeftRight}')} !important;
            left: \${('${dbMobilePosition}' === 'left' || ('${dbMobilePosition}' === '' && '${dbPosition}' === 'left')) ? ('${dbMobileChatLeftRight}' || '${dbChatLeftRight}') : 'auto'} !important;
          }
        }
      \`;
      document.head.appendChild(style);

      document.body.appendChild(container);
      
      // Create iframe to load the widget
      const iframe = document.createElement('iframe');
      iframe.style.border = 'none';
      iframe.style.backgroundColor = 'transparent';
      iframe.style.pointerEvents = 'auto';
      iframe.style.width = chatWidth;
      iframe.style.height = chatHeight;
      iframe.style.maxWidth = chatWidth;
      iframe.style.maxHeight = '1000px';
      iframe.style.overflow = 'hidden';
      iframe.style.display = 'block';
      iframe.style.position = 'relative';
      iframe.style.boxSizing = 'border-box';
      iframe.style.opacity = '0';
      iframe.style.transition = 'opacity 0.6s ease-in-out';
      iframe.setAttribute('allowtransparency', 'true');
      iframe.setAttribute('scrolling', 'no');
      iframe.setAttribute('allow', 'microphone;');
      
      iframe.onload = function() {
        iframe.style.opacity = '1';
      };
      
      // Set the iframe source
      const scriptSrc = script.src;
      const scriptOrigin = new URL(scriptSrc).origin;
      const widgetUrl = new URL('/widget', scriptOrigin);
      
      widgetUrl.searchParams.append('id', chatbotId);
      widgetUrl.searchParams.append('knowledgeBaseId', knowledgeBaseId);
      widgetUrl.searchParams.append('organizationId', organizationId);
      widgetUrl.searchParams.append('chatWidth', chatWidth);
      widgetUrl.searchParams.append('chatHeight', chatHeight);

      // Pass actual screen dimensions from parent window
      widgetUrl.searchParams.append('parentScreenWidth', window.innerWidth.toString());
      widgetUrl.searchParams.append('parentScreenHeight', window.innerHeight.toString());
      
      // Device detection
      const userAgent = navigator.userAgent.toLowerCase();
      const isMobileUserAgent = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(userAgent);
      const hasTouchScreen = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
      const isActuallyMobile = (window.innerWidth < 640) || (isMobileUserAgent && window.innerWidth < 768);
      widgetUrl.searchParams.append('parentIsMobile', isActuallyMobile.toString());
      
      iframe.src = widgetUrl.toString();
      container.appendChild(iframe);
      
      // Listen for messages from the widget iframe to adjust dimensions
      window.addEventListener('message', function(event) {
        if (event.data && event.data.type === 'WIDGET_STATE_CHANGE' && event.data.chatbotId === chatbotId) {
          const isOpen = event.data.isOpen;
          
          if (isOpen) {
            iframe.style.width = isActuallyMobile ? document.documentElement.clientWidth-50 +'px' : chatWidth;
            iframe.style.height = isActuallyMobile ? document.documentElement.clientHeight-100 +'px' : chatHeight;
            container.style.pointerEvents = 'none';
            iframe.style.pointerEvents = 'auto';
          } else {
            iframe.style.width = '${appScriptBubbleSize}';
            iframe.style.height = '${appScriptBubbleSize}';
            container.style.pointerEvents = 'none';
            iframe.style.pointerEvents = 'auto';
          }
        }
      });
    })();
  `;

  return new NextResponse(js, {
    headers: {
      "Content-Type": "application/javascript",
      "Cache-Control": "public, max-age=60",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}