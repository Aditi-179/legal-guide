# LegalGuide: AI-Powered Legal Assistant & RAG Platform

LegalGuide is a modern, full-stack application designed to democratize access to legal information and government schemes in India. By leveraging Retrieval-Augmented Generation (RAG) and high-speed AI inference, LegalGuide provides instant, grounded, and empathetic legal guidance.

---

## 🚀 Features

- **AI Legal Assistant**: Chat with an expert AI trained on 2,300+ Indian legal acts and sections.
- **GovScheme-Agent**: An intelligent search engine that discovers official government schemes and scholarships using live web data and AI knowledge.
- **Document Explainer**: Upload legal PDFs or text files to get instant summaries, risk analysis, and critical highlights.
- **Legal Draft Builder**: Generate professional first-drafts for affidavits, notices, and representations through a structured UI.
- **Premium UI/UX**: A "Gemini-inspired" glassmorphism interface with smooth typewriter animations and responsive design.

---

## 🛠 Tech Stack

- **Frontend**: Next.js 16, React 19, Tailwind CSS v4, Lucide Icons.
- **Backend**: Next.js API Routes (Serverless), Node.js.
- **AI/LLM**: Groq SDK (Llama 3.1), Xenova (Local Transformers for Embeddings).
- **Database**: Supabase (PostgreSQL) with `pgvector` for semantic search.
- **ORM**: Prisma v6.
- **Parsing**: `pdf-parse` (v1.1.1) for server-side document extraction.

---

## ⚙️ Installation & Setup

### 1. Clone the repository
```bash
git clone https://github.com/yourusername/legal-guide.git
cd legal-guide
```

### 2. Install dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Create a `.env` file in the root directory and add the following:
```env
DATABASE_URL="your_postgresql_url"
GROQ_API_KEY="your_groq_api_key"
JWT_SECRET="your_secure_random_string"
NEXT_PUBLIC_API_URL="http://localhost:3000"
```

### 4. Database Setup
```bash
npx prisma generate
npx prisma db push
```

### 5. Start Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) to view the application.

---

## 🏗 Architecture Overview

LegalGuide follows a **Unified Full-Stack Architecture**:
1.  **Ingestion**: Documents are parsed and converted into vector embeddings using `@xenova/transformers`.
2.  **Storage**: Embeddings and metadata are stored in Supabase using the `pgvector` extension.
3.  **Retrieval**: When a user asks a question, a **Hybrid Search** (Vector + Keyword) retrieves the most relevant law sections.
4.  **Generation**: The context is fed into **Llama 3.1** via **Groq**, providing a grounded response that is streamed back to the UI with a custom typewriter effect.

---

## 📜 License
This project is licensed under the MIT License - see the LICENSE file for details.

---

## 🤝 Contributing
Contributions are welcome! Please feel free to submit a Pull Request.
