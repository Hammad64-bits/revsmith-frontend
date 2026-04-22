"use client";

import { Input } from "./input";
import { Button } from "./button";
import { useState } from "react";
import { Check, X, Edit3 } from "lucide-react";

interface MaxConversationsInputProps {
  currentValue: number;
  onValueChange: (value: number) => void;
  size?: "sm" | "md" | "lg";
}

export function MaxConversationsInput({
  currentValue,
  onValueChange,
  size = "md"
}: MaxConversationsInputProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [inputValue, setInputValue] = useState(currentValue.toString());

  const sizeClasses = {
    sm: {
      input: "h-7 text-xs",
      button: "h-7 w-7 p-0",
      icon: "h-3 w-3"
    },
    md: {
      input: "h-8 text-sm",
      button: "h-8 w-8 p-0",
      icon: "h-3.5 w-3.5"
    },
    lg: {
      input: "h-9 text-base",
      button: "h-9 w-9 p-0",
      icon: "h-4 w-4"
    }
  };

  const currentSize = sizeClasses[size];

  const handleSave = () => {
    const numValue = parseInt(inputValue);
    if (numValue > 0 && numValue <= 100) {
      onValueChange(numValue);
      setIsEditing(false);
    }
  };

  const handleCancel = () => {
    setInputValue(currentValue.toString());
    setIsEditing(false);
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSave();
    } else if (e.key === 'Escape') {
      handleCancel();
    }
  };

  if (isEditing) {
    return (
      <div className="flex items-center gap-1">
        <Input
          type="number"
          min="1"
          max="100"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          onKeyDown={handleKeyPress}
          className={`${currentSize.input} w-16 text-center`}
          autoFocus
        />
        <Button
          size="sm"
          onClick={handleSave}
          className={`${currentSize.button}`}
        >
          <Check className={currentSize.icon} />
        </Button>
        <Button
          variant="outline"
          size="sm"
          onClick={handleCancel}
          className={`${currentSize.button}`}
        >
          <X className={currentSize.icon} />
        </Button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      <span className="px-2 py-1 rounded-sm text-xs font-medium bg-blue-100 text-blue-700 border border-blue-500">
        {currentValue}
      </span>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setIsEditing(true)}
        className={`${currentSize.button}`}
      >
        <Edit3 className={currentSize.icon} />
      </Button>
    </div>
  );
}
