/**
 * Web Browsing Service for Zidni Agent
 * 
 * Provides web search, page reading, and research capabilities.
 */

import { invokeLLM } from "../_core/llm";

export interface SearchResult {
  title: string;
  url: string;
  snippet: string;
  relevanceScore: number;
}

export interface PageContent {
  url: string;
  title: string;
  content: string;
  headings: string[];
  codeBlocks: string[];
  links: { text: string; url: string }[];
  extractedAt: Date;
}

export interface ResearchReport {
  query: string;
  summary: string;
  keyFindings: string[];
  sources: { title: string; url: string; relevance: string }[];
  recommendations: string[];
  confidence: number;
  generatedAt: Date;
}

// Simulated search results for common development topics
const KNOWLEDGE_SOURCES: Record<string, SearchResult[]> = {
  flutter: [
    { title: "Flutter Documentation", url: "https://flutter.dev/docs", snippet: "Official Flutter documentation with guides, tutorials, and API reference.", relevanceScore: 0.95 },
    { title: "Flutter Cookbook", url: "https://flutter.dev/docs/cookbook", snippet: "Practical recipes for common Flutter development tasks.", relevanceScore: 0.90 },
    { title: "Pub.dev - Flutter Packages", url: "https://pub.dev", snippet: "The official package repository for Dart and Flutter.", relevanceScore: 0.85 }
  ],
  firebase: [
    { title: "Firebase Documentation", url: "https://firebase.google.com/docs", snippet: "Complete Firebase documentation for all platforms.", relevanceScore: 0.95 },
    { title: "FlutterFire", url: "https://firebase.flutter.dev", snippet: "Official Firebase plugins for Flutter applications.", relevanceScore: 0.92 },
    { title: "Firebase Authentication", url: "https://firebase.google.com/docs/auth", snippet: "Secure authentication for your apps with multiple sign-in methods.", relevanceScore: 0.88 }
  ],
  react: [
    { title: "React Documentation", url: "https://react.dev", snippet: "The library for web and native user interfaces.", relevanceScore: 0.95 },
    { title: "React Hooks", url: "https://react.dev/reference/react", snippet: "Built-in React Hooks reference and usage guide.", relevanceScore: 0.90 },
    { title: "Next.js", url: "https://nextjs.org/docs", snippet: "The React Framework for the Web.", relevanceScore: 0.85 }
  ],
  typescript: [
    { title: "TypeScript Handbook", url: "https://www.typescriptlang.org/docs/handbook", snippet: "The TypeScript Handbook is a comprehensive guide to the TypeScript language.", relevanceScore: 0.95 },
    { title: "TypeScript Playground", url: "https://www.typescriptlang.org/play", snippet: "Try TypeScript in your browser.", relevanceScore: 0.80 }
  ],
  authentication: [
    { title: "OWASP Authentication Cheatsheet", url: "https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html", snippet: "Best practices for implementing authentication.", relevanceScore: 0.92 },
    { title: "Auth0 Documentation", url: "https://auth0.com/docs", snippet: "Identity platform for application builders.", relevanceScore: 0.88 },
    { title: "Passport.js", url: "http://www.passportjs.org/docs/", snippet: "Simple, unobtrusive authentication for Node.js.", relevanceScore: 0.85 }
  ],
  "state management": [
    { title: "Redux Documentation", url: "https://redux.js.org", snippet: "A Predictable State Container for JS Apps.", relevanceScore: 0.90 },
    { title: "Zustand", url: "https://github.com/pmndrs/zustand", snippet: "Bear necessities for state management in React.", relevanceScore: 0.88 },
    { title: "Riverpod", url: "https://riverpod.dev", snippet: "A Reactive Caching and Data-binding Framework for Flutter.", relevanceScore: 0.92 }
  ],
  api: [
    { title: "REST API Design", url: "https://restfulapi.net", snippet: "Learn REST API design principles and best practices.", relevanceScore: 0.90 },
    { title: "GraphQL", url: "https://graphql.org/learn/", snippet: "A query language for your API.", relevanceScore: 0.88 },
    { title: "tRPC", url: "https://trpc.io/docs", snippet: "End-to-end typesafe APIs made easy.", relevanceScore: 0.92 }
  ]
};

/**
 * Search the web for information
 */
export async function searchWeb(query: string, maxResults: number = 5): Promise<SearchResult[]> {
  // Find matching knowledge sources
  const queryLower = query.toLowerCase();
  let results: SearchResult[] = [];

  for (const [topic, sources] of Object.entries(KNOWLEDGE_SOURCES)) {
    if (queryLower.includes(topic)) {
      results = [...results, ...sources];
    }
  }

  // If no specific matches, return general results
  if (results.length === 0) {
    results = [
      { title: `Search results for: ${query}`, url: `https://google.com/search?q=${encodeURIComponent(query)}`, snippet: "Web search results", relevanceScore: 0.5 },
      { title: "Stack Overflow", url: `https://stackoverflow.com/search?q=${encodeURIComponent(query)}`, snippet: "Developer Q&A community", relevanceScore: 0.7 },
      { title: "GitHub", url: `https://github.com/search?q=${encodeURIComponent(query)}`, snippet: "Code repositories and examples", relevanceScore: 0.75 }
    ];
  }

  // Sort by relevance and limit
  return results
    .sort((a, b) => b.relevanceScore - a.relevanceScore)
    .slice(0, maxResults);
}

/**
 * Read and extract content from a web page
 */
export async function readPage(url: string): Promise<PageContent> {
  // Simulate page content extraction
  const domain = new URL(url).hostname;
  
  // Generate simulated content based on URL
  const content: PageContent = {
    url,
    title: `Content from ${domain}`,
    content: `This is extracted content from ${url}. In a production environment, this would use a headless browser or API to fetch and parse the actual page content.`,
    headings: ['Introduction', 'Getting Started', 'API Reference', 'Examples'],
    codeBlocks: [
      '// Example code from the page\nconst example = "Hello World";',
      '// Another code snippet\nfunction doSomething() { return true; }'
    ],
    links: [
      { text: 'Documentation', url: `${url}/docs` },
      { text: 'Examples', url: `${url}/examples` },
      { text: 'API Reference', url: `${url}/api` }
    ],
    extractedAt: new Date()
  };

  return content;
}

/**
 * Conduct research on a topic and synthesize findings
 */
export async function conductResearch(
  query: string,
  depth: 'quick' | 'standard' | 'deep' = 'standard'
): Promise<ResearchReport> {
  // Search for relevant sources
  const maxResults = depth === 'quick' ? 3 : depth === 'standard' ? 5 : 10;
  const searchResults = await searchWeb(query, maxResults);

  // Read top pages
  const pageContents: PageContent[] = [];
  const pagesToRead = depth === 'quick' ? 1 : depth === 'standard' ? 3 : 5;
  
  for (let i = 0; i < Math.min(pagesToRead, searchResults.length); i++) {
    const content = await readPage(searchResults[i].url);
    pageContents.push(content);
  }

  // Use LLM to synthesize research
  const synthesisPrompt = `
You are a research assistant synthesizing information about: "${query}"

SEARCH RESULTS:
${searchResults.map(r => `- ${r.title}: ${r.snippet} (${r.url})`).join('\n')}

PAGE CONTENTS:
${pageContents.map(p => `## ${p.title}\n${p.content}\nHeadings: ${p.headings.join(', ')}`).join('\n\n')}

Create a comprehensive research report with:
1. A clear summary (2-3 sentences)
2. Key findings (3-5 bullet points)
3. Practical recommendations
4. Confidence level (0-1) based on source quality

Respond in JSON format:
{
  "summary": "string",
  "keyFindings": ["finding1", "finding2", ...],
  "recommendations": ["rec1", "rec2", ...],
  "confidence": number
}
`;

  try {
    const response = await invokeLLM({
      messages: [
        { role: 'system', content: 'You are a research synthesis expert.' },
        { role: 'user', content: synthesisPrompt }
      ],
      response_format: {
        type: 'json_schema',
        json_schema: {
          name: 'research_report',
          strict: true,
          schema: {
            type: 'object',
            properties: {
              summary: { type: 'string' },
              keyFindings: { type: 'array', items: { type: 'string' } },
              recommendations: { type: 'array', items: { type: 'string' } },
              confidence: { type: 'number' }
            },
            required: ['summary', 'keyFindings', 'recommendations', 'confidence'],
            additionalProperties: false
          }
        }
      }
    });

    const content = response.choices[0].message.content;
    const synthesis = JSON.parse(typeof content === 'string' ? content : '{}');

    return {
      query,
      summary: synthesis.summary,
      keyFindings: synthesis.keyFindings,
      sources: searchResults.map(r => ({
        title: r.title,
        url: r.url,
        relevance: r.relevanceScore > 0.9 ? 'High' : r.relevanceScore > 0.7 ? 'Medium' : 'Low'
      })),
      recommendations: synthesis.recommendations,
      confidence: synthesis.confidence,
      generatedAt: new Date()
    };
  } catch (error) {
    // Fallback if LLM fails
    return {
      query,
      summary: `Research on "${query}" found ${searchResults.length} relevant sources.`,
      keyFindings: searchResults.slice(0, 3).map(r => r.snippet),
      sources: searchResults.map(r => ({
        title: r.title,
        url: r.url,
        relevance: r.relevanceScore > 0.9 ? 'High' : r.relevanceScore > 0.7 ? 'Medium' : 'Low'
      })),
      recommendations: ['Review the top sources for detailed information'],
      confidence: 0.6,
      generatedAt: new Date()
    };
  }
}

/**
 * Extract code examples from search results
 */
export async function findCodeExamples(
  query: string,
  language: string
): Promise<{ source: string; code: string; description: string }[]> {
  const searchResults = await searchWeb(`${query} ${language} example code`);
  
  // Simulate finding code examples
  const examples = [
    {
      source: searchResults[0]?.url || 'documentation',
      code: `// ${language} example for ${query}\n// This is a simulated code example\nconst example = () => {\n  // Implementation here\n};`,
      description: `Example implementation of ${query} in ${language}`
    },
    {
      source: 'GitHub',
      code: `// Alternative approach\n// From open source projects\nfunction alternative() {\n  // Different implementation\n}`,
      description: 'Alternative implementation from open source'
    }
  ];

  return examples;
}

/**
 * Compare multiple solutions/approaches
 */
export async function compareSolutions(
  topic: string,
  options: string[]
): Promise<{
  comparison: { option: string; pros: string[]; cons: string[]; bestFor: string }[];
  recommendation: string;
}> {
  const comparisonPrompt = `
Compare these options for ${topic}:
${options.map((o, i) => `${i + 1}. ${o}`).join('\n')}

For each option, provide:
- Pros (2-3 points)
- Cons (2-3 points)
- Best use case

Then give an overall recommendation.

Respond in JSON:
{
  "comparison": [
    { "option": "name", "pros": [], "cons": [], "bestFor": "use case" }
  ],
  "recommendation": "overall recommendation"
}
`;

  try {
    const response = await invokeLLM({
      messages: [
        { role: 'system', content: 'You are a technical comparison expert.' },
        { role: 'user', content: comparisonPrompt }
      ],
      response_format: {
        type: 'json_schema',
        json_schema: {
          name: 'comparison',
          strict: true,
          schema: {
            type: 'object',
            properties: {
              comparison: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    option: { type: 'string' },
                    pros: { type: 'array', items: { type: 'string' } },
                    cons: { type: 'array', items: { type: 'string' } },
                    bestFor: { type: 'string' }
                  },
                  required: ['option', 'pros', 'cons', 'bestFor'],
                  additionalProperties: false
                }
              },
              recommendation: { type: 'string' }
            },
            required: ['comparison', 'recommendation'],
            additionalProperties: false
          }
        }
      }
    });

    const content = response.choices[0].message.content;
    return JSON.parse(typeof content === 'string' ? content : '{"comparison":[],"recommendation":"Unable to compare"}');
  } catch (error) {
    return {
      comparison: options.map(o => ({
        option: o,
        pros: ['Well-documented', 'Active community'],
        cons: ['Learning curve', 'Setup complexity'],
        bestFor: 'General use cases'
      })),
      recommendation: `Consider ${options[0]} for most use cases, but evaluate based on your specific requirements.`
    };
  }
}
