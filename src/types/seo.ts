export type HeadingLevel = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';

export interface HeadingItem {
  level: HeadingLevel;
  text: string;
}

export interface LinkItem {
  href: string;
  text: string;
  type: 'internal' | 'external';
  nofollow: boolean;
  target: string;
}

export interface ImageItem {
  src: string;
  alt: string;
  hasAlt: boolean;
  hasDimensions: boolean;
  loading: string;
}

export interface KeywordItem {
  word: string;
  count: number;
  density: number;
}

export interface SchemaSummary {
  type: string;
  name: string;
}

export interface SeoData {
  url: string;
  finalUrl: string;
  httpStatus: number;
  responseTimeMs: number;
  htmlSizeBytes: number;
  redirectCount: number;
  isHttps: boolean;
  title: string;
  description: string;
  canonical: string;
  robotsTag: string;
  xRobotsTag: string;
  isIndexable: boolean;
  headings: HeadingItem[];
  headingCounts: Record<HeadingLevel, number>;
  links: {
    total: number;
    internal: number;
    external: number;
    nofollow: number;
    emptyAnchor: number;
    items: LinkItem[];
  };
  images: {
    total: number;
    missingAlt: number;
    emptyAlt: number;
    missingDimensions: number;
    lazyLoaded: number;
    items: ImageItem[];
  };
  content: {
    wordCount: number;
    readingTimeMin: number;
    textHtmlRatio: number;
    topKeywords: KeywordItem[];
  };
  schema: Record<string, unknown>[];
  schemaTypes: string[];
  schemaSummaries: SchemaSummary[];
  schemaCount: number;
  schemaErrors: number;
  social: {
    og: Record<string, string>;
    twitter: Record<string, string>;
  };
  advanced: {
    lang: string;
    charset: string;
    viewport: string;
    favicon: string;
    themeColor: string;
    hreflangCount: number;
    hasRobotsTxt: boolean | null;
    hasSitemapXml: boolean | null;
  };
  isSPA: boolean;
  analyzedAt: number;
}

export interface SeoReport extends SeoData {
  id: string;
  userId: string;
  score: number;
  createdAt: number;
}

export type AuditTab =
  | 'Overview'
  | 'Action Plan'
  | 'Headings'
  | 'Links'
  | 'Images'
  | 'Schema'
  | 'Social'
  | 'Technical';

export type IssueSeverity = 'critical' | 'warning' | 'passed';

export interface ActionItem {
  id: string;
  category: 'On-Page' | 'Structure' | 'Technical' | 'Media' | 'Social & Schema';
  severity: IssueSeverity;
  title: string;
  summary: string;
  howToFix: string;
  impactPoints: number;
  codeSnippet?: string;
}

export interface CategoryScore {
  id: 'On-Page' | 'Structure' | 'Technical' | 'Media' | 'Social & Schema';
  score: number;
  maxScore: number;
  percentage: number;
}

export interface ScoreBreakdown {
  total: number;
  grade: 'A' | 'B' | 'C' | 'D' | 'F';
  label: string;
  categories: CategoryScore[];
  actions: ActionItem[];
  criticalCount: number;
  warningCount: number;
  passedCount: number;
}
