# Research: Existing Tools for App DNA (80% Repetitive Structure)

## Summary

Based on research, here are the existing tools we can integrate with Zidni Forge for the 80% repetitive structure:

---

## 1. **Hygen** (Best Fit for Integration)

**What it is:** A scalable code generator that lives in your project.

**Why it's perfect for Zidni Forge:**
- Templates are **project-local** (stored in `_templates/` folder)
- Folder structure = command structure (intuitive)
- Supports **prompts and flows** for taking arguments
- Can **inject into existing files** (not just create new ones)
- **EJS templating** with frontmatter metadata
- MIT licensed, 6k stars, actively maintained
- Can be used **programmatically** (not just CLI)

**How to integrate:**
```javascript
// Hygen can be imported as a library
const { runner } = require('hygen');

// Run a generator programmatically
await runner(['component', 'new', 'MyComponent'], {
  templates: '_templates',
  cwd: process.cwd(),
  logger: console,
  createPrompter: () => require('enquirer'),
  exec: (action, body) => {
    // Custom execution logic
  },
});
```

**Integration Plan:**
1. Store user's templates in database as "blocks"
2. When generating, export blocks to `_templates/` folder
3. Use Hygen programmatically to generate code
4. Validate output with Constitutional Gatekeeper

---

## 2. **Cookiecutter** (Python-based)

**What it is:** Creates projects from project templates.

**Pros:**
- Very mature (10+ years)
- Huge template ecosystem
- Supports Jinja2 templating

**Cons:**
- Python-based (our stack is Node.js)
- Better for full project scaffolding, not incremental generation
- Less suitable for "inject into existing" scenarios

**Verdict:** Could use via subprocess, but Hygen is better fit.

---

## 3. **Yeoman** (Node.js)

**What it is:** Scaffolding tool for web apps.

**Pros:**
- Node.js native
- Large generator ecosystem
- Supports prompts and composition

**Cons:**
- Heavier weight than Hygen
- Generators are npm packages (not project-local)
- More complex to create custom generators

**Verdict:** Overkill for our use case.

---

## 4. **Aider's Repository Map** (AI-specific)

**What it is:** Uses AST (Abstract Syntax Trees) to understand codebases.

**Key insight:** Aider builds a "repo map" that helps AI understand:
- Class/function signatures
- File relationships
- Code structure

**How to integrate:**
- We could build a similar "project understanding" layer
- Store this map as part of App DNA
- Feed it to the Council and Generator for context

---

## 5. **Continue.dev Custom Prompts**

**What it is:** VS Code extension with custom prompt templates.

**Key insight:** They store prompts as markdown files with metadata.

**How to integrate:**
- Similar concept to our "blocks"
- Could import Continue.dev prompt format

---

## Recommended Integration Strategy

### Phase 1: Integrate Hygen (Immediate)
```
npm install hygen
```
- Use Hygen as the template engine
- Store templates in database, export to `_templates/` on demand
- Wrap Hygen runner with our Constitutional Gatekeeper

### Phase 2: Build App DNA on top
- Learn user preferences from:
  - Past generations (what they kept vs. modified)
  - Explicit preferences (auth method, state management, etc.)
  - Code style (formatting, naming conventions)
- Store as structured data in database
- Inject into Hygen templates as variables

### Phase 3: Repository Understanding
- Build lightweight AST analysis (like Aider)
- Understand existing project structure
- Prevent conflicts with existing code

---

## Template Sources We Can Connect To

1. **GitHub Template Repos** - `hygen init repo <repo>` can pull from any GitHub repo
2. **Awesome Lists** - Curated starter templates
3. **Framework CLIs** - create-react-app, flutter create, etc.
4. **Our Block Library** - User's own tested patterns

---

## Conclusion

**Hygen is the best existing tool to integrate** because:
1. It's designed for project-local templates (matches our Block Assembler concept)
2. It can be used programmatically (not just CLI)
3. It supports injection into existing files
4. It's lightweight and fast
5. MIT licensed

We should:
1. Install Hygen as a dependency
2. Create a HygenService that wraps the runner
3. Convert our Block templates to Hygen format
4. Add App DNA as template variables
5. Validate all output through Constitutional Gatekeeper
