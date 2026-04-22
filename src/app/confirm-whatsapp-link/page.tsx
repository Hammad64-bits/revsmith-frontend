'use client';

import { useEffect, useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Loader2, AlertTriangle, CheckCircle, XCircle } from 'lucide-react';

interface ConflictInfo {
  waBusinessAccountId: string;
  businessName: string;
  currentAgentId: string;
  currentAgentName: string;
  displayPhoneNumber: string;
}

interface TempData {
  tokenData: any;
  businesses: any[];
  newAgentId: string;
  conflictInfo: ConflictInfo[];
}

function ConfirmWhatsAppLinkContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [tempData, setTempData] = useState<TempData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const encodedData = searchParams.get('data');
    if (encodedData) {
      try {
        const parsedData = JSON.parse(decodeURIComponent(encodedData));
        setTempData(parsedData);
        
        // Store in localStorage for the API call
        localStorage.setItem('whatsapp_temp_data', JSON.stringify(parsedData));
      } catch (err) {
        setError('Invalid data received. Please try connecting again.');
      }
    } else {
      setError('No data received. Please try connecting again.');
    }
  }, [searchParams]);

  const handleConfirm = async () => {
    if (!tempData) return;
    
    setLoading(true);
    setError(null);

    try {
      const response = await fetch('/api/auth/whatsapp/confirm-link', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          newAgentId: tempData.newAgentId,
          tempData: tempData, // Send the full tempData to the API
        }),
      });

      const result = await response.json();

      if (response.ok) {
        // Clean up localStorage
        localStorage.removeItem('whatsapp_temp_data');
        
        // Redirect to success page
        router.push(`/dashboard/agents/${tempData.newAgentId}/channels?success=true&switched=true`);
      } else {
        setError(result.error || 'Failed to switch WhatsApp connection');
      }
    } catch (err) {
      setError('An error occurred. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    // Clean up localStorage
    localStorage.removeItem('whatsapp_temp_data');
    
    // Redirect back to channels page
    if (tempData) {
      router.push(`/dashboard/agents/${tempData.newAgentId}/channels`);
    } else {
      router.push('/dashboard');
    }
  };

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-600">
              <XCircle className="h-5 w-5" />
              Error
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-gray-600 mb-4">{error}</p>
            <Button onClick={() => router.push('/dashboard')} className="w-full">
              Go to Dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (!tempData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Card className="w-full max-w-md">
          <CardContent className="pt-6">
            <div className="flex items-center justify-center">
              <Loader2 className="h-8 w-8 animate-spin" />
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 p-4">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-orange-600">
            <AlertTriangle className="h-5 w-5" />
            WhatsApp Account Conflict Detected
          </CardTitle>
          <CardDescription>
            This WhatsApp account is already connected to another agent
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Alert>
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              The following WhatsApp business accounts are already connected to other agents:
            </AlertDescription>
          </Alert>

          <div className="space-y-3">
            {tempData.conflictInfo.map((conflict, index) => (
              <div key={index} className="p-3 border rounded-lg bg-gray-50">
                <div className="font-medium">{conflict.businessName}</div>
                <div className="text-sm text-gray-600">
                  Phone: {conflict.displayPhoneNumber}
                </div>
                <div className="text-sm text-gray-500">
                  Currently linked to: {conflict.currentAgentName}
                </div>
              </div>
            ))}
          </div>

          <div className="p-4 bg-blue-50 rounded-lg">
            <h3 className="font-medium text-blue-900 mb-2">What happens if you continue?</h3>
            <ul className="text-sm text-blue-800 space-y-1">
              <li>• The WhatsApp accounts will be switched to this new agent</li>
              <li>• Previous agent will lose access to these accounts</li>
              <li>• All conversations will be transferred to the new agent</li>
            </ul>
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="flex gap-3 pt-4">
            <Button
              onClick={handleCancel}
              variant="outline"
              className="flex-1"
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              onClick={handleConfirm}
              className="flex-1"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Switching...
                </>
              ) : (
                <>
                  <CheckCircle className="mr-2 h-4 w-4" />
                  Switch to This Agent
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// Loading fallback component
function LoadingFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50">
      <Card className="w-full max-w-md">
        <CardContent className="pt-6">
          <div className="flex items-center justify-center">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default function ConfirmWhatsAppLink() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <ConfirmWhatsAppLinkContent />
    </Suspense>
  );
} 