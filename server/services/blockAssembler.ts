/**
 * BLOCK ASSEMBLER
 * 
 * Manages reusable, pre-tested code components.
 * Instead of generating everything from scratch, Forge assembles
 * proven blocks and only generates what's truly new.
 */

import { SolutionBlock } from "../../drizzle/schema";
import * as db from "../db";

// Types for block files
export interface BlockFile {
  path: string;
  content: string;
  language: string;
}

export interface BlockDependency {
  name: string;
  version: string;
  dev?: boolean;
}

export interface AssemblyResult {
  files: BlockFile[];
  dependencies: BlockDependency[];
  blocksUsed: number[];
  assemblyNotes: string[];
}

export interface BlockMatch {
  block: SolutionBlock;
  relevanceScore: number;
  matchReason: string;
}

export interface BlockSearchCriteria {
  category?: SolutionBlock["category"];
  stack?: SolutionBlock["stack"];
  tags?: string[];
  searchText?: string;
}

/**
 * The Block Assembler class
 * Finds, matches, and assembles reusable code blocks
 */
export class BlockAssembler {
  private userId: number;
  private blocks: SolutionBlock[] = [];

  constructor(userId: number) {
    this.userId = userId;
  }

  /**
   * Load all blocks for this user
   */
  async loadBlocks(): Promise<void> {
    this.blocks = await db.getBlocksByUser(this.userId);
  }

  /**
   * Get all blocks
   */
  getAllBlocks(): SolutionBlock[] {
    return this.blocks;
  }

  /**
   * Search blocks by criteria
   */
  searchBlocks(criteria: BlockSearchCriteria): SolutionBlock[] {
    let results = [...this.blocks];

    if (criteria.category) {
      results = results.filter(b => b.category === criteria.category);
    }

    if (criteria.stack) {
      results = results.filter(b => b.stack === criteria.stack || b.stack === "universal");
    }

    if (criteria.tags && criteria.tags.length > 0) {
      results = results.filter(b => {
        const blockTags = (b.tags as string[]) || [];
        return criteria.tags!.some(tag => blockTags.includes(tag));
      });
    }

    if (criteria.searchText) {
      const searchLower = criteria.searchText.toLowerCase();
      results = results.filter(b => 
        b.name.toLowerCase().includes(searchLower) ||
        (b.description?.toLowerCase().includes(searchLower))
      );
    }

    return results;
  }

  /**
   * SMART MATCHING
   * Analyzes a prompt and finds relevant blocks that could be used
   */
  findRelevantBlocks(prompt: string, stack: SolutionBlock["stack"]): BlockMatch[] {
    const matches: BlockMatch[] = [];
    const promptLower = prompt.toLowerCase();

    // Keywords that map to categories
    const categoryKeywords: Record<string, string[]> = {
      auth: ["auth", "login", "register", "sign in", "sign up", "password", "session", "jwt", "oauth"],
      crud: ["create", "read", "update", "delete", "crud", "database", "data", "save", "fetch", "list"],
      ui_layout: ["layout", "dashboard", "sidebar", "header", "footer", "navigation", "page"],
      ui_widget: ["button", "card", "modal", "dialog", "form", "input", "widget", "component"],
      service: ["service", "api", "integration", "connect", "fetch", "send"],
      model: ["model", "schema", "type", "interface", "entity", "class"],
      navigation: ["route", "navigation", "navigate", "page", "screen", "tab"],
      state: ["state", "provider", "store", "redux", "riverpod", "bloc"],
      storage: ["storage", "file", "upload", "download", "s3", "firebase storage"],
      media: ["image", "video", "audio", "camera", "gallery", "media", "photo"],
    };

    // Find matching blocks
    for (const block of this.blocks) {
      // Skip if wrong stack (unless universal)
      if (block.stack !== stack && block.stack !== "universal") {
        continue;
      }

      let relevanceScore = 0;
      const matchReasons: string[] = [];

      // Check category keywords
      const keywords = categoryKeywords[block.category] || [];
      for (const keyword of keywords) {
        if (promptLower.includes(keyword)) {
          relevanceScore += 20;
          matchReasons.push(`Prompt contains "${keyword}"`);
        }
      }

      // Check block name
      if (promptLower.includes(block.name.toLowerCase())) {
        relevanceScore += 30;
        matchReasons.push(`Block name matches`);
      }

      // Check block tags
      const blockTags = (block.tags as string[]) || [];
      for (const tag of blockTags) {
        if (promptLower.includes(tag.toLowerCase())) {
          relevanceScore += 15;
          matchReasons.push(`Tag "${tag}" matches`);
        }
      }

      // Check description
      if (block.description) {
        const descWords = block.description.toLowerCase().split(/\s+/);
        const promptWords = promptLower.split(/\s+/);
        const commonWords = descWords.filter(w => promptWords.includes(w) && w.length > 3);
        if (commonWords.length > 0) {
          relevanceScore += commonWords.length * 5;
          matchReasons.push(`Description overlap: ${commonWords.slice(0, 3).join(", ")}`);
        }
      }

      // Boost for proven blocks (high tested count)
      if (block.testedCount > 10) {
        relevanceScore += 10;
        matchReasons.push(`Proven block (used ${block.testedCount} times)`);
      }

      // Boost for locked blocks (user marked as stable)
      if (block.isLocked) {
        relevanceScore += 15;
        matchReasons.push(`Stable/locked block`);
      }

      // Add to matches if relevant
      if (relevanceScore > 0) {
        matches.push({
          block,
          relevanceScore,
          matchReason: matchReasons.join("; ")
        });
      }
    }

    // Sort by relevance
    matches.sort((a, b) => b.relevanceScore - a.relevanceScore);

    return matches;
  }

  /**
   * ASSEMBLE BLOCKS
   * Combines multiple blocks into a cohesive output
   */
  async assembleBlocks(blockIds: number[]): Promise<AssemblyResult> {
    const files: BlockFile[] = [];
    const allDependencies: BlockDependency[] = [];
    const assemblyNotes: string[] = [];
    const blocksUsed: number[] = [];

    for (const blockId of blockIds) {
      const block = this.blocks.find(b => b.id === blockId);
      if (!block) {
        assemblyNotes.push(`Warning: Block ${blockId} not found`);
        continue;
      }

      // Add files from block
      const blockFiles = (block.files as BlockFile[]) || [];
      for (const file of blockFiles) {
        // Check for conflicts
        const existingFile = files.find(f => f.path === file.path);
        if (existingFile) {
          assemblyNotes.push(`Conflict: ${file.path} already exists from another block. Using first version.`);
          continue;
        }
        files.push(file);
      }

      // Add dependencies
      const blockDeps = (block.dependencies as BlockDependency[]) || [];
      for (const dep of blockDeps) {
        const existingDep = allDependencies.find(d => d.name === dep.name);
        if (!existingDep) {
          allDependencies.push(dep);
        } else if (existingDep.version !== dep.version) {
          assemblyNotes.push(`Dependency version conflict: ${dep.name} (${existingDep.version} vs ${dep.version})`);
        }
      }

      // Mark block as used
      blocksUsed.push(blockId);
      await db.markBlockUsed(blockId);
    }

    return {
      files,
      dependencies: allDependencies,
      blocksUsed,
      assemblyNotes
    };
  }

  /**
   * CREATE BLOCK FROM FILES
   * Saves a set of files as a reusable block
   */
  async createBlock(
    name: string,
    description: string,
    category: SolutionBlock["category"],
    stack: SolutionBlock["stack"],
    files: BlockFile[],
    dependencies?: BlockDependency[],
    tags?: string[]
  ): Promise<number> {
    const blockId = await db.createBlock({
      userId: this.userId,
      name,
      description,
      category,
      stack,
      files: files as any,
      dependencies: dependencies as any,
      tags: tags as any,
      isLocked: false,
      testedCount: 0,
      successRate: 100
    });

    // Reload blocks
    await this.loadBlocks();

    return blockId;
  }

  /**
   * BUILD CONTEXT FOR PROMPT
   * Creates a summary of available blocks to inject into AI prompts
   */
  buildPromptContext(stack: SolutionBlock["stack"]): string {
    const relevantBlocks = this.blocks.filter(
      b => b.stack === stack || b.stack === "universal"
    );

    if (relevantBlocks.length === 0) {
      return "";
    }

    const lines: string[] = [
      "=== AVAILABLE SOLUTION BLOCKS ===",
      "Use these pre-tested blocks instead of generating from scratch:",
      ""
    ];

    // Group by category
    const byCategory: Record<string, SolutionBlock[]> = {};
    for (const block of relevantBlocks) {
      if (!byCategory[block.category]) {
        byCategory[block.category] = [];
      }
      byCategory[block.category].push(block);
    }

    for (const [category, blocks] of Object.entries(byCategory)) {
      lines.push(`${category.toUpperCase()}:`);
      for (const block of blocks) {
        const status = block.isLocked ? "🔒" : "";
        const proven = block.testedCount > 5 ? `✓ proven (${block.testedCount}x)` : "";
        lines.push(`  - ${block.name} ${status}${proven}`);
        if (block.description) {
          lines.push(`    ${block.description}`);
        }
        const blockFiles = (block.files as BlockFile[]) || [];
        lines.push(`    Files: ${blockFiles.map(f => f.path).join(", ")}`);
      }
      lines.push("");
    }

    lines.push("When a block matches your task, USE IT instead of regenerating.");
    lines.push("=== END SOLUTION BLOCKS ===");
    lines.push("");

    return lines.join("\n");
  }

  /**
   * EXTRACT BLOCK FROM GENERATION
   * After a successful generation, extract reusable parts as blocks
   */
  async extractPotentialBlocks(
    files: BlockFile[],
    stack: SolutionBlock["stack"]
  ): Promise<{ name: string; category: SolutionBlock["category"]; files: BlockFile[] }[]> {
    const potentialBlocks: { name: string; category: SolutionBlock["category"]; files: BlockFile[] }[] = [];

    // Group files by common patterns
    const authFiles = files.filter(f => 
      f.path.includes("auth") || f.path.includes("login") || f.path.includes("session")
    );
    if (authFiles.length > 0) {
      potentialBlocks.push({
        name: "Extracted Auth Flow",
        category: "auth",
        files: authFiles
      });
    }

    const serviceFiles = files.filter(f => 
      f.path.includes("service") || f.path.includes("api")
    );
    if (serviceFiles.length > 0) {
      potentialBlocks.push({
        name: "Extracted Services",
        category: "service",
        files: serviceFiles
      });
    }

    const modelFiles = files.filter(f => 
      f.path.includes("model") || f.path.includes("schema") || f.path.includes("type")
    );
    if (modelFiles.length > 0) {
      potentialBlocks.push({
        name: "Extracted Models",
        category: "model",
        files: modelFiles
      });
    }

    const widgetFiles = files.filter(f => 
      f.path.includes("widget") || f.path.includes("component")
    );
    if (widgetFiles.length > 0) {
      potentialBlocks.push({
        name: "Extracted Widgets",
        category: "ui_widget",
        files: widgetFiles
      });
    }

    return potentialBlocks;
  }
}

/**
 * Factory function to create and initialize a block assembler
 */
export async function createBlockAssembler(userId: number): Promise<BlockAssembler> {
  const assembler = new BlockAssembler(userId);
  await assembler.loadBlocks();
  return assembler;
}

/**
 * Pre-built block templates for common patterns
 */
export const BLOCK_TEMPLATES = {
  flutter: {
    auth_firebase: {
      name: "Firebase Auth (Flutter)",
      description: "Complete Firebase authentication with login, register, forgot password",
      category: "auth" as const,
      tags: ["firebase", "auth", "login", "register"],
      files: [
        {
          path: "lib/services/auth_service.dart",
          language: "dart",
          content: `import 'package:firebase_auth/firebase_auth.dart';

class AuthService {
  final FirebaseAuth _auth = FirebaseAuth.instance;

  Stream<User?> get authStateChanges => _auth.authStateChanges();

  User? get currentUser => _auth.currentUser;

  Future<UserCredential> signInWithEmail(String email, String password) async {
    return await _auth.signInWithEmailAndPassword(email: email, password: password);
  }

  Future<UserCredential> registerWithEmail(String email, String password) async {
    return await _auth.createUserWithEmailAndPassword(email: email, password: password);
  }

  Future<void> signOut() async {
    await _auth.signOut();
  }

  Future<void> resetPassword(String email) async {
    await _auth.sendPasswordResetEmail(email: email);
  }
}`
        }
      ],
      dependencies: [
        { name: "firebase_auth", version: "^4.0.0" },
        { name: "firebase_core", version: "^2.0.0" }
      ]
    }
  },
  react: {
    auth_context: {
      name: "Auth Context (React)",
      description: "React context for authentication state management",
      category: "auth" as const,
      tags: ["auth", "context", "react", "hooks"],
      files: [
        {
          path: "src/contexts/AuthContext.tsx",
          language: "typescript",
          content: `import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface User {
  id: string;
  email: string;
  name: string;
}

interface AuthContextType {
  user: User | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check for existing session
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      // Implement your auth check logic
      setLoading(false);
    } catch (error) {
      setLoading(false);
    }
  };

  const login = async (email: string, password: string) => {
    // Implement login logic
  };

  const logout = async () => {
    setUser(null);
  };

  const register = async (email: string, password: string, name: string) => {
    // Implement register logic
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, logout, register }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}`
        }
      ],
      dependencies: []
    }
  }
};
