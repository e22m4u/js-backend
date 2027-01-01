import {Service} from '@e22m4u/js-service';

export declare function normalizePropertyList(
  modelName: string,
  optionName: string,
  value: unknown,
): string[];

export declare class ModelMetaRegistry extends Service {
  set(modelName: string, meta?: {hidden?: string[]; readOnly?: string[]}): this;
  get(modelName: string): {hidden: string[]; readOnly: string[]};
  has(modelName: string): boolean;
}
