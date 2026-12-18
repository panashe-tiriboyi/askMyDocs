# Retrieval and data handling

FastAPI extracts text with pypdf or decodes UTF-8. Blank lines separate paragraphs. Long paragraphs split into groups of 80 words. MiniLM can truncate long token sequences, so short sections with descriptive headings work best.

The local sentence-transformers/paraphrase-MiniLM-L6-v2 encoder maps each section to a vector. L2 normalization lets FAISS IndexFlatIP rank sections by cosine similarity. A lock keeps vector positions aligned with the text list during concurrent uploads and searches.

The query follows the same encoding path. The server takes up to three nearest sections and sends them with the question to Azure OpenAI via the v1 Chat Completions API. It returns the original passages alongside the generated answer. Similarity alone cannot establish that the document contains an answer.

The index and extracted text are ephemeral and shared across the server process. The browser lists uploads made in the current page only. Restart the server between unrelated datasets. This demo has no tenant boundaries, durable storage or document deletion API.
