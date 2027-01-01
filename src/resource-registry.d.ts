import {Service} from '@e22m4u/js-service';

export declare class ResourceRegistry extends Service {
  hasModelResource(modelName: string): boolean;
  addModelResource(resourceDef: object): this;
  addCustomResource(resourceDef: object): this;
  getModelResource(modelName: string): object | undefined;
  getModelResources(): object[];
  getCustomResources(): object[];
}
