declare module 'generate-schema' {
  interface JsonSchema {
    $schema: string;
    title: string;
    type: string;
    properties?: Record<string, any>;
    required?: string[];
    items?: any;
    [key: string]: any;
  }

  interface GenerateSchema {
    json(title: string, data: any): JsonSchema;
    mysql(tableName: string, data: any): any;
    mongoose(data: any): any;
    bigquery(data: any): any;
    clickhouse(tableName: string, data: any, dateField: string): any;
  }

  const GenerateSchema: GenerateSchema;
  export default GenerateSchema;
} 