"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Check, Copy, Code } from "lucide-react";

interface ChatWidgetEmbedCodeProps {
  chatbotId: string;
  knowledgeBaseId?: string;
  organizationId?: string;
  title?: string;
  primaryColor?: string;
  secondaryColor?: string;
  position?: "bottom-right" | "bottom-left";
}

export default function ChatWidgetEmbedCode({
  chatbotId,
  knowledgeBaseId,
  organizationId = "",
  title = "Chat Support",
  primaryColor = "#2563eb",
  secondaryColor = "#f3f4f6",
  position = "bottom-right",
}: ChatWidgetEmbedCodeProps) {
  const [copied, setCopied] = useState(false);
  const [activeTab, setActiveTab] = useState("script");

  // Generate the script tag for embedding with direct IDs
  const scriptCode = `<script src="${window.location.origin}/api/chatbot/public/widget.js" data-agent-id="${chatbotId}" data-knowledge-base-id="${knowledgeBaseId || ""}" data-organization-id="${organizationId || ""}" data-title="${title}" data-primary-color="${primaryColor}" data-secondary-color="${secondaryColor}" data-position="${position}" async></script>`;

  // Generate React component code
  const reactCode = `import { useEffect } from 'react';

export default function ChatbotWidget() {
  useEffect(() => {
    // Load the chatbot script
    const script = document.createElement('script');
    script.src = "${window.location.origin}/api/chatbot/public/widget.js";
    script.dataset.agentId = "${chatbotId}";
    script.dataset.knowledgeBaseId = "${knowledgeBaseId || ""}";
    script.dataset.organizationId = "${organizationId || ""}";
    script.dataset.title = "${title}";
    script.dataset.primaryColor = "${primaryColor}";
    script.dataset.secondaryColor = "${secondaryColor}";
    script.dataset.position = "${position}";
    script.async = true;
    
    document.body.appendChild(script);
    
    return () => {
      // Clean up on unmount
      document.body.removeChild(script);
    };
  }, []);
  
  return null; // This component doesn't render anything
}`;

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6">
      

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="script" className="flex items-center gap-2">
            <Code className="h-4 w-4" />
            <span>Script Tag</span>
          </TabsTrigger>
          <TabsTrigger value="react" className="flex items-center gap-2">
            <Code className="h-4 w-4" />
            <span>React Component</span>
          </TabsTrigger>
        </TabsList>

        <TabsContent value="script" className="mt-4">
          <Card>
            <CardContent className="pt-6">
              <div className="relative">
                <pre className="bg-muted overflow-x-auto p-4 rounded-md text-sm font-mono">
                  {scriptCode}
                </pre>
                <Button
                  size="sm"
                  variant="ghost"
                  className="absolute right-2 top-2"
                  onClick={() => copyToClipboard(scriptCode)}
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-green-500" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </div>
              <div className="mt-4 text-sm text-muted-foreground">
                <p>Add this script tag to the bottom of your HTML body.</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="react" className="mt-4">
          <Card>
            <CardContent className="pt-6">
              <div className="relative">
                <pre className="bg-muted overflow-x-auto p-4 rounded-md text-sm font-mono">
                  {reactCode}
                </pre>
                <Button
                  size="sm"
                  variant="ghost"
                  className="absolute right-2 top-2"
                  onClick={() => copyToClipboard(reactCode)}
                >
                  {copied ? (
                    <Check className="h-4 w-4 text-green-500" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </div>
              <div className="mt-4 text-sm text-muted-foreground">
                <p>
                  Create a new component with this code in your React project.
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      <div className="space-y-2">
        <h3 className="text-lg font-medium">Installation Instructions</h3>
        <ol className="list-decimal list-inside space-y-2 text-sm">
          <li>Copy the code above</li>
          <li>Paste it into your website's HTML or React component</li>
          <li>
            The chatbot will appear as a chat button in the{" "}
            {position.replace("-", " ")}
          </li>
          <li>
            Customize the appearance by changing the data attributes in the
            script tag
          </li>
        </ol>
      </div>
    </div>
  );
}
