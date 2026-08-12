import { config } from './config/config.js';
import { createBot } from './adapters/telegram/bot.js';
import { FileDocumentRepository } from './infrastructure/repository/file-document-repository.js';
import { ParserRegistry } from './infrastructure/parsers/parser-registry.js';
import { PdfParser } from './infrastructure/parsers/pdf-parser.js';
import { TxtParser } from './infrastructure/parsers/txt-parser.js';
import { SimpleChunker } from './infrastructure/chunking/simple-chunker.js';
import { OllamaEmbeddingProvider } from './infrastructure/embeddings/ollama-embeddings.js';
import { OllamaLLMProvider } from './infrastructure/llm/ollama.js';
import { QdrantVectorStore } from './infrastructure/vector-db/qdrant.js';
import { UploadDocument } from './modules/documents/application/upload-document.js';
import { ProcessDocument } from './modules/documents/application/process-document.js';
import { RAGService } from './modules/qa/application/rag.service.js';
import { AskQuestion } from './modules/qa/application/ask-question.js';

async function main() {
  // --- Infrastructure (swap any of these without touching application code) ---
  const documentRepository = new FileDocumentRepository(config.DOCUMENT_STORAGE_PATH);
  const parserRegistry = new ParserRegistry([new PdfParser(), new TxtParser()]);
  const chunker = new SimpleChunker();
  const embeddingProvider = new OllamaEmbeddingProvider(
    config.OLLAMA_URL,
    config.EMBEDDING_MODEL
  );
  const llmProvider = new OllamaLLMProvider(config.OLLAMA_URL, config.LLM_MODEL);
  const vectorStore = new QdrantVectorStore(config.QDRANT_URL, config.QDRANT_COLLECTION);

  // --- Application services ---
  const uploadDocument = new UploadDocument(documentRepository);

  const processDocument = new ProcessDocument({
    documentRepository,
    parserRegistry,
    chunker,
    embeddingProvider,
    vectorStore,
    chunkSize: config.CHUNK_SIZE,
    chunkOverlap: config.CHUNK_OVERLAP,
  });

  const ragService = new RAGService(embeddingProvider, vectorStore);
  const askQuestion = new AskQuestion(ragService, llmProvider, config.RETRIEVAL_TOP_K);

  // --- Adapter ---
  const bot = createBot({
    token: config.TELEGRAM_BOT_TOKEN,
    storageDir: config.DOCUMENT_STORAGE_PATH,
    maxFileSizeMb: config.MAX_FILE_SIZE_MB,
    uploadDocument,
    processDocument,
    askQuestion,
  });

  await bot.start({
    onStart: () => {
      console.log('🧳 Travel Copilot is running. Press Ctrl+C to stop.');
    },
  });
}

main().catch((error) => {
  console.error('Fatal error starting Travel Copilot:', error);
  process.exit(1);
});
