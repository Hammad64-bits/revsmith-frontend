// Helper function to create proper file path for storage policy
export const createStoragePath = (fileUrl: string, userOrgId: string | undefined): string => {
    // Remove the bucket prefix if present
    let cleanPath = fileUrl.replace('audio-image/', '');
    
    // If no userOrgId, return the clean path as is
    if (!userOrgId) {
      return cleanPath;
    }
    
    // If the path already starts with the user's org ID, use it as is
    if (cleanPath.startsWith(userOrgId + '/')) {
      return cleanPath;
    }
    
    // Extract the filename from the path
    const pathParts = cleanPath.split('/');
    const filename = pathParts[pathParts.length - 1];
    
    // Create path with user's org ID as the first folder
    return `${userOrgId}/${filename}`;
  };