"use client";

import { useEffect, useState, useRef } from 'react';
import { createClient } from '../../supabase/client';
import Script from 'next/script';

export default function RevsmithChatWidget() {
  const [isAuthenticated, setIsAuthenticated] = useState<boolean | null>(null);
  const [scriptKey, setScriptKey] = useState(0); // Force script re-render
  const supabase = createClient();
  const widgetLoadedRef = useRef(false);

  // Enhanced function to clean up widget elements
  const cleanupWidget = () => {
    console.log('🧹 Cleaning up widget elements...');
    
    // Remove the main widget container
    const widgetContainer = document.getElementById('chatbot-widget-container');
    if (widgetContainer) {
      console.log('✅ Removed chatbot-widget-container');
      widgetContainer.remove();
    }

    // Remove any iframes that might be from the widget
    const iframes = document.querySelectorAll('iframe');
    iframes.forEach((iframe) => {
      const src = iframe.src;
      if (src && (src.includes('/widget') || src.includes('chatbot'))) {
        console.log('✅ Removed widget iframe:', src);
        iframe.remove();
      }
    });

    // Remove any other widget-related elements
    const widgetElements = document.querySelectorAll('[id*="chatbot"], [id*="widget"], [class*="chatbot"], [class*="widget"]');
    widgetElements.forEach(element => {
      if (element.id !== 'conditional-chat-widget') {
        console.log('✅ Removed widget element:', element);
        element.remove();
      }
    });

    // Remove any script tags for the widget
    const scriptTags = document.querySelectorAll('script');
    scriptTags.forEach(script => {
      const src = script.src;
      if (src && src.includes('widget.js')) {
        console.log('✅ Removed widget script:', src);
        script.remove();
      }
    });

    widgetLoadedRef.current = false;
  };

  // Force cleanup on any auth state change to authenticated
  const handleAuthStateChange = (isNowAuthenticated: boolean) => {
    
    if (isNowAuthenticated) {
      // User is authenticated - clean up widget
      cleanupWidget();
      // Also clean up after a short delay to catch any delayed widget loads
      setTimeout(cleanupWidget, 500);
      setTimeout(cleanupWidget, 1000);
    } else {
      // User logged out - force script to re-render by changing key
      setScriptKey(prev => prev + 1);
    }
    
    setIsAuthenticated(isNowAuthenticated);
  };

  useEffect(() => {
    // Check initial auth state
    const checkAuthState = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        const isNowAuthenticated = !!user;
        console.log('🔍 Initial auth check:', isNowAuthenticated ? 'authenticated' : 'not authenticated');
        handleAuthStateChange(isNowAuthenticated);
      } catch (error) {
        console.error('❌ Error checking auth state:', error);
        setIsAuthenticated(false);
      }
    };

    checkAuthState();

    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      console.log('🔄 Auth event:', event, !!session?.user);
      const isNowAuthenticated = !!session?.user;
      handleAuthStateChange(isNowAuthenticated);
    });

    // Cleanup on component unmount
    return () => {
      console.log('🧩 Component unmounting - cleaning up');
      subscription.unsubscribe();
      cleanupWidget();
    };
  }, [supabase]);

  // Monitor for widget loading and clean up if user is authenticated
  useEffect(() => {
    if (isAuthenticated) {
      const checkForWidget = () => {
        const widgetContainer = document.getElementById('chatbot-widget-container');
        if (widgetContainer) {
          console.log('🚨 Found widget while authenticated - removing');
          cleanupWidget();
        }
      };

      // Check periodically for any widgets that might appear
      const interval = setInterval(checkForWidget, 1000);

      return () => {
        clearInterval(interval);
      };
    }
  }, [isAuthenticated]);

  // Don't render anything while checking auth state
  if (isAuthenticated === null) {
    console.log('⏳ Auth state loading...');
    return null;
  }

  // Only render the widget script if user is NOT authenticated
  if (isAuthenticated) {
    console.log('🚫 User authenticated - not rendering widget');
    return null;
  }

  console.log('✅ User not authenticated - rendering widget with key:', scriptKey);

  const handleScriptLoad = () => {
    console.log('📜 Widget script loaded with key:', scriptKey);
    widgetLoadedRef.current = true;
  };

  return (
    <div id="conditional-chat-widget">
    </div>
  );
} 