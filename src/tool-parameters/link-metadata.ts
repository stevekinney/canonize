import { z } from 'zod';

/** Metadata for a link extracted from content */
export interface LinkMetadata {
  /** The text or title of the linked page, if available. */
  title: string | null;
  /** The URL of the link. May be absolute, relative, or a fragment depending on extraction context. */
  url: string;
  /** Where the link was extracted from. */
  source?: 'html' | 'markdown' | 'element' | 'link' | undefined;
  rel?: string | null | undefined;
  target?: string | null | undefined;
  referrerPolicy?: string | null | undefined;
  /** Raw link text prior to normalization. */
  text?: string | null | undefined;
}

export const linkMetadataSchema: z.ZodType<LinkMetadata> = z.object({
  title: z
    .string()
    .nullable()
    .describe('The text or title of the linked page, if available.'),
  url: z
    .string()
    .min(1)
    .describe(
      'The URL of the link. May be absolute, relative, or a fragment depending on extraction context.',
    ),
  source: z
    .enum(['html', 'markdown', 'element', 'link'])
    .optional()
    .describe('Where the link was extracted from.'),
  rel: z.string().nullable().optional(),
  target: z.string().nullable().optional(),
  referrerPolicy: z.string().nullable().optional(),
  text: z
    .string()
    .nullable()
    .optional()
    .describe('Raw link text prior to normalization.'),
});
