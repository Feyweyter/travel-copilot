import { config } from './config/config.js';
import { createBot } from './adapters/telegram/bot.js';
import { FileDocumentRepository } from './infrastructure/repository/file-document-repository.js';
import { PostgresUserVehicleRepository } from './infrastructure/repository/postgres-user-vehicle-repository.js';
import { createPool, migrate } from './infrastructure/db/postgres.js';
import { ParserRegistry } from './infrastructure/parsers/parser-registry.js';
import { PdfParser } from './infrastructure/parsers/pdf-parser.js';
import { TxtParser } from './infrastructure/parsers/txt-parser.js';
import { DocxParser } from './infrastructure/parsers/docx-parser.js';
import { SimpleChunker } from './infrastructure/chunking/simple-chunker.js';
import { OllamaEmbeddingProvider } from './infrastructure/embeddings/ollama-embeddings.js';
import { QdrantVectorStore } from './infrastructure/vector-db/qdrant.js';
import { UploadDocument } from './modules/documents/application/upload-document.js';
import { ProcessDocument } from './modules/documents/application/process-document.js';
import { RAGService } from './modules/qa/application/rag.service.js';
import { TravelAgent } from './ai/agent.js';
import { Geocoder } from './routing/geocoder.js';
import { OSRMClient } from './routing/osrm.js';
import { RoutingService } from './routing/service.js';
import { TripIntentDetector } from './modules/trip/trip-intent-detector.js';
import { TripPromptService } from './modules/trip/trip-prompt.service.js';
import { TripRequestService } from './modules/trip/trip-request.service.js';

async function main() {
  const pool = createPool(config.DATABASE_URL);
  await migrate(pool);

  const userVehicleRepository = new PostgresUserVehicleRepository(pool);

  const documentRepository = new FileDocumentRepository(config.DOCUMENT_STORAGE_PATH);
  const parserRegistry = new ParserRegistry([
    new PdfParser(),
    new TxtParser(),
    new DocxParser(),
  ]);
  const chunker = new SimpleChunker();
  const embeddingProvider = new OllamaEmbeddingProvider(
    config.OLLAMA_URL,
    config.EMBEDDING_MODEL
  );
  const vectorStore = new QdrantVectorStore(config.QDRANT_URL, config.QDRANT_COLLECTION);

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

  const routingService = new RoutingService(
    new Geocoder(config.NOMINATIM_URL),
    new OSRMClient(config.OSRM_URL)
  );

  const tripPromptService = new TripPromptService(config.OLLAMA_URL, config.LLM_MODEL);
  const tripRequestService = new TripRequestService(
    new TripIntentDetector(config.OLLAMA_URL, config.LLM_MODEL),
    tripPromptService,
    userVehicleRepository,
    config.FUEL_LEVEL_TIME
  );

  const travelAgent = new TravelAgent(
    config.OLLAMA_URL,
    config.LLM_MODEL,
    ragService,
    routingService,
    userVehicleRepository
  );

  const bot = createBot({
    token: config.TELEGRAM_BOT_TOKEN,
    storageDir: config.DOCUMENT_STORAGE_PATH,
    maxFileSizeMb: config.MAX_FILE_SIZE_MB,
    uploadDocument,
    processDocument,
    travelAgent,
    userVehicleRepository,
    tripRequestService,
    tripPromptService,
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
