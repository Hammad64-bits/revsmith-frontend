declare module 'react-file-icon' {
    export const FileIcon: React.FC<{
      extension?: string;
      type?: string;
      glyphColor?: string;
      labelColor?: string;
      labelUppercase?: boolean;
      labelTextColor?: string;
      foldColor?: string;
      gradientOpacity?: number;
      fold?: boolean;
      radius?: number;
      [key: string]: any;
    }>;
    
    export const defaultStyles: Record<string, object>;
  }
  