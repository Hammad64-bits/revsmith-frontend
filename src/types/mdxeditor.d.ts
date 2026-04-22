declare module '@mdxeditor/editor/plugins/toolbar' {
  import { ReactNode } from 'react';

  export interface ToolbarButtonProps {
    children?: ReactNode;
    className?: string;
    onClick?: () => void;
  }

  export const BoldToolbarButton: React.FC<ToolbarButtonProps>;
  export const ItalicToolbarButton: React.FC<ToolbarButtonProps>;
  export const HeadingToolbarButton: React.FC<ToolbarButtonProps>;
  export const ListsToolbarButton: React.FC<ToolbarButtonProps>;
  export const BlockquoteToolbarButton: React.FC<ToolbarButtonProps>;
  export const UndoToolbarButton: React.FC<ToolbarButtonProps>;
  export const RedoToolbarButton: React.FC<ToolbarButtonProps>;
} 