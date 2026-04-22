import React, { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { FileText, ExternalLink } from 'lucide-react';

declare global {
  interface Window {
    gapi: any;
    google: any;
  }
}

interface GooglePickerProps {
  onFileSelect: (fileId: string, fileName: string) => void;
  accessToken: string;
  apiKey: string;
  disabled?: boolean;
  onPickerOpen?: () => void;
  onPickerClose?: () => void;
}

export function GooglePicker({ onFileSelect, accessToken, apiKey, disabled = false, onPickerOpen, onPickerClose }: GooglePickerProps) {
  const [isPickerLoaded, setIsPickerLoaded] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedFile, setSelectedFile] = useState<{ id: string; name: string } | null>(null);

  useEffect(() => {
    // Load Google API
    const loadGoogleAPI = () => {
      if (typeof window !== 'undefined' && !window.gapi) {
        const script = document.createElement('script');
        script.src = 'https://apis.google.com/js/api.js';
        script.onload = () => {
          window.gapi.load('picker', () => {
            setIsPickerLoaded(true);
          });
        };
        document.head.appendChild(script);
      } else if (window.gapi) {
        window.gapi.load('picker', () => {
          setIsPickerLoaded(true);
        });
      }
    };

    loadGoogleAPI();
  }, []);

  const createPicker = () => {
    if (!isPickerLoaded || !accessToken || !apiKey) {
      console.error('Picker not ready or missing credentials');
      return;
    }

    setIsLoading(true);

    // Notify parent that picker is opening
    console.log('🚀 Creating Google Picker...');
    if (onPickerOpen) {
      console.log('📤 Calling onPickerOpen callback');
      onPickerOpen();
    } else {
      console.log('⚠️ No onPickerOpen callback provided');
    }

    try {
      // View to show only Google Spreadsheets
      const view = new window.google.picker.DocsView(window.google.picker.ViewId.SPREADSHEETS)
        .setMimeTypes('application/vnd.google-apps.spreadsheet');
      
      // Build the Picker
      const picker = new window.google.picker.PickerBuilder()
        .addView(view)
        .setOAuthToken(accessToken)
        .setDeveloperKey(apiKey)
        .setCallback((data: any) => {
          console.log('🔄 Google Picker callback triggered:', {
            action: data[window.google.picker.Response.ACTION],
            actionName: data[window.google.picker.Response.ACTION] === window.google.picker.Action.PICKED ? 'PICKED' :
                       data[window.google.picker.Response.ACTION] === window.google.picker.Action.CANCEL ? 'CANCEL' : 'UNKNOWN'
          });

          setIsLoading(false);

          // Notify parent that picker is closing
          console.log('📥 Calling onPickerClose callback');
          if (onPickerClose) {
            onPickerClose();
          } else {
            console.log('⚠️ No onPickerClose callback provided');
          }

          // Check if the user successfully selected a file
          if (data[window.google.picker.Response.ACTION] === window.google.picker.Action.PICKED) {
            const file = data[window.google.picker.Response.DOCUMENTS][0];
            const fileId = file[window.google.picker.Document.ID];
            const fileName = file[window.google.picker.Document.NAME];

            console.log('User selected the file:', fileName, 'ID:', fileId);
            
            setSelectedFile({ id: fileId, name: fileName });
            onFileSelect(fileId, fileName);
          } else if (data[window.google.picker.Response.ACTION] === window.google.picker.Action.CANCEL) {
            console.log('The user canceled the file selection.');
          }
        })
        .build();
      
      // Display the Picker UI
      console.log('👁️ Setting Google Picker visible (this should open the picker modal)');
      picker.setVisible(true);
    } catch (error) {
      console.error('Error creating picker:', error);
      setIsLoading(false);
      if (onPickerClose) {
        onPickerClose();
      }
    }
  };

  const handleOpenPicker = () => {
    if (!accessToken) {
      console.error('Access token is required');
      alert('Google access token is missing. Please ensure the Google Sheets integration is properly connected.');
      return;
    }
    if (!apiKey) {
      console.error('API key is required');
      alert('Google API key is missing. Please check your environment configuration.');
      return;
    }
    createPicker();
  };

  return (
    <div className="space-y-4">
      <div>
        <Label>Select Google Spreadsheet</Label>
        <p className="text-xs text-gray-500 mb-2">
          Choose the Google Spreadsheet you want to integrate with using Google Drive Picker
        </p>
      </div>

      {!accessToken && (
        <div className="p-4 border border-red-200 rounded-md bg-red-50">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-red-500 rounded-full flex items-center justify-center flex-shrink-0">
              <span className="text-white text-xs">!</span>
            </div>
            <div className="text-sm text-red-800">
              <p className="font-medium">Google Access Token Missing</p>
              <p>Please ensure the Google Sheets integration is properly connected.</p>
            </div>
          </div>
        </div>
      )}

      {!apiKey && (
        <div className="p-4 border border-red-200 rounded-md bg-red-50">
          <div className="flex items-center gap-2">
            <div className="w-4 h-4 bg-red-500 rounded-full flex items-center justify-center flex-shrink-0">
              <span className="text-white text-xs">!</span>
            </div>
            <div className="text-sm text-red-800">
              <p className="font-medium">Google API Key Missing</p>
              <p>Please check your environment configuration for NEXT_PUBLIC_GOOGLE_API_KEY.</p>
            </div>
          </div>
        </div>
      )}

      {selectedFile ? (
        <div className="p-4 border border-green-200 rounded-md bg-green-50">
          <div className="flex items-center gap-3">
            <FileText className="w-5 h-5 text-green-600" />
            <div className="flex-1">
              <div className="font-medium text-green-900">{selectedFile.name}</div>
              <div className="text-sm text-green-700">ID: {selectedFile.id}</div>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleOpenPicker}
              disabled={disabled || isLoading}
            >
              <ExternalLink className="w-4 h-4 mr-2" />
              Change
            </Button>
          </div>
        </div>
      ) : (
        <Button
          onClick={handleOpenPicker}
          disabled={disabled || isLoading || !isPickerLoaded || !accessToken || !apiKey}
          className="w-full"
          variant="outline"
        >
          {isLoading ? (
            <>
              <div className="w-4 h-4 animate-spin rounded-full border-2 border-current border-t-transparent mr-2" />
              Opening Picker...
            </>
                     ) : (
             <>
               <FileText className="w-4 h-4 mr-2" />
               {!accessToken || !apiKey ? 'Missing Credentials' : 'Select Spreadsheet with Google Picker'}
             </>
           )}
        </Button>
      )}

      {!isPickerLoaded && (
        <div className="text-xs text-gray-500">
          Loading Google Picker...
        </div>
      )}
    </div>
  );
}
