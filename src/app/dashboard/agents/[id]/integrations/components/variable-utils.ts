// Variable parsing and validation utilities

/**
 * Extract variables from a string value using curly brace syntax
 * @param value - The string value to parse
 * @returns Array of variable names found in the string
 */
export const extractVariables = (value: string): string[] => {
  if (!value || typeof value !== 'string') return [];
  
  const variableRegex = /\{([a-zA-Z0-9_]+)\}/g;
  const matches = value.match(variableRegex);
  return matches ? matches.map(match => match.slice(1, -1)) : [];
};

/**
 * Check if a value contains variables
 * @param value - The string value to check
 * @returns True if the value contains variables
 */
export const hasVariables = (value: string): boolean => {
  if (!value || typeof value !== 'string') return false;
  return /\{[a-zA-Z0-9_]+\}/.test(value);
};

/**
 * Validate variable syntax
 * @param value - The string value to validate
 * @returns True if all variables in the value have valid syntax
 */
export const validateVariableSyntax = (value: string): boolean => {
  if (!value || typeof value !== 'string') return true;
  
  const variableRegex = /^[a-zA-Z0-9_]+$/;
  const variables = extractVariables(value);
  return variables.every(variable => variableRegex.test(variable));
};

/**
 * Get validation error message for variable syntax
 * @param value - The string value to validate
 * @returns Error message if validation fails, null if valid
 */
export const getVariableValidationError = (value: string): string | null => {
  if (!value || typeof value !== 'string') return null;
  
  const variables = extractVariables(value);
  const invalidVariables = variables.filter(variable => !/^[a-zA-Z0-9_]+$/.test(variable));
  
  if (invalidVariables.length > 0) {
    return `Invalid variable names: ${invalidVariables.join(', ')}. Variable names can only contain letters, numbers, and underscores.`;
  }
  
  return null;
};

/**
 * Extract all variables from an array of key-value pairs
 * @param pairs - Array of key-value pairs
 * @returns Array of unique variable names with their source information
 */
export const extractVariablesFromPairs = (pairs: Array<{ key: string; value: string }>) => {
  const variables: Array<{
    name: string;
    source: string;
    fullValue: string;
  }> = [];
  
  pairs.forEach(pair => {
    if (hasVariables(pair.value)) {
      const vars = extractVariables(pair.value);
      vars.forEach(variableName => {
        // Check if this variable is already added
        const existingIndex = variables.findIndex(v => v.name === variableName);
        if (existingIndex === -1) {
          variables.push({
            name: variableName,
            source: pair.key,
            fullValue: pair.value
          });
        }
      });
    }
  });
  
  return variables;
}; 