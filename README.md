[![Bolt.new: AI-powered full-stack web development in the browser](./public/social_preview_index.jpg)](https://bolt.new)

# Bolt.new

Bolt.new is an AI web development agent. It lets you create, run, edit, and deploy full-stack applications in your browser without setting up a local development environment.

This repository contains the open-source code for Bolt. To set up a development environment and contribute, read the [contribution guide](./CONTRIBUTING.md).

## What you can do

Bolt combines AI models with an in-browser development environment powered by [StackBlitz WebContainers](https://webcontainers.io/). You can:

- Create projects with frameworks such as Vite and Next.js.
- Install packages and run Node.js servers.
- Connect to third-party APIs.
- Preview and edit your application in the browser.
- Deploy an application and share it by URL.

The AI can work with the project files, package manager, terminal, server, and browser console. This lets it handle tasks across the development process, from creating a project to preparing it for deployment.

## AI provider configuration

Set `OLLAMA_ENABLED=false` in `.env` to disable the local Ollama provider. Ollama is enabled by default. When disabled, it is removed from the provider selector and requests that explicitly select Ollama are rejected; OpenRouter remains available when configured.

## Tips for better results

- **Name your tools and framework.** Include the framework, libraries, and styling tools you want Bolt to use in your first prompt.
- **Start with the core structure.** Ask Bolt to create the main pages and data flow before adding less essential features.
- **Group related changes.** A single prompt can request related updates, such as changing colors and adjusting the mobile layout.
- **Review prompt suggestions.** The prompt editing control can help refine a request. Review and edit its suggestions before submitting.

## FAQ

### Is Bolt in beta?

Yes. Bolt is in beta, and the team uses feedback to guide improvements.

### How do I report an issue or request a feature?

Search the [GitHub issues](https://github.com/stackblitz/bolt.new/issues) first. If no matching issue exists, open one with the details of your bug report or feature request.

### Which frameworks and libraries does Bolt support?

Bolt supports many JavaScript frameworks and libraries that run on StackBlitz. Results can vary by project and by the tools a framework requires.

### How can I help improve framework support?

Contribute through this repository or contact [hello@stackblitz.com](mailto:hello@stackblitz.com) to discuss collaboration.
