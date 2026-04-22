declare module 'json-schema-generator' {
  interface JsonSchema {
    type: string;
    properties?: Record<string, JsonSchemaProperty>;
    required?: string[];
    [key: string]: any;
  }

  interface JsonSchemaProperty {
    type: string;
    description?: string;
    enum?: string[];
    [key: string]: any;
  }

  export function generateSchema(data: any): JsonSchema;
}

declare module 'json-schema-generator-js' {
  export class JsonSchemaGenerator {
    generate(data: any): {
      type: string;
      properties?: Record<string, any>;
      required?: string[];
      items?: any;
      [key: string]: any;
    };
  }
} 