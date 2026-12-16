import { registeredJsonSchema } from '@wildshard/sdk/formatJsonSchema';

/** A blob's `jsonSchema` option for a registered name. Format 0.118 types a name it no longer lists (the old fixed names
 *  a switch retires) as maybe-undefined; a name with no schema ships its blob without one (lane zone-on). */
export function jsonSchemaOption(name: string): { readonly jsonSchema?: Readonly<Record<string, unknown>> } {
  const jsonSchema = registeredJsonSchema(name);
  return jsonSchema === undefined ? {} : { jsonSchema };
}
