# Ask My Docs

Ask a question about your files and inspect the passages behind the answer. This local, single-user app combines **FastAPI**, **Sentence Transformers**, **FAISS**, **Azure OpenAI** and **Next.js**.

![Ask My Docs showing a leave question and its matching passages](docs/preview.png)

*Interface preview with a fictional handbook, simulated embeddings and a simulated answer. Running the app requires your own Azure OpenAI deployment for answers.*

## Try the handbook

Upload [the fictional Mosslight Studio handbook](examples/handbook.md) and ask “How much annual leave do I get?” The handbook specifies **22 days** for a full-time employee. Expand **Matching passages** to check the wording. Then try “What is the travel allowance?” The document gives no amount, so the assistant should say the information is missing.

## Run locally

Install Python 3.11 and Node.js 24. Create an Azure OpenAI chat model deployment supporting Chat Completions. Clone this repository and open two terminals at its root.

### 1. Start the API

Windows PowerShell

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
```

macOS or Linux

```sh
cd backend
python3.11 -m venv .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
cp .env.example .env
```

Edit the new local `backend/.env` before starting the server. Keep credentials out of source control and browser code.

| Variable | Value |
| --- | --- |
| `AZURE_OPENAI_ENDPOINT` | Resource root such as `https://<resource-name>.openai.azure.com` without a path |
| `AZURE_OPENAI_API_KEY` | Your Azure resource key |
| `AZURE_OPENAI_DEPLOYMENT` | Your chat deployment name |
| `FRONTEND_ORIGIN` | `http://127.0.0.1:3000` |

```sh
python -m uvicorn app.main:app --host 127.0.0.1 --port 18123
```

### 2. Start the interface

```sh
cd frontend
npm ci
npm run dev -- --hostname 127.0.0.1
```

Open [127.0.0.1:3000](http://127.0.0.1:3000). If changing the API address, set `NEXT_PUBLIC_API_URL` in `frontend/.env.local` before starting or building. Only put the API address there.

The first upload downloads the embedding model from Hugging Face. Allow extra time and disk space for Python dependencies and model weights. Azure requests can incur charges.

## How it works

```mermaid
flowchart LR
  UI[Next.js] -->|File| API[FastAPI]
  API --> Text[Extract and split text]
  Text --> Encoder[MiniLM]
  UI -->|Question via API| Encoder
  Encoder --> Index[FAISS]
  Index -->|Up to three passages| Chat[Azure OpenAI]
  Chat -->|Answer via API| UI
```

See [retrieval and data handling](docs/architecture.md) and the running API's [interactive reference](http://127.0.0.1:18123/docs).

| Route | Input | Result |
| --- | --- | --- |
| GET /health | None | Server status |
| POST /upload | Multipart `file` | Filename and chunk count |
| POST /query | `{"query":"When does the studio open?"}` | Answer and matching text in `context` |

## Privacy and limitations

Use trusted, non-sensitive files only. All uploads accumulate in one process across tabs and page reloads. Restart the API to clear the index. There is no authentication or user isolation. Keep the app on loopback with one worker. The file parser may temporarily spool uploads to disk. Azure receives the question and retrieved passages. Verify responses against the source.

Use UTF-8 TXT or Markdown, or text-based PDFs up to 5 MiB and 1,000 chunks per upload. Scans need OCR first. For configuration errors, check your environment file and restart the backend.

## Checks

Run `python -m pytest` from the activated backend environment. Tests use deterministic vectors and a mocked Azure client. From the frontend run `npm run build` and `npm run check`. GitHub Actions also checks the repository for secrets.
