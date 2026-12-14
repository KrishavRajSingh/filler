// unpdf ships only "exports" types, which this tsconfig's node resolution can't see.
declare module "unpdf" {
  export function getDocumentProxy(data: Uint8Array): Promise<unknown>
  export function extractText(
    pdf: unknown,
    options: { mergePages: true }
  ): Promise<{ totalPages: number; text: string }>
}
