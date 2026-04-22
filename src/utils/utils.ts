import { redirect } from "next/navigation";
import { MessageType } from "@/server-side-logic/service/fast-api.rest-api.service";
import { supabaseStorage } from "@/server-side-logic/models/supabase-storage";

/**
 * Redirects to a specified path with an encoded message as a query parameter.
 * @param {('error' | 'success')} type - The type of message, either 'error' or 'success'.
 * @param {string} path - The path to redirect to.
 * @param {string} message - The message to be encoded and added as a query parameter.
 * @returns {never} This function doesn't return as it triggers a redirect.
 */
export function encodedRedirect(
  type: "error" | "success",
  path: string,
  message: string,
) {
  return redirect(`${path}?${type}=${encodeURIComponent(message)}`);
}

export function decodeSearchParams(searchParams: { [key: string]: string | string[] | undefined }) {
  const status = searchParams.status as string | undefined;
  const message = searchParams.message as string | undefined;
  
  return {
    status: status || "",
    message: message || ""
  };
}

export async function getMediaIdFromUrl(url: string) {
  const headResponse = await fetch(url, { method: 'HEAD' });
  const contentType = headResponse.headers.get('content-type');
  return contentType;
}

export async function uploadMedia(params: {
  mediaId: string;
  organizationId: string;
  mediaType: MessageType;
}) {
  const downloadResponse = await fetch(params.mediaId);

  if (!downloadResponse.ok) {
    return { success: false, error: downloadResponse.statusText };
  }

  const mediaData = await downloadResponse.arrayBuffer();

  const fileExtension = params.mediaType === MessageType.IMAGE ? ".jpeg" : ".ogg";
  const fileName = `${Date.now()}${fileExtension}`;
  const filePath = `${params.organizationId}/${fileName}`;
  const file = new File([mediaData], fileName, { type: params.mediaType === MessageType.IMAGE ? "image/jpeg" : "audio/ogg" });
  const uploadedFile = await supabaseStorage.uploadFile(filePath, file);

  return { success: true, data: uploadedFile };
}