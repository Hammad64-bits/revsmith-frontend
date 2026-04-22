import { supabaseStorage } from "../models/supabase-storage";
import { MessageType } from "./fast-api.rest-api.service";
import { randomUUID } from "crypto";

export interface WidgetMediaUploadParams {
  file: File;
  organizationId: string;
  conversationId: string; // This is actually a unique upload identifier
  mediaType: MessageType;
}

interface WidgetResponse {
  success: boolean;
  data?: any;
  error?: any;
}

export class WidgetService {
  static async uploadMedia(params: WidgetMediaUploadParams): Promise<WidgetResponse> {
    const { file, organizationId, conversationId, mediaType } = params;
    
    try {
      // Determine file extension based on media type
      const fileExtension = mediaType === MessageType.IMAGE ? ".jpg" : ".ogg";
      
      // Generate unique filename using UUID (conversationId is actually a unique upload ID)
      const fileName = `${conversationId}${fileExtension}`;
      const filePath = `${organizationId}/${fileName}`;
      
      // Upload file to Supabase storage
      const uploadedFile = await supabaseStorage.uploadFile(filePath, file);
      
      // Return raw upload data like WhatsApp does
      const result = { 
        success: true, 
        data: uploadedFile
      };
      
      return result;
      
    } catch (error) {
      console.error('Error uploading widget media:', error);
      return { success: false, error };
    }
  }

  static async uploadMediaFromBase64(params: {
    base64Data: string;
    organizationId: string;
    conversationId: string; // This is actually a unique upload identifier
    mediaType: MessageType;
    fileName?: string;
  }): Promise<WidgetResponse> {
    const { base64Data, organizationId, conversationId, mediaType, fileName } = params;
    
    try {
      // Remove data URL prefix if present
      const base64Content = base64Data.replace(/^data:[^;]+;base64,/, '');
      
      // Convert base64 to buffer
      const buffer = Buffer.from(base64Content, 'base64');
      
      // Determine file extension and MIME type
      const fileExtension = mediaType === MessageType.IMAGE ? ".jpg" : ".ogg";
      const mimeType = mediaType === MessageType.IMAGE ? "image/jpeg" : "audio/ogg";
      
      // Generate filename using the unique upload ID
      const finalFileName = fileName || `${conversationId}${fileExtension}`;
      const filePath = `${organizationId}/${finalFileName}`;
      
      // Create File object from buffer
      const file = new File([buffer], finalFileName, { type: mimeType });
      
      // Upload file to Supabase storage
      const uploadedFile = await supabaseStorage.uploadFile(filePath, file);
      
      // Return raw upload data like WhatsApp does
      const result = { 
        success: true, 
        data: uploadedFile
      };
      
      return result;
      
    } catch (error) {
      console.error('Error uploading widget media from base64:', error);
      return { success: false, error };
    }
  }
} 