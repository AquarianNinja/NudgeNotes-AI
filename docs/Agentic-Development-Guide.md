<div align="center">

<h1>Agentic App Development</h1>

<h2>GitHub Repository Atlas</h2>

<p><strong>The Ultimate AI-Powered Software Engineering Playbook</strong></p>

<p>
From product vision and premium Apple-inspired Liquid Glass UI<br>
to full-stack engineering, automated testing and cybersecurity.
</p>

<p>
<img src="https://img.shields.io/badge/Repositories-41-2563EB?style=for-the-badge&logo=github&logoColor=white" alt="41 repositories">
<img src="https://img.shields.io/badge/Development_Phases-10-0D9488?style=for-the-badge" alt="10 development phases">
<img src="https://img.shields.io/badge/Research_Chapters-16-7C3AED?style=for-the-badge" alt="16 chapters">
</p>

<p>
<img src="https://img.shields.io/badge/Claude_Code-Compatible-D97757?style=flat-square&logo=anthropic&logoColor=white" alt="Claude Code guide">
<img src="https://img.shields.io/badge/Google_Antigravity-Compatible-4285F4?style=flat-square&logo=google&logoColor=white" alt="Antigravity guide">
<img src="https://img.shields.io/badge/Apple-Liquid_Glass-555555?style=flat-square&logo=apple&logoColor=white" alt="Apple Liquid Glass">
<img src="https://img.shields.io/badge/MCP-Integrations-14B8A6?style=flat-square" alt="MCP integrations">
<img src="https://img.shields.io/badge/Security-Defense_in_Depth-DC2626?style=flat-square" alt="Defensive cybersecurity">
</p>

<p>
<a href="#table-of-contents">Explore Guide</a> ·
<a href="#10-installation-for-claude-code">Claude Code</a> ·
<a href="#11-installation-for-google-antigravity">Antigravity</a> ·
<a href="#14-recommended-installation-stack">Recommended Stack</a> ·
<a href="#08-cybersecurity-and-code-quality">Security</a>
</p>

<sub>Research snapshot: December 4, 2026 · Integration reference and implementation guide</sub>

</div>

---

## Overview

This guide consolidates 41 GitHub repositories into a comprehensive ecosystem for multi-step, multi-phase agentic software development.

The objective is to transform Claude Code or Google Antigravity into a coordinated, multidisciplinary AI-powered software engineering environment capable of managing the complete software development lifecycle.

```mermaid
flowchart LR
    A["Product Vision"] --> B["Plan"]
    B --> C["Design"]
    C --> D["Develop"]
    D --> E["Test"]
    E --> F["Secure"]
    F --> G["Release"]

    classDef vision fill:#312E81,stroke:#818CF8,color:#FFFFFF
    classDef design fill:#581C87,stroke:#C084FC,color:#FFFFFF
    classDef develop fill:#164E63,stroke:#22D3EE,color:#FFFFFF
    classDef test fill:#134E4A,stroke:#2DD4BF,color:#FFFFFF
    classDef security fill:#7F1D1D,stroke:#F87171,color:#FFFFFF
    classDef release fill:#14532D,stroke:#4ADE80,color:#FFFFFF

    class A,B vision
    class C design
    class D develop
    class E test
    class F security
    class G release
```

| Research scope | Coverage |
| :--- | :--- |
| GitHub repositories | 41 |
| Agentic development phases | 10 |
| Research chapters | 16 |
| Target IDEs | Claude Code and Google Antigravity |
| Design philosophy | Premium, mobile-first, Apple-inspired UI |
| Backend ecosystems | Firebase, Supabase, Neon and PostgreSQL |
| Quality assurance | Functional, regression, accessibility and performance testing |
| Cybersecurity | SAST, dependency scanning, secret detection and secure development |

> [!IMPORTANT]
> This guide preserves the original December 4, 2026 research snapshot. Repository availability, compatibility, licenses, popularity and installation commands may change. The integrations have not been independently runtime-tested in the reader's IDE. Review the official documentation before installation.

---

## Table of contents

| Chapter | Research area | Coverage |
| :---: | :--- | :--- |
| 01 | [Executive Assessment](#01-executive-assessment) | Engineering strategy and integration types |
| 02 | [Orchestration and Specification](#02-orchestration-and-specification) | Planning, agents and requirements |
| 03 | [Knowledge and Repository Management](#03-knowledge-and-repository-management) | Documentation and GitHub integration |
| 04 | [Premium UI UX and Liquid Glass](#04-premium-ui-ux-and-liquid-glass) | Apple-inspired design and implementation |
| 05 | [Liquid Glass Design Lab](#05-liquid-glass-design-lab) | Experimental libraries and design standards |
| 06 | [Backend Database and API Integration](#06-backend-database-and-api-integration) | Authentication, database and APIs |
| 07 | [Automated Testing and Defect Diagnosis](#07-automated-testing-and-defect-diagnosis) | QA, debugging and regression testing |
| 08 | [Cybersecurity and Code Quality](#08-cybersecurity-and-code-quality) | Security scans and remediation |
| 09 | [Additional Plugins and Deprecated Tools](#09-additional-plugins-and-deprecated-tools) | Optional tools and obsolete integrations |
| 10 | [Installation for Claude Code](#10-installation-for-claude-code) | Plugins and MCP commands |
| 11 | [Installation for Google Antigravity](#11-installation-for-google-antigravity) | Plugin and MCP configuration |
| 12 | [Software Installation and Permissions](#12-software-installation-and-permissions) | Administrative access and safeguards |
| 13 | [Multi-Phase Agentic Delivery Workflow](#13-multi-phase-agentic-delivery-workflow) | Complete software development lifecycle |
| 14 | [Recommended Installation Stack](#14-recommended-installation-stack) | Minimal and comprehensive configurations |
| 15 | [Popularity and Maturity Snapshot](#15-popularity-and-maturity-snapshot) | GitHub adoption and licensing |
| 16 | [Resource Directory and Validation](#16-resource-directory-and-validation) | Official resources and verification checklist |

---

## 01 Executive Assessment

<img src="https://img.shields.io/badge/CHAPTER_01-Engineering_Strategy-4338CA?style=for-the-badge" alt="Engineering Strategy">

### Recommended engineering architecture

Rather than installing every available repository, build a layered development ecosystem in which each integration performs a specialized responsibility.

```mermaid
flowchart TD
    U["Product Owner"]
    O["Agentic Engineering Orchestrator"]

    U --> O

    O --> P["Planning and Requirements"]
    O --> K["Technical Knowledge"]
    O --> D["UI UX Design"]
    O --> B["Backend Engineering"]
    O --> T["Quality Assurance"]
    O --> S["Cybersecurity"]

    P --> R["Reviewed Application"]
    K --> R
    D --> R
    B --> R
    T --> R
    S --> R

    R --> V{"Verification Passed?"}
    V -->|Yes| X["Approved Release"]
    V -->|No| O

    classDef root fill:#312E81,stroke:#818CF8,color:#FFFFFF
    classDef specialist fill:#164E63,stroke:#67E8F9,color:#FFFFFF
    classDef review fill:#78350F,stroke:#FBBF24,color:#FFFFFF
    classDef release fill:#14532D,stroke:#4ADE80,color:#FFFFFF

    class U,O root
    class P,K,D,B,T,S specialist
    class R,V review
    class X release
```

### Integration terminology

| Integration type | Description | Examples |
| :--- | :--- | :--- |
| Native Plugin | IDE-specific package containing agents, skills, hooks or tools | Superpowers |
| MCP Server | Connects AI agents to external services and tools | GitHub MCP, Playwright MCP |
| Agent Skill | Specialized instructions and repeatable workflows | Anthropic Skills |
| CLI | Terminal-based engineering utility | Trivy, Firebase CLI |
| Framework | Structured development or testing environment | BMAD, Playwright |
| UI Library | Reusable application components and rendering capabilities | Liquid Glass libraries |
| Marketplace | Catalogue from which compatible plugins can be installed | Claude Code official marketplace |

### Priority legend

| Priority | Meaning |
| :--- | :--- |
| Essential | Recommended foundational capability |
| Choose one | Alternative tools addressing similar requirements |
| Recommended | Significant additional engineering value |
| Conditional | Useful only for the chosen architecture or subscription |
| Experimental | Requires isolated assessment before production adoption |
| Avoid | Deprecated or archived in the original research |

> [!TIP]
> Use Superpowers as the engineering foundation, then select one primary specification methodology and one backend ecosystem.

[Back to contents](#table-of-contents)

---

## 02 Orchestration and Specification

<img src="https://img.shields.io/badge/CHAPTER_02-Agentic_Orchestration-4338CA?style=for-the-badge" alt="Agentic Orchestration">

These repositories provide the central planning, reasoning and engineering discipline required to manage complex software development projects.

| # | Repository | Detailed actions and capabilities | Claude Code | Antigravity | Priority |
| ---: | :--- | :--- | :--- | :--- | :--- |
| 01 | [obra/superpowers](https://github.com/obra/superpowers) | Requirement refinement, brainstorming, task decomposition, implementation planning, subagent-driven development, test-driven development, systematic debugging, code review and implementation verification. | Native plugin | Native plugin route identified | **Essential** |
| 02 | [github/spec-kit](https://github.com/github/spec-kit) | Converts business ideas into structured requirements, specifications, architecture, development plans and implementation tasks. Supports requirement traceability and specification analysis. | Agent integration | Agent integration | Choose one |
| 03 | [bmad-code-org/BMAD-METHOD](https://github.com/bmad-code-org/BMAD-METHOD) | Provides role-based workflows for product managers, business analysts, UX designers, architects, developers and QA specialists. Supports multidisciplinary Agile delivery. | Skills / framework | Framework | Choose one |
| 04 | [Fission-AI/OpenSpec](https://github.com/Fission-AI/OpenSpec) | Creates feature proposals, change specifications, implementation tasks and validation workflows. Particularly valuable when enhancing an existing application without losing established requirements. | CLI / skills | Manual integration | Choose one |
| 05 | [anthropics/skills](https://github.com/anthropics/skills) | Provides specialized reusable skills for frontend design, web application testing, document generation and other workflows. Review individual skill instructions and scripts. | Skills | Adaptable skills | Recommended |
| 06 | [anthropics/claude-plugins-official](https://github.com/anthropics/claude-plugins-official) | Official Claude Code marketplace containing specialist agents, plugins, skills, coding workflows, code review and productivity integrations. | Marketplace | Not native | Essential for Claude |

### Choosing the right specification framework

| Requirement | Preferred repository |
| :--- | :--- |
| Engineering discipline and systematic implementation | Superpowers |
| Formal specifications and requirement traceability | Spec Kit |
| Multidisciplinary product development team | BMAD Method |
| Controlled enhancements to existing applications | OpenSpec |
| Reusable specialist capabilities | Anthropic Skills |

<details>
<summary><strong>Expand: Recommended orchestration strategy</strong></summary>

Use Superpowers as the core engineering methodology.

Select BMAD for role-based multidisciplinary development, Spec Kit for specification-driven development, or OpenSpec for controlled changes to an existing system.

Avoid allowing competing frameworks to independently redefine the same product requirements.

Preserve approved specifications, architectural decisions and completed features throughout subsequent implementation phases.

</details>

### Official resources

- [Superpowers](https://github.com/obra/superpowers)
- [Spec Kit installation guide](https://github.com/github/spec-kit/blob/main/docs/installation.md)
- [BMAD official website](https://www.bmadcode.com/)

[Back to contents](#table-of-contents)

---

## 03 Knowledge and Repository Management

<img src="https://img.shields.io/badge/CHAPTER_03-Technical_Knowledge-2563EB?style=for-the-badge" alt="Technical Knowledge">

| # | Repository | Detailed actions and capabilities | Claude Code | Antigravity | Priority |
| ---: | :--- | :--- | :--- | :--- | :--- |
| 07 | [upstash/context7](https://github.com/upstash/context7) | Retrieves version-specific framework documentation, current APIs and implementation examples. Reduces hallucinated functions, obsolete APIs and incorrect implementation patterns. | Plugin / MCP | Custom MCP | **Essential** |
| 08 | [github/github-mcp-server](https://github.com/github/github-mcp-server) | Reads and manages repositories, branches, issues, commits, pull requests and GitHub Actions. Retrieves supported security alerts and enables permitted development operations. | Official MCP | Official MCP guide | **Essential** |
| 09 | [anthropics/claude-plugins-community](https://github.com/anthropics/claude-plugins-community) | Community marketplace for development and productivity plugins. Requires individual assessment of scripts, permissions, quality and provenance. | Marketplace | Not native | Optional |

```mermaid
flowchart LR
    A["Context7: Research Documentation"]
    B["Coding Agent: Implement"]
    C["GitHub MCP: Track Changes"]
    D["Code Review"]
    E["Verified Implementation"]

    A --> B --> C --> D
    D --> E
    D -->|Corrections| B
```

> [!WARNING]
> Start with read-only repository access. Enable write operations only when necessary. Protect personal access tokens, API keys, production credentials and deployment permissions.

### Official resources

- [Context7 Claude plugin](https://github.com/upstash/context7/blob/master/plugins/claude/context7/README.md)
- [GitHub MCP for Claude](https://github.com/github/github-mcp-server/blob/main/docs/installation-guides/install-claude.md)
- [GitHub MCP for Antigravity](https://github.com/github/github-mcp-server/blob/main/docs/installation-guides/install-antigravity.md)

[Back to contents](#table-of-contents)

---

## 04 Premium UI UX and Liquid Glass

<img src="https://img.shields.io/badge/CHAPTER_04-Premium_UI_UX-7C3AED?style=for-the-badge&logo=apple&logoColor=white" alt="Premium UI UX">

### Apple-inspired design philosophy

Build sophisticated, visually refined, responsive and accessible interfaces using Apple Human Interface Guidelines as the primary design authority.

Glass effects should enhance interaction and hierarchy rather than obscure information.

| # | Repository | Detailed actions and capabilities | Claude Code | Antigravity | Priority |
| ---: | :--- | :--- | :--- | :--- | :--- |
| 10 | [figma/mcp-server-guide](https://github.com/figma/mcp-server-guide) | Retrieves Figma design context, component structures, design variables, layout information and visual references for design-to-code implementation. This is the guide repository rather than the server package itself. | Official MCP | Unverified | Recommended |
| 11 | [lucaperullo/simple-liquid-glass](https://github.com/lucaperullo/simple-liquid-glass) | Implements optical refraction, translucent surfaces and Liquid Glass effects with browser-specific rendering strategies and Safari/iOS fallbacks. | Library / skills | Library / skills | Pilot first |
| 12 | [nikdelvin/liquid-glass](https://github.com/nikdelvin/liquid-glass) | Creates Liquid Glass-inspired containers, buttons and text effects through CSS, SVG filters and displacement-based refraction. | UI library | UI library | Pilot first |
| 13 | [tweeedlex/react-magic-ui](https://github.com/tweeedlex/react-magic-ui) | Provides React components inspired by Apple Liquid Glass and agent-readable implementation documentation. Requires accessibility and performance assessment. | React library | React library | Pilot first |
| 14 | [DevBehindYou/LiquidLens](https://github.com/DevBehindYou/LiquidLens) | Explores edge refraction and Liquid Glass rendering across web, React, React Native, Flutter and SwiftUI. Includes agent-oriented guidance. Early-stage project. | Library / skills | Library / skills | Experimental |

### Design-to-code workflow

```mermaid
flowchart TD
    A["Approved Product Requirements"]
    B["UX Research and User Flows"]
    C["Figma and Visual Design"]
    D["Design Tokens and Components"]
    E["Apple HIG and Frontend Skill"]
    F["Native or Web Implementation"]
    G["Accessibility Validation"]
    H["Visual and Performance Testing"]
    I{"Design Quality Accepted?"}
    J["Approved Design System"]

    A --> B --> C --> D --> E --> F
    F --> G --> H --> I
    I -->|Yes| J
    I -->|Refine| D

    classDef design fill:#581C87,stroke:#C084FC,color:#FFFFFF
    classDef implementation fill:#164E63,stroke:#22D3EE,color:#FFFFFF
    classDef validation fill:#134E4A,stroke:#2DD4BF,color:#FFFFFF

    class A,B,C,D,E design
    class F implementation
    class G,H,I,J validation
```

### Essential design capabilities

| Design capability | Implementation objective |
| :--- | :--- |
| Optical refraction | Glass surfaces that visually interact with underlying content |
| Translucency | Controlled transparency without reducing readability |
| Dynamic materials | Responsive surface appearance across environments |
| Typography | Clear hierarchy and polished visual consistency |
| Motion | Purposeful and restrained transitions |
| Accessibility | Keyboard access, contrast, focus and reduced-motion support |
| Responsiveness | Consistent experience across desktop and mobile |
| Performance | Efficient rendering, scrolling and GPU utilization |

### Official resources

- [Figma MCP setup](https://help.figma.com/hc/en-us/articles/39216419318551-Get-started-with-the-Figma-MCP-server)
- [Simple Liquid Glass npm package](https://www.npmjs.com/package/simple-liquid-glass)

[Back to contents](#table-of-contents)

---

## 05 Liquid Glass Design Lab

<img src="https://img.shields.io/badge/CHAPTER_05-Experimental_Design_Lab-A855F7?style=for-the-badge" alt="Experimental Design Lab">

Additional libraries and skills identified during research. These candidates require deeper evaluation before adoption.

| # | Repository | Detailed actions and capabilities | Integration type | Priority |
| ---: | :--- | :--- | :--- | :--- |
| 15 | [samasante/liquid-glass](https://github.com/samasante/liquid-glass) | Headless React-based glass lens capable of refracting supported underlying DOM content. | React library | Experimental |
| 16 | [StarKnightt/liquid-glass](https://github.com/StarKnightt/liquid-glass) | WebGL2 glass rendering, magnification, optical distortion, cursor interaction and chromatic aberration. | React component | Experimental |
| 17 | [kostyniuk/glasscn-components](https://github.com/kostyniuk/glasscn-components) | Apple-inspired glassmorphic components built around the shadcn ecosystem. | Component library | Experimental |
| 18 | [LEEFANV/LIQUI-DESIGN](https://github.com/LEEFANV/LIQUI-DESIGN) | Liquid Glass-style components built with Base UI and distributed through the shadcn CLI. | Component registry | Experimental |
| 19 | [S1GMAMALE1/APPLE-DESIGN-SKILLS](https://github.com/S1GMAMALE1/APPLE-DESIGN-SKILLS) | Advertised agent design skills covering Apple Human Interface Guidelines, Liquid Glass, motion and visual storytelling. Verify skill content and compatibility. | Agent skills | Experimental |

### Official Apple design standards

| Resource | Purpose |
| :--- | :--- |
| [Human Interface Guidelines — Materials](https://developer.apple.com/design/human-interface-guidelines/materials) | Transparency, hierarchy, accessibility and appropriate material usage |
| [Adopting Liquid Glass](https://developer.apple.com/documentation/TechnologyOverviews/adopting-liquid-glass) | Official adoption principles |
| [Applying Liquid Glass to custom views](https://developer.apple.com/documentation/SwiftUI/Applying-Liquid-Glass-to-custom-views) | Native SwiftUI implementation |
| [Improving rendering efficiency](https://developer.apple.com/documentation/xcode/improving-your-app-s-rendering-efficiency) | Rendering and compositing performance |

<details>
<summary><strong>Expand: Production-grade design requirements</strong></summary>

- Preserve clear hierarchy between content and navigation.
- Use transparent materials selectively.
- Ensure readable foreground text and icons.
- Provide visible keyboard focus and accessible controls.
- Respect reduced transparency and reduced motion preferences.
- Provide fallback surfaces for unsupported browsers.
- Test touch targets and responsive layouts.
- Evaluate rendering performance on lower-powered devices.
- Prefer native SwiftUI APIs for supported Apple-native applications.
- Do not mistake web glass libraries for Apple's native system material.

</details>

> [!NOTE]
> These libraries provide visual effects. They do not automatically turn a coding agent into an expert UX designer. Design expertise, usability validation and accessibility testing remain necessary.

[Back to contents](#table-of-contents)

---

## 06 Backend Database and API Integration

<img src="https://img.shields.io/badge/CHAPTER_06-Backend_Engineering-0284C7?style=for-the-badge" alt="Backend Engineering">

| # | Repository | Detailed actions and capabilities | Claude Code | Antigravity | Priority |
| ---: | :--- | :--- | :--- | :--- | :--- |
| 20 | [firebase/agent-skills](https://github.com/firebase/agent-skills) | Firebase Authentication, Firestore, SQL Connect, security rules, hosting, cloud functions, messaging and frontend-to-backend integration. | Plugin / MCP | Firebase MCP Store / CLI | Backend option |
| 21 | [supabase/mcp](https://github.com/supabase/mcp) | Database inspection, SQL operations, schemas, migrations, project configuration, logs and backend troubleshooting. Use restricted development credentials. | Official MCP | Custom MCP | Backend option |
| 22 | [neondatabase/mcp-server-neon](https://github.com/neondatabase/mcp-server-neon) | PostgreSQL projects, development branches, schema comparison, database queries and migration workflows. Supports isolated database testing. | Official MCP | Custom MCP | Backend option |
| 23 | [microsoft/postgres-mcp](https://github.com/microsoft/postgres-mcp) | PostgreSQL schema inspection, SQL execution, data analysis and authorized database operations. Actual permissions depend on database roles. | MCP | Custom MCP | Backend option |
| 24 | [firebase/firebase-tools](https://github.com/firebase/firebase-tools) | Firebase CLI, development environments, local emulators, deployment configuration and Firebase MCP server. | CLI / MCP | CLI / MCP | Conditional |

### Backend selection matrix

| Capability | Firebase | Supabase | Neon |
| :--- | :--- | :--- | :--- |
| Primary database model | Firestore and other Firebase services | PostgreSQL | PostgreSQL |
| Authentication | Firebase Auth | Supabase Auth | Additional services as required |
| Integrated backend services | Strong | Strong | Database-centric |
| SQL migrations | Product dependent | Supported | Supported |
| Isolated development | Emulators / projects | Development projects | Database branching |
| Recommended use | Google-centric apps | Integrated relational backend | PostgreSQL-centric architecture |

### Full-stack integration workflow

```mermaid
flowchart TD
    UI["Frontend User Interface"]
    API["API and Application Services"]
    AUTH["Authentication and Authorization"]
    DB["Database and Storage"]
    RULES["Security Policies"]
    TEST["Integration Tests"]
    REVIEW{"Verification Passed?"}

    UI --> API
    API --> AUTH
    AUTH --> DB
    RULES --> AUTH
    RULES --> DB
    DB --> TEST
    UI --> TEST
    TEST --> REVIEW

    REVIEW -->|Yes| RELEASE["Approved Integration"]
    REVIEW -->|No| API

    classDef frontend fill:#581C87,stroke:#C084FC,color:#FFFFFF
    classDef backend fill:#164E63,stroke:#22D3EE,color:#FFFFFF
    classDef security fill:#78350F,stroke:#FBBF24,color:#FFFFFF
    classDef verified fill:#14532D,stroke:#4ADE80,color:#FFFFFF

    class UI frontend
    class API,DB backend
    class AUTH,RULES security
    class TEST,REVIEW,RELEASE verified
```

> [!TIP]
> Choose one primary backend ecosystem according to your architecture. An existing local-first SQLite application does not need to migrate to a cloud database merely to use this guide.

### Official resources

- [Firebase MCP documentation](https://firebase.google.com/docs/ai-assistance/mcp-server)
- [Neon MCP README](https://github.com/neondatabase/mcp-server-neon/blob/main/README.md)
- [PostgreSQL MCP usage](https://github.com/microsoft/postgres-mcp/blob/main/USAGE.md)

[Back to contents](#table-of-contents)

---

## 07 Automated Testing and Defect Diagnosis

<img src="https://img.shields.io/badge/CHAPTER_07-Quality_Assurance-0D9488?style=for-the-badge" alt="Quality Assurance">

| # | Repository | Detailed actions and capabilities | Claude Code | Antigravity | Priority |
| ---: | :--- | :--- | :--- | :--- | :--- |
| 25 | [microsoft/playwright-mcp](https://github.com/microsoft/playwright-mcp) | Opens browsers, navigates pages, clicks controls, fills forms, reproduces functional defects, captures screenshots and inspects accessibility snapshots. | MCP | Custom MCP | **Essential** |
| 26 | [microsoft/playwright](https://github.com/microsoft/playwright) | Creates persistent automated end-to-end tests, cross-browser tests, API assertions, visual comparisons and regression suites. | Test framework | Test framework | **Essential for web** |
| 27 | [ChromeDevTools/chrome-devtools-mcp](https://github.com/ChromeDevTools/chrome-devtools-mcp) | Inspects console errors, failed API requests, network behavior, JavaScript execution and browser performance. Supports root-cause diagnosis. | MCP | MCP | **Essential** |
| 28 | [storybookjs/storybook](https://github.com/storybookjs/storybook) | Develops UI components independently; validates component states, interactions and accessibility. MCP integration available through its current addon. | Framework / MCP | Framework / MCP | Recommended |
| 29 | [dequelabs/axe-mcp-server-public](https://github.com/dequelabs/axe-mcp-server-public) | Detects accessibility violations and recommends remediation for contrast, accessible names, semantics and supported accessibility rules. Subscription requirements apply. | MCP | Custom MCP | Conditional |
| 30 | [dequelabs/axe-accessibility](https://github.com/dequelabs/axe-accessibility) | Provides specialist accessibility skills, configuration guidance, audit workflows, remediation and retesting. | Skills | Adaptable skills | Recommended |

### Automated defect remediation lifecycle

```mermaid
flowchart TD
    A["Execute Automated Test"]
    B{"Defect Detected?"}
    C["Playwright MCP: Reproduce"]
    D["Chrome DevTools: Diagnose"]
    E["Coding Agent: Implement Fix"]
    F["Playwright: Regression Test"]
    G["Storybook: Component Test"]
    H["Axe: Accessibility Test"]
    I{"All Tests Passed?"}
    J["Independent Review"]
    K["Close Defect"]

    A --> B
    B -->|Yes| C
    B -->|No| J
    C --> D --> E

    E --> F
    E --> G
    E --> H

    F --> I
    G --> I
    H --> I

    I -->|No| D
    I -->|Yes| J
    J --> K

    classDef testing fill:#134E4A,stroke:#2DD4BF,color:#FFFFFF
    classDef defect fill:#7F1D1D,stroke:#F87171,color:#FFFFFF
    classDef fix fill:#164E63,stroke:#67E8F9,color:#FFFFFF
    classDef success fill:#14532D,stroke:#4ADE80,color:#FFFFFF

    class A,B,F,G,H,I testing
    class C,D defect
    class E fix
    class J,K success
```

### Testing coverage

| Test category | Recommended tool |
| :--- | :--- |
| Unit testing | Project-specific unit test runner |
| Functional testing | Playwright MCP |
| End-to-end testing | Playwright |
| Cross-browser testing | Playwright |
| Visual regression | Playwright |
| Component testing | Storybook |
| Accessibility testing | Axe / Storybook |
| API testing | Playwright |
| Performance analysis | Chrome DevTools MCP |
| Root-cause analysis | Chrome DevTools MCP + Superpowers |
| Regression verification | Persistent automated test suites |

<details>
<summary><strong>Expand: Defect evidence requirements</strong></summary>

Every investigated defect should retain:

- Defect description and affected functionality.
- Reproduction steps.
- Expected and actual behavior.
- Screenshots or relevant browser traces.
- Console and network errors.
- Root-cause assessment.
- Targeted remediation.
- Regression test results.
- Independent verification evidence.

</details>

### Official resources

- [Playwright MCP](https://github.com/microsoft/playwright-mcp)
- [Playwright setup guide](https://github.com/microsoft/playwright/blob/main/docs/src/getting-started-mcp.md)
- [Storybook MCP addon](https://storybook.js.org/docs/ai/reference/mcp-server)
- [Axe MCP setup skill](https://github.com/dequelabs/axe-accessibility/blob/main/skills/mcp-setup/SKILL.md)

[Back to contents](#table-of-contents)

---

## 08 Cybersecurity and Code Quality

<img src="https://img.shields.io/badge/CHAPTER_08-Cybersecurity-DC2626?style=for-the-badge" alt="Cybersecurity">

The cybersecurity layer independently evaluates software for insecure coding patterns, vulnerable dependencies, leaked secrets, configuration weaknesses and maintainability issues.

| # | Repository | Detailed actions and capabilities | Claude Code | Antigravity | Priority |
| ---: | :--- | :--- | :--- | :--- | :--- |
| 31 | [semgrep/semgrep](https://github.com/semgrep/semgrep) | Static Application Security Testing, insecure pattern detection, potential injection vulnerability identification, custom security rules and source-code scanning. Coverage varies by edition. | CLI / MCP / plugin | CLI / MCP | **Essential** |
| 32 | [semgrep/mcp-marketplace](https://github.com/semgrep/mcp-marketplace) | Marketplace integration providing Semgrep capabilities to Claude Code agents. | Marketplace | Not native | Recommended for Claude |
| 33 | [SonarSource/sonarqube-mcp-server](https://github.com/SonarSource/sonarqube-mcp-server) | Retrieves SonarQube code-quality findings, supported vulnerabilities, duplicated logic, technical debt and maintainability issues. Requires configured SonarQube service. | MCP | Custom MCP | Recommended |
| 34 | [aquasecurity/trivy-mcp](https://github.com/aquasecurity/trivy-mcp) | Exposes supported Trivy repository, filesystem, container image and dependency scanning capabilities through MCP. Requires Trivy. | MCP | Custom MCP | Recommended |
| 35 | [aquasecurity/trivy](https://github.com/aquasecurity/trivy) | Scans dependencies, container images, secrets, supported infrastructure configurations and supply-chain vulnerabilities. | CLI | CLI | Recommended |

### Security coverage matrix

| Security capability | Semgrep | SonarQube | Trivy | GitHub MCP |
| :--- | :---: | :---: | :---: | :---: |
| Static code analysis | Primary | Primary | — | Conditional |
| Insecure coding patterns | Primary | Primary | — | Conditional |
| Code maintainability | Partial | Primary | — | Partial |
| Dependency vulnerabilities | Partial | Partial | Primary | Primary |
| Secret detection | Partial | Partial | Primary | Primary |
| Container security | — | — | Primary | — |
| Infrastructure configuration | Partial | Partial | Primary | — |
| Repository security alerts | — | Partial | — | Primary |

**Primary:** A significant applicable capability.  
**Partial:** Complementary or configuration-dependent support.  
**Conditional:** Requires additional configured services.  
**—:** Not a primary capability.

GitHub MCP retrieves supported security findings; it is not an independent security scanner. Product editions and configured rule sets affect actual coverage.

### Security remediation workflow

```mermaid
flowchart TD
    A["Authorized Application Codebase"]

    A --> B["Semgrep: Static Analysis"]
    A --> C["Trivy: Dependency and Container Scans"]
    A --> D["SonarQube: Code Quality"]
    A --> E["GitHub: Security Findings"]

    B --> F["Consolidate Findings"]
    C --> F
    D --> F
    E --> F

    F --> G["Validate Severity and Impact"]
    G --> H["Approved Remediation"]
    H --> I["Re-scan and Regression Test"]
    I --> J{"Security Gate Passed?"}

    J -->|Yes| K["Reviewed Release"]
    J -->|No| G

    classDef scanner fill:#7F1D1D,stroke:#F87171,color:#FFFFFF
    classDef analysis fill:#78350F,stroke:#FBBF24,color:#FFFFFF
    classDef correction fill:#164E63,stroke:#22D3EE,color:#FFFFFF
    classDef verified fill:#14532D,stroke:#4ADE80,color:#FFFFFF

    class A,B,C,D,E scanner
    class F,G analysis
    class H,I correction
    class J,K verified
```

### Defensive cybersecurity responsibilities

| Responsibility | Required outcome |
| :--- | :--- |
| Secure coding | Identify and correct insecure implementation patterns |
| Dependency security | Detect known vulnerabilities in application dependencies |
| Secret protection | Identify exposed credentials and prevent accidental commits |
| Database security | Verify authorization boundaries and data-access controls |
| API security | Review authentication, authorization and input validation |
| Supply-chain security | Inspect third-party packages and container images |
| Security governance | Track findings, severity, remediation and review |
| Regression protection | Re-test after security fixes |

> [!CAUTION]
> No scanner guarantees that an application is vulnerability-free. Security assessments must remain restricted to authorized repositories and environments. Production credentials and unrestricted administrator access should never be granted by default.

### Official resources

- [Semgrep MCP integration](https://github.com/semgrep/semgrep/tree/develop/cli/src/semgrep/mcp)
- [SonarQube MCP README](https://github.com/SonarSource/sonarqube-mcp-server/blob/master/README.md)
- [Trivy MCP installation](https://github.com/aquasecurity/trivy-mcp/blob/main/docs/installation.md)
- [GitHub MCP secret scanning](https://docs.github.com/en/code-security/how-tos/use-ghas-with-ai-coding-agents/scan-for-secrets-with-github-mcp-server)

[Back to contents](#table-of-contents)

---

## 09 Additional Plugins and Deprecated Tools

<img src="https://img.shields.io/badge/CHAPTER_09-Additional_Integrations-64748B?style=for-the-badge" alt="Additional Integrations">

### Additional workflow candidates

| # | Repository | Detailed actions and capabilities | Compatibility | Priority |
| ---: | :--- | :--- | :--- | :--- |
| 36 | [choucrifahed/agent-plugins](https://github.com/choucrifahed/agent-plugins) | Combines BMAD workflows, GitHub operations and Git worktrees for parallel development. | Third-party plugin; verify IDE support | Optional |
| 37 | [PabloLION/bmad-plugin](https://github.com/PabloLION/bmad-plugin) | Third-party packaging of BMAD agents and skills for Claude Code. | Claude Code candidate | Optional |
| 38 | [JanSzewczyk/spec-driven-development](https://github.com/JanSzewczyk/spec-driven-development) | Advertised specification-driven workflows, task routing, TDD, linting and type-checking hooks. | Third-party plugin; verify IDE support | Experimental |

### Deprecated repositories

| # | Repository | Status recorded in original research | Recommended replacement |
| ---: | :--- | :--- | :--- |
| 39 | [semgrep/mcp](https://github.com/semgrep/mcp) | Deprecated standalone server | [Main Semgrep repository](https://github.com/semgrep/semgrep) |
| 40 | [prisma/mcp](https://github.com/prisma/mcp) | Archived September 17, 2026 | [Current Prisma MCP service](https://www.prisma.io/mcp) |
| 41 | [storybookjs/mcp](https://github.com/storybookjs/mcp) | Archived November 10, 2026 | [Storybook MCP addon](https://storybook.js.org/docs/ai/reference/mcp-server) |

> [!WARNING]
> Verify current repository status before installation. Avoid redundant packages, deprecated integrations and unreviewed community scripts.

[Back to contents](#table-of-contents)

---

## 10 Installation for Claude Code

<img src="https://img.shields.io/badge/CHAPTER_10-Claude_Code-D97757?style=for-the-badge&logo=anthropic&logoColor=white" alt="Claude Code">

The following installation commands are representative examples preserved from the original research. Verify package identifiers and review current vendor instructions before running them.

### 10.1 Superpowers

Run inside Claude Code:

```text
/plugin marketplace add obra/superpowers
/plugin install superpowers@superpowers-marketplace
```

[Official repository](https://github.com/obra/superpowers)

### 10.2 Context7

Run in a terminal with Claude Code CLI available:

```powershell
claude plugin marketplace add upstash/context7
claude plugin install context7@context7-marketplace
```

[Official Context7 documentation](https://github.com/upstash/context7)

### 10.3 Playwright MCP

```powershell
claude mcp add playwright -- npx @playwright/mcp@latest
```

[Official Playwright MCP documentation](https://github.com/microsoft/playwright-mcp)

### 10.4 Firebase

Only install if using Firebase as the backend.

```powershell
claude plugin marketplace add firebase/agent-skills
claude plugin install firebase@firebase
```

Alternatively, register the Firebase MCP server:

```powershell
claude mcp add firebase -- npx -y firebase-tools@latest mcp
```

[Official Firebase MCP guide](https://firebase.google.com/docs/ai-assistance/mcp-server)

### 10.5 GitHub MCP

Docker-based example for an authorized development environment.

The environment variable `GITHUB_PERSONAL_ACCESS_TOKEN` must already be supplied securely to the process. Do not paste a token into this guide.

```powershell
claude mcp add github -- docker run -i --rm -e GITHUB_PERSONAL_ACCESS_TOKEN ghcr.io/github/github-mcp-server
```

Review the official guide for remote OAuth, Docker configuration, supported toolsets and scoped credentials. Pin the Docker image to a reviewed version or digest before use.

[GitHub MCP installation for Claude](https://github.com/github/github-mcp-server/blob/main/docs/installation-guides/install-claude.md)

### 10.6 Semgrep marketplace

Run inside Claude Code:

```text
/plugin marketplace add semgrep/mcp-marketplace
```

Adding a marketplace does not automatically install the plugin. Follow the repository's current plugin installation instructions.

[Official Semgrep marketplace](https://github.com/semgrep/mcp-marketplace)

### 10.7 Verify configured MCP servers

```powershell
claude mcp list
```

### Installation references

| Resource | Documentation |
| :--- | :--- |
| Claude Code | [Official documentation](https://code.claude.com/docs/en/overview) |
| Plugin marketplace | [Official repository](https://github.com/anthropics/claude-plugins-official) |
| Settings and permissions | [Configuration documentation](https://code.claude.com/docs/en/settings) |
| Agent execution | [How Claude Code works](https://code.claude.com/docs/en/how-claude-code-works) |

> [!IMPORTANT]
> Replace `@latest` with reviewed package versions before installation. The commands are research-derived examples, not independently verified installation results.

[Back to contents](#table-of-contents)

---

## 11 Installation for Google Antigravity

<img src="https://img.shields.io/badge/CHAPTER_11-Google_Antigravity-4285F4?style=for-the-badge&logo=google&logoColor=white" alt="Google Antigravity">

Google Antigravity supports its own integrations and compatible MCP servers. Claude Code plugin manifests are not automatically interchangeable with Antigravity plugins.

### 11.1 Superpowers

The original research identified the following installation route. Confirm that your installed Antigravity version supports this CLI command before running it.

```powershell
agy plugin install https://github.com/obra/superpowers
```

[Superpowers repository](https://github.com/obra/superpowers)

### 11.2 MCP configuration

The original research recorded these configuration paths. Verify the actual locations using your installed IDE version.

| Scope | Configuration path |
| :--- | :--- |
| Global | `~/.gemini/config/mcp_config.json` |
| Project local | `.agents/mcp_config.json` |

### 11.3 Firebase configuration example

```json
{
  "mcpServers": {
    "firebase-mcp-server": {
      "command": "npx",
      "args": [
        "-y",
        "firebase-tools@latest",
        "mcp"
      ]
    }
  }
}
```

### 11.4 Playwright configuration example

The following is a generic local MCP configuration pattern. Verify support in your installed Antigravity version.

```json
{
  "mcpServers": {
    "playwright": {
      "command": "npx",
      "args": [
        "@playwright/mcp@latest"
      ]
    }
  }
}
```

> [!WARNING]
> Merge individual server entries into the existing `mcpServers` configuration. Do not overwrite unrelated integrations. Review and pin package versions before use.

### Official Antigravity resources

| Resource | Purpose |
| :--- | :--- |
| [Getting Started](https://codelabs.developers.google.com/getting-started-agy-ide) | IDE setup tutorial |
| [Plugins](https://antigravity.google/docs/plugins) | Plugin installation |
| [MCP Documentation](https://antigravity.google/docs/ide/mcp) | MCP Store and manual configuration |
| [GitHub MCP Setup](https://github.com/github/github-mcp-server/blob/main/docs/installation-guides/install-antigravity.md) | GitHub integration |
| [Firebase MCP Setup](https://firebase.google.com/docs/ai-assistance/mcp-server) | Firebase integration |
| [Developer Knowledge MCP](https://developers.google.com/knowledge/mcp?tab=google-antigravity) | Google technical documentation |
| [Agent Settings](https://antigravity.google/docs/agent-settings) | Agent configuration |
| [Permissions](https://antigravity.google/docs/permissions) | Execution and permission management |

[Back to contents](#table-of-contents)

---

## 12 Software Installation and Permissions

<img src="https://img.shields.io/badge/CHAPTER_12-Execution_and_Permissions-D97706?style=for-the-badge" alt="Execution and Permissions">

### Software installation responsibilities

| Required operation | Recommended mechanism | Approval requirement |
| :--- | :--- | :--- |
| Identify missing dependencies | Coding agent + Superpowers | Inspect first |
| Install Node packages | npm / pnpm | Review dependencies |
| Install Python packages | pip / uv | Review dependencies |
| Install browser testing binaries | Playwright CLI | Reviewed project setup |
| Install Windows software | WinGet / trusted installers | Explicit UAC approval when required |
| Create isolated environments | Docker / development containers | Review configuration and mounts |
| Configure environment variables | Approved secret store | Protect credentials |
| Execute automated tests | Project test framework | Scoped execution |
| Scan source code | Semgrep / Trivy | Authorized repository only |
| Run development migrations | Backend MCP / CLI | Restricted development access |
| Modify production databases | Approved operational workflow | Explicit approval |
| Deploy releases | GitHub Actions / deployment service | Release approval |

### Permission workflow

```mermaid
flowchart TD
    A["Agent Requests Tool Execution"]
    B{"Within Approved Scope?"}
    C["Execute in Restricted Environment"]
    D{"Elevated Permission Required?"}
    E["Request Explicit User Approval"]
    F{"Approval Granted?"}
    G["Execute Approved Operation"]
    H["Reject or Use Safer Alternative"]
    I["Record Outcome and Verify"]

    A --> B
    B -->|Yes| D
    B -->|No| E
    D -->|No| C
    D -->|Yes| E
    E --> F
    F -->|Yes| G
    F -->|No| H
    C --> I
    G --> I
    H --> I
```

<details>
<summary><strong>Expand: Supply-chain and administrative safeguards</strong></summary>

- Prefer official repositories and trusted publishers.
- Inspect plugin manifests, hooks, scripts and package dependencies.
- Pin reviewed package versions and container digests.
- Use isolated development environments.
- Restrict credentials to required permissions.
- Keep production operations approval-gated.
- Never commit API keys or personal access tokens.
- Do not bypass operating-system or organizational security controls.
- Avoid unrestricted administrative execution.
- Maintain installation and test evidence.

</details>

> [!CAUTION]
> Never grant blanket elevated access to an AI agent solely to simplify automated development or testing.

[Back to contents](#table-of-contents)

---

## 13 Multi-Phase Agentic Delivery Workflow

<img src="https://img.shields.io/badge/CHAPTER_13-End_to_End_Software_Delivery-6366F1?style=for-the-badge" alt="End-to-End Software Delivery">

### Complete agentic development lifecycle

```mermaid
flowchart TD
    P1["01 — Discovery and Requirements"]
    P2["02 — Architecture and Planning"]
    P3["03 — UI UX and Design System"]
    P4["04 — Frontend Engineering"]
    P5["05 — Backend and Database"]
    P6["06 — Full-Stack Integration"]
    P7["07 — Automated Testing"]
    P8["08 — Defect Diagnosis and Remediation"]
    P9["09 — Cybersecurity and Code Quality"]
    G{"All Verification Gates Passed?"}
    P10["10 — Release and Regression"]
    M["Continuous Improvement"]
    R["Return to Affected Development Phase"]

    P1 --> P2 --> P3 --> P4 --> P5
    P5 --> P6 --> P7 --> P8 --> P9 --> G

    G -->|Yes| P10
    G -->|No| R

    R -.-> P2
    R -.-> P4
    R -.-> P5
    R -.-> P7

    P10 --> M

    classDef planning fill:#312E81,stroke:#818CF8,color:#FFFFFF
    classDef design fill:#581C87,stroke:#C084FC,color:#FFFFFF
    classDef engineering fill:#164E63,stroke:#22D3EE,color:#FFFFFF
    classDef testing fill:#134E4A,stroke:#2DD4BF,color:#FFFFFF
    classDef security fill:#78350F,stroke:#FBBF24,color:#FFFFFF
    classDef release fill:#14532D,stroke:#4ADE80,color:#FFFFFF
    classDef correction fill:#7F1D1D,stroke:#F87171,color:#FFFFFF

    class P1,P2 planning
    class P3 design
    class P4,P5,P6 engineering
    class P7,P8 testing
    class P9,G security
    class P10,M release
    class R correction
```

### Phase-wise responsibilities and deliverables

| Phase | Recommended tools | Detailed responsibilities | Verification deliverable |
| :--- | :--- | :--- | :--- |
| 01 Discovery | BMAD / Spec Kit / OpenSpec | Understand business objectives, user needs, scope and requirements | Approved requirements |
| 02 Architecture | Superpowers + Context7 | Define architecture, technical strategy, data model and implementation tasks | Architecture and development plan |
| 03 UI/UX | Figma + Frontend Design Skill + Apple HIG | Develop user flows, wireframes, design system and responsive interfaces | Approved design system |
| 04 Frontend | Superpowers + Context7 + Storybook | Build accessible components, interactions and application screens | Working frontend |
| 05 Backend | Selected backend MCP | Configure database, authentication, APIs and server-side logic | Working development backend |
| 06 Integration | Backend MCP + GitHub MCP | Connect UI, APIs and database; validate loading and error states | Integrated application |
| 07 Testing | Playwright + Storybook + Axe | Functional, regression, component, accessibility and integration testing | Automated test evidence |
| 08 Debugging | Chrome DevTools + Superpowers | Reproduce defects, diagnose root causes and implement fixes | Verified remediation |
| 09 Security | Semgrep + Trivy + SonarQube | Identify, assess and remediate vulnerabilities and quality issues | Security assessment |
| 10 Release | GitHub Actions + Playwright | Review changes, execute regression tests and manage approved releases | Reviewed release |

> [!IMPORTANT]
> When a verification gate fails, return to the affected development phase, preserve previously approved functionality, implement the correction and independently verify the results. Do not progress merely because an agent reports that implementation is complete.

[Back to contents](#table-of-contents)

---

## 14 Recommended Installation Stack

<img src="https://img.shields.io/badge/CHAPTER_14-Recommended_Toolkit-16A34A?style=for-the-badge" alt="Recommended Toolkit">

### 14.1 Minimal agentic development stack

| Order | Tool | Primary responsibility |
| ---: | :--- | :--- |
| 1 | [Superpowers](https://github.com/obra/superpowers) | Engineering orchestration |
| 2 | [BMAD](https://github.com/bmad-code-org/BMAD-METHOD), [Spec Kit](https://github.com/github/spec-kit) or [OpenSpec](https://github.com/Fission-AI/OpenSpec) | Choose one specification methodology |
| 3 | [Context7](https://github.com/upstash/context7) | Technical research and documentation |
| 4 | [GitHub MCP](https://github.com/github/github-mcp-server) | Repository and release management |
| 5 | Selected backend MCP, if required | Database and backend engineering |
| 6 | [Playwright MCP](https://github.com/microsoft/playwright-mcp) | Interactive browser automation |
| 7 | [Playwright](https://github.com/microsoft/playwright) | Persistent regression testing |
| 8 | [Chrome DevTools MCP](https://github.com/ChromeDevTools/chrome-devtools-mcp) | Runtime debugging |
| 9 | [Semgrep](https://github.com/semgrep/semgrep) | Static security analysis |
| 10 | [Trivy](https://github.com/aquasecurity/trivy) | Dependency and container security |

### 14.2 Comprehensive specialist ecosystem

```mermaid
flowchart TD
    O["Lead Engineering Agent"]

    O --> P["Product Manager and BA"]
    O --> A["Software Architect"]
    O --> U["UI UX Designer"]
    O --> F["Frontend Engineer"]
    O --> B["Backend Engineer"]
    O --> Q["QA Automation Engineer"]
    O --> D["Debugging Specialist"]
    O --> S["Cybersecurity Engineer"]
    O --> R["Release Manager"]

    P --> P1["BMAD or Spec Kit"]
    A --> A1["Superpowers and Context7"]
    U --> U1["Figma and Design Skills"]
    F --> F1["Liquid Glass and Storybook"]
    B --> B1["Selected Backend MCP"]
    Q --> Q1["Playwright and Axe"]
    D --> D1["Chrome DevTools"]
    S --> S1["Semgrep and Trivy"]
    R --> R1["GitHub MCP"]

    classDef orchestrator fill:#312E81,stroke:#818CF8,color:#FFFFFF
    classDef specialist fill:#164E63,stroke:#22D3EE,color:#FFFFFF
    classDef tool fill:#134E4A,stroke:#2DD4BF,color:#FFFFFF

    class O orchestrator
    class P,A,U,F,B,Q,D,S,R specialist
    class P1,A1,U1,F1,B1,Q1,D1,S1,R1 tool
```

| Proposed specialist role | Recommended integration | Responsibilities |
| :--- | :--- | :--- |
| Lead Software Engineer | Superpowers | Engineering methodology and coordinated development |
| Product Manager / BA | BMAD / Spec Kit | Product strategy and requirements |
| Technical Research Specialist | Context7 | Accurate, version-specific documentation |
| Repository Manager | GitHub MCP | Git operations, issues, PRs and workflows |
| Senior UI/UX Designer | Anthropic Frontend Design Skill | Creative and accessible UI design |
| Design-to-Code Specialist | Figma MCP | Structured design implementation |
| Graphics Engineer | Simple Liquid Glass / React Magic UI | Visual materials and refraction |
| Backend Engineer | Selected backend MCP | APIs, authentication and database |
| Functional QA Engineer | Playwright MCP | Automated workflow exploration |
| Regression Test Engineer | Playwright | Persistent regression suites |
| Debugging Specialist | Chrome DevTools MCP | Runtime diagnostics |
| Component QA Engineer | Storybook | Component validation |
| Accessibility Specialist | Axe | Accessibility audits and remediation |
| Application Security Engineer | Semgrep | Static security analysis |
| Supply-Chain Security Engineer | Trivy | Dependencies and containers |
| Code Quality Architect | SonarQube MCP | Quality findings and technical debt |
| Release Engineer | GitHub MCP / GitHub Actions | Reviewed release management |

These roles describe the proposed responsibilities of the agent and its integrations. Not every repository includes a native autonomous specialist agent.

### 14.3 Installation checklist

- [ ] Review application architecture.
- [ ] Select preferred IDE.
- [ ] Install Superpowers.
- [ ] Select one specification framework.
- [ ] Configure Context7.
- [ ] Configure GitHub MCP with scoped permissions.
- [ ] Select backend integration if required.
- [ ] Configure Playwright MCP.
- [ ] Install persistent automated test tooling.
- [ ] Configure Chrome DevTools MCP.
- [ ] Configure Semgrep.
- [ ] Install Trivy.
- [ ] Evaluate UI/UX specialist skills.
- [ ] Evaluate one Liquid Glass library in isolation.
- [ ] Configure Storybook if required.
- [ ] Configure accessibility testing.
- [ ] Verify every integration independently.
- [ ] Document approved permissions and package versions.
- [ ] Run an end-to-end development smoke test.

[Back to contents](#table-of-contents)

---

## 15 Popularity and Maturity Snapshot

<img src="https://img.shields.io/badge/CHAPTER_15-Repository_Intelligence-475569?style=for-the-badge&logo=github&logoColor=white" alt="Repository Intelligence">

Approximate GitHub stars from the original December 4, 2026 research.

These are historical research figures, not independently reverified or live GitHub statistics.

| Repository | Approximate stars | Relative popularity | Recorded license |
| :--- | ---: | :--- | :--- |
| [Superpowers](https://github.com/obra/superpowers) | 332,000 | ████████████████████ | MIT |
| [Spec Kit](https://github.com/github/spec-kit) | 154,000 | █████████ | MIT |
| [OpenSpec](https://github.com/Fission-AI/OpenSpec) | 76,000 | █████ | MIT |
| [Context7](https://github.com/upstash/context7) | 63,000 | ████ | MIT |
| [Chrome DevTools MCP](https://github.com/ChromeDevTools/chrome-devtools-mcp) | 60,000 | ████ | Apache-2.0 |
| [BMAD Method](https://github.com/bmad-code-org/BMAD-METHOD) | 56,000 | ███ | MIT |
| [Playwright MCP](https://github.com/microsoft/playwright-mcp) | 38,000 | ██ | Apache-2.0 |
| [GitHub MCP](https://github.com/github/github-mcp-server) | 35,000 | ██ | Verify repository |
| [Semgrep](https://github.com/semgrep/semgrep) | 18,000 | █ | LGPL-2.1 |
| [Supabase MCP](https://github.com/supabase/mcp) | 3,000 | ▏ | Apache-2.0 |
| [SonarQube MCP](https://github.com/SonarSource/sonarqube-mcp-server) | 700 | ▏ | SSAL v1.0 |
| [Trivy MCP](https://github.com/aquasecurity/trivy-mcp) | 50 | ▏ | MIT |

### Live GitHub repository counters

The following badges request current GitHub star counts through Shields.io. Their availability depends on the external badge service.

| Repository | Current stars |
| :--- | :--- |
| Superpowers | ![Superpowers stars](https://img.shields.io/github/stars/obra/superpowers?style=flat-square&logo=github) |
| Spec Kit | ![Spec Kit stars](https://img.shields.io/github/stars/github/spec-kit?style=flat-square&logo=github) |
| BMAD | ![BMAD stars](https://img.shields.io/github/stars/bmad-code-org/BMAD-METHOD?style=flat-square&logo=github) |
| OpenSpec | ![OpenSpec stars](https://img.shields.io/github/stars/Fission-AI/OpenSpec?style=flat-square&logo=github) |
| Context7 | ![Context7 stars](https://img.shields.io/github/stars/upstash/context7?style=flat-square&logo=github) |
| GitHub MCP | ![GitHub MCP stars](https://img.shields.io/github/stars/github/github-mcp-server?style=flat-square&logo=github) |
| Playwright MCP | ![Playwright MCP stars](https://img.shields.io/github/stars/microsoft/playwright-mcp?style=flat-square&logo=github) |
| Chrome DevTools MCP | ![Chrome DevTools stars](https://img.shields.io/github/stars/ChromeDevTools/chrome-devtools-mcp?style=flat-square&logo=github) |
| Supabase MCP | ![Supabase MCP stars](https://img.shields.io/github/stars/supabase/mcp?style=flat-square&logo=github) |
| Semgrep | ![Semgrep stars](https://img.shields.io/github/stars/semgrep/semgrep?style=flat-square&logo=github) |
| Trivy | ![Trivy stars](https://img.shields.io/github/stars/aquasecurity/trivy?style=flat-square&logo=github) |
| SonarQube MCP | ![SonarQube MCP stars](https://img.shields.io/github/stars/SonarSource/sonarqube-mcp-server?style=flat-square&logo=github) |

### Experimental Liquid Glass maturity

| Repository | Approximate research-date stars | Assessment |
| :--- | ---: | :--- |
| Simple Liquid Glass | 31 | Prototype candidate |
| nikdelvin/liquid-glass | 116 | Prototype candidate |
| samasante/liquid-glass | 677 | Requires assessment |
| LiquidLens | 1 | Early experimental project |

### Licensing considerations

- MIT and Apache-2.0 are generally permissive, subject to their license terms.
- Semgrep was listed as LGPL-2.1 in the original research.
- SonarQube MCP uses a source-available license rather than a standard permissive open-source license.
- Commercial subscriptions may apply to certain features.
- Verify repository licenses and dependency obligations before commercial adoption.

> [!NOTE]
> GitHub popularity is an adoption indicator, not a guarantee of quality, security, maintenance or production suitability.

### Research references

- [Spec Kit popularity source](https://www.gstars.dev/repo/github/spec-kit)
- [OpenSpec organization repositories](https://github.com/orgs/Fission-AI/repositories)

[Back to contents](#table-of-contents)

---

## 16 Resource Directory and Validation

<img src="https://img.shields.io/badge/CHAPTER_16-Resources_and_Verification-0891B2?style=for-the-badge" alt="Resources and Verification">

### Official resource directory

| Category | Official resource |
| :--- | :--- |
| Claude Code | [Overview](https://code.claude.com/docs/en/overview) |
| Claude Code | [Settings](https://code.claude.com/docs/en/settings) |
| Claude Code | [Official plugin marketplace](https://github.com/anthropics/claude-plugins-official) |
| Claude Code | [Agent execution and permissions](https://code.claude.com/docs/en/how-claude-code-works) |
| Antigravity | [Getting started](https://codelabs.developers.google.com/getting-started-agy-ide) |
| Antigravity | [Plugins](https://antigravity.google/docs/plugins) |
| Antigravity | [MCP configuration](https://antigravity.google/docs/ide/mcp) |
| Antigravity | [Permissions](https://antigravity.google/docs/permissions) |
| Antigravity | [Agent settings](https://antigravity.google/docs/agent-settings) |
| Antigravity | [Developer Knowledge MCP](https://developers.google.com/knowledge/mcp?tab=google-antigravity) |
| Planning | [Spec Kit installation](https://github.com/github/spec-kit/blob/main/docs/installation.md) |
| Planning | [BMAD Method](https://www.bmadcode.com/) |
| GitHub | [Claude MCP integration](https://github.com/github/github-mcp-server/blob/main/docs/installation-guides/install-claude.md) |
| GitHub | [Antigravity MCP integration](https://github.com/github/github-mcp-server/blob/main/docs/installation-guides/install-antigravity.md) |
| Design | [Figma MCP](https://help.figma.com/hc/en-us/articles/39216419318551-Get-started-with-the-Figma-MCP-server) |
| Design | [Apple Human Interface Guidelines](https://developer.apple.com/design/human-interface-guidelines/materials) |
| Design | [Apple Liquid Glass](https://developer.apple.com/documentation/TechnologyOverviews/adopting-liquid-glass) |
| Design | [Native SwiftUI Liquid Glass](https://developer.apple.com/documentation/SwiftUI/Applying-Liquid-Glass-to-custom-views) |
| Design | [Apple rendering efficiency](https://developer.apple.com/documentation/xcode/improving-your-app-s-rendering-efficiency) |
| Design | [Simple Liquid Glass package](https://www.npmjs.com/package/simple-liquid-glass) |
| Backend | [Firebase MCP](https://firebase.google.com/docs/ai-assistance/mcp-server) |
| Backend | [Supabase MCP](https://github.com/supabase/mcp) |
| Backend | [Neon MCP](https://github.com/neondatabase/mcp-server-neon/blob/main/README.md) |
| Backend | [PostgreSQL MCP usage](https://github.com/microsoft/postgres-mcp/blob/main/USAGE.md) |
| Backend | [Prisma MCP](https://www.prisma.io/mcp) |
| Testing | [Playwright MCP](https://github.com/microsoft/playwright-mcp) |
| Testing | [Playwright setup](https://github.com/microsoft/playwright/blob/main/docs/src/getting-started-mcp.md) |
| Testing | [Storybook MCP](https://storybook.js.org/docs/ai/reference/mcp-server) |
| Accessibility | [Axe MCP setup](https://github.com/dequelabs/axe-accessibility/blob/main/skills/mcp-setup/SKILL.md) |
| Security | [Semgrep MCP](https://github.com/semgrep/semgrep/tree/develop/cli/src/semgrep/mcp) |
| Security | [Trivy MCP installation](https://github.com/aquasecurity/trivy-mcp/blob/main/docs/installation.md) |
| Security | [GitHub secret scanning](https://docs.github.com/en/code-security/how-tos/use-ghas-with-ai-coding-agents/scan-for-secrets-with-github-mcp-server) |
| Quality | [SonarQube MCP](https://github.com/SonarSource/sonarqube-mcp-server/blob/master/README.md) |

### Additional installation examples

<details>
<summary><strong>Spec Kit — Installation example</strong></summary>

Requires the `uv` package manager. Replace `vX.Y.Z` with a reviewed release tag.

```powershell
uv tool install specify-cli --from git+https://github.com/github/spec-kit.git@vX.Y.Z
```

[Spec Kit installation documentation](https://github.com/github/spec-kit/blob/main/docs/installation.md)

</details>

<details>
<summary><strong>OpenSpec — Installation example</strong></summary>

Requires a compatible Node.js and npm version.

```powershell
npm install -g @fission-ai/openspec@latest
```

Review the current Node.js requirement. The original research recorded Node.js 22.20 or later.

[OpenSpec repository](https://github.com/Fission-AI/OpenSpec)

</details>

<details>
<summary><strong>Storybook MCP — Installation example</strong></summary>

Run within an existing compatible Storybook project.

```powershell
npx storybook add @storybook/addon-mcp
```

[Storybook MCP documentation](https://storybook.js.org/docs/ai/reference/mcp-server)

</details>

<details>
<summary><strong>React Magic UI — Installation example</strong></summary>

Run inside a compatible React application after reviewing the package.

```powershell
npm install react-magic-ui
```

[React Magic UI repository](https://github.com/tweeedlex/react-magic-ui)

</details>

### Integration smoke-test checklist

- [ ] Confirm repository identity and maintainer.
- [ ] Review repository activity and release history.
- [ ] Inspect license and commercial usage terms.
- [ ] Review dependency manifests and installation scripts.
- [ ] Verify IDE compatibility.
- [ ] Verify required runtimes and prerequisites.
- [ ] Install only reviewed versions.
- [ ] Confirm that the IDE recognizes the integration.
- [ ] Test a harmless read-only operation.
- [ ] Review permission prompts and credential scopes.
- [ ] Run a small isolated application test.
- [ ] Verify actual tool results.
- [ ] Verify error handling and integration removal.
- [ ] Ensure no secrets appear in Git-tracked configuration.
- [ ] Document known limitations and compatibility issues.

### Research limitations

This guide is an adaptation of the original 18-page Agentic App Development GitHub Repository Atlas research report.

It includes the 41 repository entries, 16 research chapters, historical popularity figures, implementation examples, resource links, compatibility assessments and recommended engineering workflows.

The original research has not been independently refreshed during this conversion. Installation commands, repository status, compatibility, licensing and documentation links may change.

The diagrams illustrate a proposed engineering operating model. They do not imply that the listed repositories automatically coordinate with one another.

Custom MCP integrations require compatibility testing. Experimental UI libraries require isolated prototyping. Security tools require appropriate authorization and independent validation.

[Back to contents](#table-of-contents)

---

<div align="center">

<h2>Build Intelligently. Design Beautifully. Test Thoroughly. Ship Securely.</h2>

<p>
<img src="https://img.shields.io/badge/Plan-6366F1?style=for-the-badge" alt="Plan">
<img src="https://img.shields.io/badge/Design-9333EA?style=for-the-badge" alt="Design">
<img src="https://img.shields.io/badge/Develop-2563EB?style=for-the-badge" alt="Develop">
<img src="https://img.shields.io/badge/Test-0D9488?style=for-the-badge" alt="Test">
<img src="https://img.shields.io/badge/Secure-DC2626?style=for-the-badge" alt="Secure">
<img src="https://img.shields.io/badge/Release-16A34A?style=for-the-badge" alt="Release">
</p>

<strong>Agentic App Development — GitHub Repository Atlas</strong>

<p><sub>Research and implementation reference for Claude Code and Google Antigravity</sub></p>

<p><a href="#table-of-contents">Return to Table of Contents</a></p>

</div>
