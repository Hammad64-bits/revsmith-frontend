"use client";
import { useState, useCallback } from "react";
import { useRouter } from "next/navigation";
  import { Input as AntInput } from "antd";
  import { Button as AntdButton } from "antd";
import { useToast } from "@/hooks/use-toast";
import { CheckCircle, XCircle, Loader2 } from "lucide-react";

// Custom debounce hook
const useDebounce = (callback: Function, delay: number) => {
  const [debounceTimer, setDebounceTimer] = useState<NodeJS.Timeout | null>(
    null
  );

  const debouncedCallback = useCallback(
    (...args: any[]) => {
      if (debounceTimer) {
        clearTimeout(debounceTimer);
      }

      const newTimer = setTimeout(() => {
        callback(...args);
      }, delay);

      setDebounceTimer(newTimer);
    },
    [callback, delay, debounceTimer]
  );

  return debouncedCallback;
};

const UrlInput = () => {
  const [url, setUrl] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isValidating, setIsValidating] = useState(false);
  const [validationState, setValidationState] = useState<
    "idle" | "validating" | "valid" | "invalid"
  >("idle");
  const [validationError, setValidationError] = useState("");
  const router = useRouter();
  const { toast } = useToast();

  const validateUrl = (url: string): boolean => {
    try {
      const urlObj = new URL(url.startsWith("http") ? url : `https://${url}`);
      return ["http:", "https:"].includes(urlObj.protocol);
    } catch {
      return false;
    }
  };

  const validateShopifyStore = async (
    url: string
  ): Promise<{ isValid: boolean; error?: string; domain?: string }> => {
    try {
      const response = await fetch("/api/validate-shopify/public", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ url }),
      });

      const data = await response.json();

      if (response.ok) {
        return { isValid: data.isValid, domain: data.domain };
      } else {
        return { isValid: false, error: data.error };
      }
    } catch (error) {
      return { isValid: false, error: "Validation failed. Please try again." };
    }
  };

  const performValidation = async (urlToValidate: string) => {
    if (!urlToValidate.trim() || !validateUrl(urlToValidate)) {
      setValidationState("idle");
      setValidationError("");
      return;
    }

    setIsValidating(true);
    setValidationState("validating");

    const normalizedUrl = urlToValidate.startsWith("http")
      ? urlToValidate
      : `https://${urlToValidate}`;
    const validation = await validateShopifyStore(normalizedUrl);

    setIsValidating(false);

    if (validation.isValid) {
      setValidationState("valid");
      setValidationError("");
    } else {
      setValidationState("invalid");
      setValidationError(validation.error || "Not a valid Shopify store");
    }
  };

  // Debounced validation with 800ms delay
  const debouncedValidation = useDebounce(performValidation, 800);

  const handleUrlChange = (newUrl: string) => {
    setUrl(newUrl);
    setValidationState("idle");
    setValidationError("");

    // Trigger debounced validation
    debouncedValidation(newUrl);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!url.trim()) {
      toast({
        title: "Please enter a URL",
        description: "Enter your store URL to get started",
        variant: "destructive",
      });
      return;
    }

    if (!validateUrl(url)) {
      toast({
        title: "Invalid URL",
        description: "Please enter a valid website URL",
        variant: "destructive",
      });
      return;
    }

    // If we haven't validated yet or validation failed, validate now
    if (validationState === "idle" || validationState === "invalid") {
      setIsValidating(true);
      setValidationState("validating");

      const normalizedUrl = url.startsWith("http") ? url : `https://${url}`;
      const validation = await validateShopifyStore(normalizedUrl);

      setIsValidating(false);

      if (!validation.isValid) {
        toast({
          title: "Not a Shopify Store",
          description:
            validation.error || "Please enter a valid Shopify store URL",
          variant: "destructive",
        });
        return;
      }

      setValidationState("valid");
    }

    // If validation is still in progress, wait for it
    if (validationState === "validating") {
      toast({
        title: "Please wait",
        description: "Validating your store...",
        variant: "default",
      });
      return;
    }

    // If validation failed, don't proceed
    if (validationState === "invalid") {
      toast({
        title: "Not a Shopify Store",
        description:
          validationError || "Please enter a valid Shopify store URL",
        variant: "destructive",
      });
      return;
    }

    setIsLoading(true);

    try {
      // Normalize URL
      const normalizedUrl = url.startsWith("http") ? url : `https://${url}`;

      // Navigate to chat with URL parameter
      router.push(
        `/shopify-agent/chat?url=${encodeURIComponent(normalizedUrl)}`
      );
    } catch (error) {
      toast({
        title: "Error",
        description: "Something went wrong. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const getValidationIcon = () => {
    if (isValidating || validationState === "validating") {
      return <Loader2 className="w-4 h-4 animate-spin text-blue-500" />;
    }
    if (validationState === "valid") {
      return <CheckCircle className="w-4 h-4 text-green-500" />;
    }
    if (validationState === "invalid") {
      return <XCircle className="w-4 h-4 text-red-500" />;
    }
    return null;
  };

  const getInputBorderColor = () => {
    if (validationState === "valid")
      return "border-green-500 focus:border-green-500";
    if (validationState === "invalid")
      return "border-red-500 focus:border-red-500";
    if (validationState === "validating")
      return "border-blue-500 focus:border-blue-500";
    return "border-2 focus:border-primary";
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-12 mt-4">
      <div className="space-y-2">
        <div className="relative">
          <AntInput
            type="text"
            value={url}
            onChange={(e) => handleUrlChange(e.target.value)}
            placeholder="Your Shopify store URL"
            className={` demo-input ${getInputBorderColor()}`}
            disabled={isLoading}
           
          />
          {getValidationIcon() && (
            <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
              {getValidationIcon()}
            </div>
          )}
        </div>

        {validationState === "valid" && (
          <>
            <p className="text-sm text-green-600 flex items-center justify-start gap-2">
              <CheckCircle className="w-4 h-4" />
              Valid Shopify store detected
            </p>
            <AntdButton
              disabled={isLoading || isValidating}
              className="auth-submit-button"
              onClick={handleSubmit}
            >
              {isLoading
                ? "Setting up your AI Agent..."
                : isValidating
                  ? "Validating store..."
                  : "Create AI Shopping Agent"}
            </AntdButton>
          </>
        )}

        {validationState === "invalid" && validationError && (
          <p className="text-sm text-red-600  flex items-center justify-start gap-2">
            <XCircle className="w-4 h-4" />
            {validationError}
          </p>
        )}

        <p className="text-sm text-muted-foreground pt-4 ">
          No login or credit card required
        </p>
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-black text-sm">or use example shops:</p>
        <div className="flex gap-2 mt-1 justify-start">
          {["kelly.com","asimjofa.com", "tabiyat.pk"].map((example) => (
            <button
              key={example}
              type="button"
              onClick={() => handleUrlChange(example)}
              className="demo-chip"
            >
              {example}
            </button>
          ))}
        </div>
      </div>
    </form>
  );
};

export default UrlInput;
